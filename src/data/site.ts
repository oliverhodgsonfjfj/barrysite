// Phone, email and hours are edited in the site editor (/keystatic) and live in contact.json.
import contact from './contact.json';

export const site = {
  name: 'Focus Accountancy Ltd',
  shortName: 'Focus Accountancy',
  url: 'https://www.focusaccountancy.co.uk',
  phone: contact.phone,
  phoneHref: `tel:${contact.phone.replace(/\s+/g, '').replace(/^0/, '+44')}`,
  email: contact.email,
  hours: contact.hours,
  // Holiday closure line shown under the hours (HoursNotice.astro) until hoursNoticeEnd.
  hoursNotice: (contact as { hoursNotice?: string }).hoursNotice || '',
  hoursNoticeEnd: (contact as { hoursNoticeEnd?: string | null }).hoursNoticeEnd || '',
  // Every 'book a meeting' CTA goes here: a chooser for Barry's, Greg's and Maria's diaries.
  bookMeeting: '/book-a-meeting',
  portal: 'https://manager.brightsg.com/signin',
  calendly: {
    barry: 'https://calendly.com/focusaccountancy',
    barryPhone: 'https://calendly.com/focusaccountancy/telephone-appointment',
    greg: 'https://calendly.com/greg-focusaccountancy',
    maria: 'https://calendly.com/maria-focusaccountancy/30min',
    marianna: 'https://calendly.com/marianna-focusaccountancy/30min',
  },
  news: '/news',
  factsheets: '/factsheets',
  infozone: '/infozone',
  social: {
    facebook: 'https://www.facebook.com/FocusAccountancy',
    linkedin: 'https://www.linkedin.com/in/barry-adams-uk/',
    twitter: 'https://twitter.com/FocusBristol',
  },
  crn: '06377770',
  registeredOffice: { line1: '1 Lindsay Road', town: 'Bristol', postcode: 'BS7 9NP' },
  // Both addresses appear on the old site's contact section. Which one is the visiting office is still to be confirmed.
  offices: [
    { line1: '1 Park Road', town: 'Bristol', postcode: 'BS16 1AZ' },
    { line1: '1 Lindsay Road', town: 'Bristol', postcode: 'BS7 9NP' },
  ],
  formAction: 'https://formspree.io/f/xgaakpaq',
  freeindex: 'https://www.freeindex.co.uk/profile(focus-accountancy-ltd)_66093.htm',
  founded: 2007,
};

export type NavItem = { href: string; label: string; external?: boolean; children?: NavItem[] };

// Six top-level items (Oct 2026). Reviews and Contact sit under About us; the header CTA covers booking.
export const nav: NavItem[] = [
  { href: '/contractor-accountants', label: 'Who we help', children: [
    { href: '/contractor-accountants', label: 'Contractors' },
    { href: '/it-contractor-accountants', label: 'IT contractors' },
    { href: '/freelancer-accountants', label: 'Freelancers and consultants' },
    { href: '/sole-trader-accountants', label: 'Sole traders' },
    { href: '/landlord-accountants', label: 'Landlords' },
  ] },
  { href: '/pricing', label: 'Pricing' },
  { href: '/making-tax-digital', label: 'MTD' },
  { href: '/freeagent', label: 'FreeAgent' },
  { href: '/resources', label: 'Resources', children: [
    { href: '/pensions', label: 'Pensions' },
    { href: '/news', label: 'News' },
    { href: '/factsheets', label: 'Factsheets' },
    { href: '/tax-rates', label: 'Tax rates 2026/27' },
    { href: '/limited-company-calculator', label: 'Sole trader or Ltd calculator' },
    { href: '/infozone#calculators', label: 'Tax calculators' },
    { href: '/infozone', label: 'Infozone' },
    { href: '/ir35', label: 'IR35' },
    { href: '/insurance', label: 'Insurance' },
    { href: '/taxes', label: 'Taxes' },
    { href: '/banking', label: 'Banking' },
    { href: '/legal', label: 'Legal' },
    { href: '/jargon-buster', label: 'Jargon buster' },
    { href: '/faq', label: "FAQ's" },
    { href: '/client-portal', label: 'Client Portal' },
  ] },
  { href: '/about', label: 'About us', children: [
    { href: '/about', label: 'Our team' },
    { href: '/reviews', label: 'Reviews' },
    { href: '/reviews#video-reviews', label: 'Video reviews' },
    { href: '/we-care', label: 'We care' },
    { href: '/vacancies', label: 'Vacancies' },
    { href: '/contact', label: 'Contact' },
  ] },
];
