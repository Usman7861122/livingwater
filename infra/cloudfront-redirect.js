// CloudFront Function (runtime cloudfront-js-2.0), event type: viewer-request, attach to the default behavior.
// 1. Any other host (apex livingwaterclinic.com, http or https) -> 301 to https://www.livingwaterclinic.com/<path>/ (query string kept).
// 2. www URLs without a trailing slash -> 301 to the slash version.
// 3. URLs that end in "/" are rewritten to .../index.html so a plain S3 origin can serve them.
var HOST = 'www.livingwaterclinic.com';

function queryString(q) {
  var parts = [];
  for (var k in q) {
    var item = q[k];
    if (item.multiValue) {
      for (var i = 0; i < item.multiValue.length; i++) {
        parts.push(item.multiValue[i].value === '' ? k : k + '=' + item.multiValue[i].value);
      }
    } else {
      parts.push(item.value === '' ? k : k + '=' + item.value);
    }
  }
  return parts.length ? '?' + parts.join('&') : '';
}

function redirect(location) {
  return {
    statusCode: 301,
    statusDescription: 'Moved Permanently',
    headers: { location: { value: location }, 'cache-control': { value: 'max-age=3600' } },
  };
}


// ---- Old WordPress addresses -> new pages (301). Keys have no trailing slash. ----
var OLD = {
  '/about-us': '/about/', '/contents/about/about-us': '/about/',
  '/about-us/management': '/about/management/', '/contents/about-us/management': '/about/management/', '/contents/about/management': '/about/management/',
  '/about-us/our-office': '/about/our-office/', '/contents/about-us/our-office': '/about/our-office/', '/contents/about/our-office': '/about/our-office/',
  '/about-us/sobre-nosotros': '/about/sobre-nosotros/', '/contents/about/sobre-nosotros': '/about/sobre-nosotros/',
  '/about-us-faq': '/resources/faq/', '/contents/patient-resources/about-us-faq': '/resources/faq/',
  '/appointment': '/contact/', '/contact-us': '/contact/', '/thank-you': '/contact/',
  '/insurances': '/resources/insurances/', '/testimonials': '/resources/testimonials/',
  '/accessibility-statement': '/accessibility/', '/our-terms': '/terms-of-use/', '/terms-conditions': '/terms-of-use/', '/your-privacy': '/privacy-policy/',
  '/contents/telemedine': '/telemedicine/', '/cavities': '/dental/', '/dental/servicios-dentales': '/dental/services/', '/services/dental-services': '/dental/services/',
  '/enhanced-care-management': '/ecm/', '/services/enhanced-care-management': '/ecm/',
  '/locations/north-lindsay': '/locations/lindsay-medical/', '/locations/south-lindsay-dental': '/locations/lindsay-dental/', '/lindsay-ca': '/locations/lindsay-medical/',
  '/locations/porterville': '/locations/porterville-medical/', '/locations/selma': '/locations/selma-medical/', '/locations/visalia': '/locations/visalia-medical/',
  '/services/mental-health-services-counseling': '/services/behavioral-health/', '/services/nutrition-lifestyle-health': '/services/weight-loss-management/',
  '/services/obstetrics-and-gynecology-obgyn': '/services/obgyn/', '/services/telemedicine-specialist': '/telemedicine/', '/services/walk-in-clinic': '/services/virtual-urgent-care/',
  '/services/covid-testing': '/services/family-medicine/', '/services/covid-vaccine': '/services/family-medicine/', '/services/clinica-agua-viva-rural-health-clinic': '/services/',
  '/providers/family-medicine': '/services/family-medicine/', '/providers/dental-2': '/dental/', '/providers/obgyn': '/services/obgyn/', '/providers/pediatrician': '/services/pediatric-care/', '/providers/podiatry': '/services/foot-care/',
  '/providers/oscar-campos-d-c': '/providers/', '/providers/vivianne-currier-p-a-c': '/providers/', '/provider': '/providers/',
  '/home': '/', '/home-2': '/', '/chiropractic-care': '/services/chiropractic-care/', '/services/telemedicine': '/telemedicine/', '/ob-gyn-careers': '/about/ob-gyn-careers/',
  '/colusa-county': '/locations/', '/author/daniel/page/2': '/blog/', '/author/daniel/page/3': '/blog/',
  '/bilingual-diabetes-management-doctor-porterville': '/locations/porterville-medical/', '/cut-on-hand-needs-stitches-walk-in-porterville': '/locations/porterville-medical/',
  '/comprehensive-eye-exams-prescription-glasses-lindsay-ca': '/locations/lindsay-medical/', '/child-severe-ear-pain-open-today-lindsay-ca-fast-relief-for-your-little-one': '/locations/lindsay-medical/',
  '/primary-care-in-woodlake-ca-preventive-visits-pediatrics-chronic-condition-support': '/locations/woodlake/', '/affordable-pediatric-wellness-checkup-woodlake-healthy-smiles-growth-for-every-child': '/services/pediatric-care/',
  '/emergency-dental-relief-severe-tooth-pain-visalia': '/dental/',
  '/articles': '/blog/', '/category/articles': '/blog/', '/category/important': '/blog/', '/category/uncategorized': '/blog/', '/category/uncategorized/page/2': '/blog/', '/author/daniel': '/blog/',
  '/dont-let-diabetes-sneak-up-on-you-learn-to-recognize-the-early-signs': '/blog/early-signs-of-diabetes/',
  '/back-to-school-beyond-pediatric-wellness': '/blog/pediatric-wellness-checkup-woodlake/',
  '/blog/back-to-school-health-checklist-pediatric-care-with-jose-and-alma-corvera-in-woodlake': '/blog/pediatric-wellness-checkup-woodlake/',
  '/all-about-virtual-urgent-care': '/services/virtual-urgent-care/', '/blog/all-about-virtual-urgent-care': '/services/virtual-urgent-care/',
  '/what-can-remote-patient-monitoring-do-for-me': '/services/remote-patient-monitoring/', '/blog/who-should-consider-remote-patient-monitoring': '/services/remote-patient-monitoring/',
  '/blog/who-should-consider-chronic-care-management': '/services/chronic-care-management/',
  '/the-importance-of-your-annual-physical': '/services/annual-wellness-visit/', '/blog/4-ways-annual-physicals-change-as-you-age': '/services/annual-wellness-visit/',
  '/why-regular-dental-checkups-matter-protecting-your-smile-at-every-age': '/dental/', '/family-dental-care-in-central-california-why-choosing-the-right-dentist-matters-for-your-entire-family': '/dental/',
  '/blog/whole-body-wellness-begins-in-the-mouth-insights-from-dr-alma-snchez': '/dental/',
  '/spanish-speaking-family-doctor-in-porterville-ca': '/locations/porterville-medical/',
  '/family-medicine-in-porterville-ca-virtual-urgent-care-diabetes-support-wellness-visits': '/locations/porterville-medical/',
  '/preventive-primary-care-in-visalia-ca-annual-wellness-visits-chronic-disease-management': '/locations/visalia-medical/',
  '/primary-care-in-selma-ca-asthma-diabetes-care-pediatrics-and-virtual-visits': '/locations/selma-medical/',
  '/healthcare-close-to-home-across-central-california': '/locations/', '/your-healthcare-home-medical-dental-family-care-at-living-water-clinic': '/about/',
  '/high-blood-pressure-early-signs-risks-and-where-to-get-care-in-fresno-ca': '/services/family-medicine/',
  '/cold-flu-or-something-more-when-to-seek-medical-care-in-hanford-ca': '/services/virtual-urgent-care/',
  '/5-reasons-to-consider-a-telehealth-consultation': '/telemedicine/', '/staying-covid-free-with-telehealth': '/telemedicine/', '/telehealth-for-womens-wellness': '/telemedicine/',
  '/blog/the-benefits-of-telemedicine': '/telemedicine/', '/blog/manage-your-medication-without-seeing-the-doctor-in-person': '/telemedicine/',
  '/7-tips-for-exercising-outdoors-when-you-have-asthma': '/services/asthma/', '/dont-risk-getting-the-flu-this-winter-get-vaccinated': '/blog/',
  '/whats-included-in-our-newborn-care': '/services/pediatric-care/', '/blog/whats-included-in-our-newborn-care': '/services/pediatric-care/',
  '/make-this-the-year-that-you-attain-and-maintain-your-goal-weight-with-our-help': '/services/weight-loss-management/',
  '/blog/make-this-the-year-that-you-attain-and-maintain-your-goal-weight-with-our-help': '/services/weight-loss-management/',
  '/blog/5-reasons-to-avoid-fad-diets-for-weight-loss': '/services/weight-loss-management/', '/blog/the-dangers-of-being-overweight': '/services/weight-loss-management/',
  '/blog/what-happens-to-your-health-after-losing-your-first-few-pounds': '/services/weight-loss-management/', '/blog/why-you-should-prioritize-maintaining-a-healthy-weight': '/services/weight-loss-management/',
  '/blog/how-to-nurture-your-mental-health-through-the-holidays': '/services/behavioral-health/', '/blog/supporting-mental-wellness-meet-lcsws-christina-arias-and-marian-aguwa': '/services/behavioral-health/'
};
var PROVIDERS = ['abbas-hasnain','aeysha-walden','alma-corvera','alma-sanchez','ana-rosa-celaya','andy-phan','angelina-neria','arthur-molina','brianna-edwards','christina-arias','ciara-lopez','daniela-rangel','erick-madrigal','guadalupe-lemus','jairo-sepulveda','jerry-neria','joel-asunto','jose-corvera','jose-salas','judith-bayardo-guzman','kathan-shah','leslee-heuer','mahmoud-omari','marian-aguwa','marilyn-perez','mario-alberto-ochoa','mario-celaya','martha-guzman','martha-moreno','michele-millan-patterson','noel-guido','osvaldo-gutierrez','ranjeet-bajwa','robyn-kim','ronald-ybarra','sreedhar-adapa','stella-tam','tahmores-matin'];

function oldTarget(uri) {
  var key = uri.replace(/\/{2,}/g, '/').toLowerCase().replace(/\/$/, '');
  if (OLD[key]) return OLD[key];
  if (/^\/testimonials\/[0-9]+$/.test(key)) return '/resources/testimonials/';
  var m = key.match(/^\/(providers?)\/([a-z0-9-]+)$/);
  if (m) {
    for (var i = 0; i < PROVIDERS.length; i++) {
      if (m[1] === 'providers' && m[2] === PROVIDERS[i]) return '';
      if (m[2] === PROVIDERS[i] || m[2].indexOf(PROVIDERS[i] + '-') === 0) return '/providers/' + PROVIDERS[i] + '/';
    }
  }
  return '';
}

function handler(event) {
  var request = event.request;
  var uri = request.uri;
  var host = request.headers.host ? request.headers.host.value.toLowerCase() : '';
  var qs = queryString(request.querystring);
  var hasExtension = /\.[A-Za-z0-9]{1,8}$/.test(uri);

  if (uri === '/sitemap_index.xml') return redirect('https://' + HOST + '/sitemap-index.xml');

  var moved = oldTarget(uri);
  if (moved) return redirect('https://' + HOST + moved);

  // Pretty path with exactly one trailing slash, no double slashes.
  var path = uri.replace(/\/{2,}/g, '/');
  if (!hasExtension && path.charAt(path.length - 1) !== '/') path += '/';

  if (host !== HOST) return redirect('https://' + HOST + path + qs);
  if (path !== uri) return redirect('https://' + HOST + path + qs);

  if (uri.charAt(uri.length - 1) === '/') request.uri = uri + 'index.html';
  return request;
}
