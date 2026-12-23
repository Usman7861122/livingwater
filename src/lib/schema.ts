// Structured data (schema.org JSON-LD). Only facts that are already on the site are used.
import { SITE_URL, locations, type Location } from '../data/site';

export const orgId = `${SITE_URL}/#organization`;
export const websiteId = `${SITE_URL}/#website`;
export const clinicId = (l: Location) => `${SITE_URL}/locations/${l.id}/#clinic`;
const abs = (p: string) => new URL(p, SITE_URL).href;

const address = (l: Location) => ({
  '@type': 'PostalAddress', streetAddress: l.address, addressLocality: l.city, addressRegion: 'CA',
  postalCode: l.cityLine.slice(-5), addressCountry: 'US',
});

export const clinicNode = (l: Location) => ({
  '@type': l.type === 'Dental' ? 'Dentist' : 'MedicalClinic',
  '@id': clinicId(l),
  name: `Living Water Clinic – ${l.name}`,
  url: abs(`/locations/${l.id}/`),
  telephone: l.phone,
  address: address(l),
  geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng },
  parentOrganization: { '@id': orgId },
});

export const homeSchema = (description: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'MedicalOrganization', '@id': orgId,
      name: 'Living Water Clinic', alternateName: 'Clínica Agua Viva',
      url: abs('/'), logo: abs('/images/logo.png'), image: abs('/images/og-default.jpg'),
      description,
      areaServed: [
        { '@type': 'AdministrativeArea', name: 'Tulare County, California' },
        { '@type': 'AdministrativeArea', name: 'Fresno County, California' },
      ],
      availableLanguage: ['English', 'Spanish'],
      department: locations.map((l) => ({ '@id': clinicId(l) })),
    },
    ...locations.map(clinicNode),
    {
      '@type': 'WebSite', '@id': websiteId, url: abs('/'), name: 'Living Water Clinic',
      inLanguage: ['en', 'es'], publisher: { '@id': orgId },
    },
  ],
});

/** CollectionPage + BreadcrumbList for hub pages (providers, services, locations, blog, resources). */
export const hubSchema = (o: { name: string; path: string; description: string }) => {
  const url = abs(o.path);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': `${url}#webpage`, url, name: o.name, description: o.description,
        isPartOf: { '@id': websiteId }, about: { '@id': orgId }, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') },
          { '@type': 'ListItem', position: 2, name: o.name, item: url },
        ],
      },
    ],
  };
};

// Only clear matches are mapped; everything else keeps the role as plain jobTitle.
const specialtyByCat: Record<string, string[]> = {
  family: ['FamilyPractice'], pediatrics: ['Pediatric'], dental: ['Dentistry'], obgyn: ['Obstetric', 'Gynecologic'],
};

export const physicianSchema = (p: { slug: string; name: string; creds: string; role: string; cat: string }, desc: string) => {
  const url = abs(`/providers/${p.slug}/`);
  const spec = p.role.toLowerCase().includes('nephrology') ? ['Nephrologic'] : specialtyByCat[p.cat];
  return {
    '@context': 'https://schema.org',
    '@type': p.cat === 'dental' ? 'Dentist' : /\bMD\b|\bDO\b/.test(p.creds) ? 'Physician' : 'Person',
    '@id': `${url}#physician`,
    name: p.creds ? `${p.name}, ${p.creds}` : p.name,
    url,
    image: abs(`/images/doctors/${p.slug}.webp`),
    jobTitle: p.role,
    description: desc,
    ...(spec ? { medicalSpecialty: spec } : {}),
    worksFor: { '@id': orgId },
    mainEntityOfPage: url,
  };
};

/** Pages that have no other structured data. They get WebPage + BreadcrumbList (and AboutPage / ContactPage where it fits). */
const AUTO_PATHS = new Set([
  '/about-us/pneumacare-partnership/', '/about-us/pneumacare-partnership/telemedicine/', '/about/', '/about/ob-gyn-careers/',
  '/about/management/', '/about/our-office/', '/about/sobre-nosotros/', '/accessibility/', '/cookie-policy/', '/contact/',
  '/dental/', '/dental/services/', '/medical-disclaimer/', '/nondiscrimination/', '/notice-of-privacy-practices/',
  '/privacy-policy/', '/resources/pricing/', '/resources/insurances/', '/resources/testimonials/',
  '/services/behavioral-health-integration/', '/services/chronic-care-management/', '/services/internal-medicine/',
  '/services/mobile-clinic/', '/services/workers-compensation/', '/terms-of-use/', '/telemedicine/',
]);
const NAMES: Record<string, string> = {
  about: 'About', 'about-us': 'About Us', 'pneumacare-partnership': 'PneumaCare Partnership', telemedicine: 'Telemedicine',
  'ob-gyn-careers': 'OB-GYN Careers', management: 'Management', 'our-office': 'Our Office', 'sobre-nosotros': 'Sobre Nosotros',
  dental: 'Dental', services: 'Services', resources: 'Resources', pricing: 'Pricing', insurances: 'Insurances',
  testimonials: 'Testimonials', contact: 'Contact', 'behavioral-health-integration': 'Behavioral Health Integration',
  'chronic-care-management': 'Chronic Care Management', 'internal-medicine': 'Internal Medicine', 'mobile-clinic': 'Mobile Clinic',
  'workers-compensation': "Workers' Compensation", accessibility: 'Accessibility', 'cookie-policy': 'Cookie Policy',
  'medical-disclaimer': 'Medical Disclaimer', nondiscrimination: 'Nondiscrimination', 'notice-of-privacy-practices': 'Notice of Privacy Practices',
  'privacy-policy': 'Privacy Policy', 'terms-of-use': 'Terms of Use',
};
const SKIP = new Set(['about-us']); // no page of its own: left out of the breadcrumb trail

export const pageSchema = (path: string, title: string, description: string, lang: string) => {
  if (!AUTO_PATHS.has(path)) return null;
  const url = abs(path);
  const segs = path.split('/').filter(Boolean);
  const crumbs = [{ name: lang === 'es' ? 'Inicio' : 'Home', item: abs('/') }];
  segs.forEach((seg, i) => {
    if (SKIP.has(seg)) return;
    crumbs.push({ name: NAMES[seg] ?? seg, item: abs('/' + segs.slice(0, i + 1).join('/') + '/') });
  });
  const type = path === '/contact/' ? 'ContactPage' : path.startsWith('/about/') && path !== '/about/ob-gyn-careers/' || path === '/about/' ? 'AboutPage' : 'WebPage';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': type, '@id': `${url}#webpage`, url, name: title, description, inLanguage: lang,
        isPartOf: { '@id': websiteId }, about: { '@id': orgId }, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
      },
    ],
  };
};
