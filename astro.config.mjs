import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { posts } from './src/data/posts.ts';
import { execSync } from 'node:child_process';

// Real last-edit date of the files that make up a page (from git history). Needs full history in CI.
const gitDate = (files) => {
  try {
    const out = execSync(`git log -1 --format=%cI -- ${files.join(' ')}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return out || undefined;
  } catch { return undefined; }
};
const dataFor = (pathname) => {
  if (pathname.startsWith('/providers/') && pathname !== '/providers/') return ['src/pages/providers/[slug].astro', 'src/data/providers.ts', 'src/data/providerBios.ts'];
  if (pathname.startsWith('/locations/') && pathname !== '/locations/') return ['src/pages/locations/[location].astro', 'src/data/site.ts', 'src/data/locationContent.ts'];
  if (pathname.startsWith('/services/') && pathname !== '/services/') return ['src/data/servicePages.ts', 'src/components/sections/ServicePage.astro'];
  if (/^\/(privacy-policy|terms-of-use|cookie-policy|accessibility|medical-disclaimer|nondiscrimination|notice-of-privacy-practices)\/$/.test(pathname)) return ['src/data/legal.ts'];
  const clean = pathname.replace(/^\/|\/$/g, '');
  const cands = clean === '' ? ['src/pages/index.astro'] : [`src/pages/${clean}.astro`, `src/pages/${clean}/index.astro`];
  return cands;
};
const lastmodCache = new Map();

const postDates = Object.fromEntries(posts.map((p) => [p.slug, p.date]));

// Old /contact/... URLs now live at /locations/...
const ids = ['lindsay-medical', 'lindsay-dental', 'woodlake', 'porterville-medical', 'visalia-dental', 'visalia-medical', 'selma-medical'];

export default defineConfig({
  trailingSlash: 'always',
  // Inline the (small) stylesheet so it does not block the first paint.
  build: { inlineStylesheets: 'always' },
  site: 'https://www.livingwaterclinic.com',
  integrations: [
    react(),
    sitemap({
      // No 404 or legacy URLs in the sitemap.
      filter: (page) => !/\/404\/?$/.test(page) && !/\/contact\/.+/.test(page),
      async serialize(item) {
        const m = item.url.match(/\/blog\/([^/]+)\/$/);
        const d = m && postDates[m[1]];
        if (d) { item.lastmod = new Date(d).toISOString(); return item; }
        const { pathname } = new URL(item.url);
        if (!lastmodCache.has(pathname)) {
          const { existsSync } = await import('node:fs');
          lastmodCache.set(pathname, gitDate(dataFor(pathname).filter((f) => existsSync(f))));
        }
        const g = lastmodCache.get(pathname);
        if (g) item.lastmod = new Date(g).toISOString();
        return item;
      },
    }),
  ],
  redirects: {
    ...Object.fromEntries(ids.map((id) => [`/contact/${id}`, `/locations/${id}`])),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
