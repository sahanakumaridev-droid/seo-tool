import { INDUSTRIES } from './premiumHome'

const s = (file) => `/showcase/${file}`

const RELATED = Object.fromEntries(
  [
    'food-and-beverage', 'manufacturing', 'law', 'automotive', 'local-commercial', 'real-estate',
    'gym-and-fitness', 'cbd', 'saas-and-tech', 'beauty', 'consultants', 'event-management',
    'artists', 'it', 'tour-and-travel', 'insurance', 'medical', 'construction', 'education',
    'dental', 'non-profit', 'hospitality',
  ].map((slug) => [slug, [1, 2, 3].map((n) => s(`industries/${slug}-${n}.jpg`))]),
)

export function industrySlug(label) {
  return String(label || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function pageFor(item) {
  const slug = industrySlug(item.label)
  const [image, second, third] = RELATED[slug] || RELATED.hospitality
  const name = item.label
  return {
    slug,
    compact: true,
    navLabel: name,
    eyebrow: `${name} · Websites & apps`,
    title: `${name} sites and apps built around how the business works.`,
    lead: item.blurb,
    image,
    proof: [name, 'Website', 'iOS & Android', 'SEO', 'San Diego HQ', 'U.S. brands'],
    manifesto: {
      title: `${name} customers decide before they call.`,
      line: `The site should show the work, the service area, and one clear way to reach ${name.toLowerCase()} — by phone, form, or booking.`,
    },
    deliverables: {
      kicker: 'What we build',
      title: `A digital presence for ${name}.`,
      lead: 'Website, mobile app, and the pages people use to compare you.',
      items: [
        { icon: 'Search', title: 'Offer', copy: `The services a ${name.toLowerCase()} customer already looks for.` },
        { icon: 'PenTool', title: 'Design', copy: 'A layout that matches the work, not a generic company template.' },
        { icon: 'Rocket', title: 'Launch', copy: 'A site and, when it helps, an iOS and Android app.' },
        { icon: 'LineChart', title: 'Findability', copy: 'Pages written so the right search leads to a call.' },
      ],
    },
    services: [
      {
        id: 'website',
        kicker: 'Website',
        title: `A ${name.toLowerCase()} website with a clear next step.`,
        copy: `The homepage, service pages, and contact path are written for ${name.toLowerCase()} buyers, with the phone number and the offer above the fold.`,
        points: ['Services spelled out', 'Photos of the real work', 'Service area and phone number', 'A way to request a conversation'],
        image: second,
        cta: `Start a ${name} website`,
      },
      {
        id: 'app',
        kicker: 'iOS & Android',
        title: 'A mobile app when the work lives on a phone.',
        copy: `For ${name.toLowerCase()} teams, the app should handle the same jobs customers already expect: updates, bookings, and a simple way to reach you.`,
        points: ['iOS and Android', 'The workflow your staff already uses', 'Updates customers can see', 'A path back to a call'],
        image: third,
        cta: 'Plan the app',
      },
      {
        id: 'growth',
        kicker: 'Get found',
        title: `Pages ${name.toLowerCase()} customers can find.`,
        copy: 'Search-ready pages for the services and cities you actually cover, with the same heading, phone, and footer as the rest of ZeOrbit.',
        points: ['Service pages', 'City and area coverage', 'Calls to action that match the offer', 'One brand from header to footer'],
        image,
        cta: 'Map the pages',
      },
    ],
    work: [
      { title: `${name} website`, meta: 'Services · Contact', image: second },
      { title: 'Mobile experience', meta: 'iOS · Android', image: third },
      { title: 'Search pages', meta: 'Local · Service', image },
    ],
    process: [
      { title: 'Listen', copy: `What ${name.toLowerCase()} customers need before they call.` },
      { title: 'Design', copy: 'Heading, sections, and photos that belong to this industry.' },
      { title: 'Build', copy: 'Website and app, with the ZeOrbit header and footer.' },
      { title: 'Launch', copy: 'use zeorbit.com/contact or send a short brief.' },
    ],
    faqs: [
      { q: `Do ${name.toLowerCase()} companies need a custom site?`, a: 'Yes, when customers decide from the website before they call. A generic page does not show the work.' },
      { q: 'Can you build an iOS and Android app too?', a: 'Yes. ZeOrbit designs the site and the mobile app around the same offer.' },
      { q: 'Will the page match the rest of the site?', a: 'Yes. Industry pages use the same header, heading style, buttons, and footer as the other service pages.' },
    ],
    finalCta: {
      kicker: name,
      title: `Start a ${name.toLowerCase()} project.`,
      lead: 'Tell us the services, the cities, and whether you need a website, an app, or both.',
    },
  }
}

export const INDUSTRY_PAGES = Object.fromEntries(
  INDUSTRIES.items.map((item) => {
    const page = pageFor(item)
    return [page.slug, page]
  }),
)

export function industryPhotos(label) {
  const slug = industrySlug(label)
  return RELATED[slug] || RELATED.hospitality
}

export function industryPath(label) {
  return `/industries/${industrySlug(label)}`
}
