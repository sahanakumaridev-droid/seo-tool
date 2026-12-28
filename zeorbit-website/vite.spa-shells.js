import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AREA_SLUGS } from './src/data/areas.js'
import { KEYWORD_SLUGS, keywordLandingContent, keywordTopicImages } from './src/data/keywordLandings.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** Directories under public/ that would otherwise shadow the React app. */
export const SPA_SHELL_ROUTES = [
  'blog',
  'blogs',
  'news',
  'insights',
  'contact',
  'portfolio',
  'mobile-apps',
  'custom-software',
  'custom-ai-systems',
  'seo-ppc',
  'website-designing',
  'web-designer-near-me',
  'privacy-policy',
  'areas',
  ...AREA_SLUGS.map((slug) => `areas/${slug}`),
  ...KEYWORD_SLUGS,
]

const KEYWORD_SET = new Set(KEYWORD_SLUGS.map((s) => s.toLowerCase()))

const SITE = 'https://zeorbit.com'

const ROUTE_SEO = {
  blog: {
    title: 'Insights — Website, App & SEO Guides | ZeOrbit',
    description:
      'Practical guides on websites, WordPress, Shopify, mobile apps, SEO, and digital growth from the ZeOrbit team.',
    canonical: `${SITE}/blog`,
  },
  blogs: {
    title: 'Insights — Website, App & SEO Guides | ZeOrbit',
    description:
      'Practical guides on websites, WordPress, Shopify, mobile apps, SEO, and digital growth from the ZeOrbit team.',
    canonical: `${SITE}/blogs`,
  },
  news: {
    title: 'Industry Insights — Digital Presence & AI | ZeOrbit',
    description:
      'Original ZeOrbit articles on websites, apps, SEO, custom AI systems, reviews, and legitimate business visibility.',
    canonical: `${SITE}/insights`,
  },
  insights: {
    title: 'Industry Insights — Digital Presence & AI | ZeOrbit',
    description:
      'Original ZeOrbit articles on websites, apps, SEO, custom AI systems, reviews, and legitimate business visibility.',
    canonical: `${SITE}/insights`,
  },
  contact: {
    title: 'Contact ZeOrbit — Websites, Apps & Growth',
    description:
      'Talk with ZeOrbit about a website, mobile app, SEO, or custom AI systems project. San Diego, CA 92117.',
    canonical: `${SITE}/contact`,
  },
  portfolio: {
    title: 'Our Work — ZeOrbit Web, App & Brand Portfolio',
    description:
      'Selected websites, mobile apps, flyers, and logos designed and built by ZeOrbit for businesses across California and beyond.',
    canonical: `${SITE}/portfolio`,
  },
  'mobile-apps': {
    title: 'Mobile App Development — iOS & Android | ZeOrbit',
    description:
      'ZeOrbit designs and builds iOS and Android apps — native and cross-platform — from prototype to App Store and Google Play launch.',
    canonical: `${SITE}/mobile-apps`,
  },
  'custom-software': {
    title: 'Custom AI Systems | ZeOrbit',
    description:
      'Custom AI systems from ZeOrbit: agents, chatbots, RAG, LLM apps, automation, and AI consulting for U.S. businesses.',
    canonical: `${SITE}/custom-ai-systems`,
  },
  'custom-ai-systems': {
    title: 'Custom AI Systems — Agents, RAG & Automation | ZeOrbit',
    description:
      'ZeOrbit designs custom AI systems for U.S. businesses: AI agents, chatbots, generative AI, RAG, integrations, analytics, and consulting.',
    canonical: `${SITE}/custom-ai-systems`,
  },
  'seo-ppc': {
    title: 'SEO, GEO, PPC & Google Ads | ZeOrbit',
    description:
      'Technical SEO, local SEO, content, GEO, PPC, and Google Ads so U.S. businesses get found and chosen. Strategy, execution, and reporting from ZeOrbit.',
    canonical: `${SITE}/seo-ppc`,
  },
  'website-designing': {
    title: 'Website Design — WordPress, Shopify, Wix & Squarespace | ZeOrbit',
    description:
      'Custom website design and development for U.S. businesses. WordPress, Shopify, Wix, Squarespace, redesigns, and Master Care from ZeOrbit in San Diego.',
    canonical: `${SITE}/website-designing`,
  },
  'web-designer-near-me': {
    title: 'Best Web Designer Near Me in San Diego | ZeOrbit',
    description:
      'Looking for the best web designer near you in San Diego? ZeOrbit has a 5.0 Google rating, 20+ years experience, and builds WordPress, Shopify & custom websites. Use zeorbit.com/contact.',
    canonical: `${SITE}/web-designer-near-me`,
  },
  'privacy-policy': {
    title: 'Privacy Policy — ZeOrbit',
    description: 'How ZeOrbit collects, uses, and protects personal information on zeorbit.com.',
    canonical: `${SITE}/privacy-policy`,
  },
  areas: {
    title: 'Areas We Serve — ZeOrbit',
    description:
      'ZeOrbit serves San Diego, El Cajon, Los Angeles, Orange County, and clients nationwide with websites, apps, SEO, and custom AI systems.',
    canonical: `${SITE}/areas`,
  },
}

function applyRouteSeo(html, route) {
  const seo = ROUTE_SEO[route]
  if (!seo) return html
  return applyRouteSeoObject(html, seo)
}

function applyKeywordSeo(html, kw) {
  const canonical = `${SITE}${kw.path}`
  const hero = keywordTopicImages(kw.slug).hero || ''
  const image = hero.startsWith('http') ? hero : `${SITE}${hero.startsWith('/') ? '' : '/'}${hero}`
  const seo = {
    title: kw.metaTitle,
    description: kw.metaDescription,
    canonical,
    image,
    imageAlt: kw.h1,
  }
  return applyRouteSeoObject(html, seo)
}

function applyRouteSeoObject(html, seo) {
  let out = html
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${seo.title}</title>`)
  out = out.replace(
    /<meta name="description" content="[^"]*" \/>/,
    `<meta name="description" content="${seo.description.replace(/"/g, '&quot;')}" />`,
  )
  out = out.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${seo.canonical}" />`,
  )
  out = out.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${seo.canonical}" />`)
  out = out.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${seo.title}" />`)
  out = out.replace(
    /<meta property="og:description" content="[^"]*" \/>/,
    `<meta property="og:description" content="${seo.description.replace(/"/g, '&quot;')}" />`,
  )
  out = out.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${seo.title}" />`,
  )
  out = out.replace(
    /<meta name="twitter:description" content="[^"]*" \/>/,
    `<meta name="twitter:description" content="${seo.description.replace(/"/g, '&quot;')}" />`,
  )
  if (seo.image) {
    out = out.replace(
      /<meta property="og:image" content="[^"]*" \/>/,
      `<meta property="og:image" content="${seo.image}" />`,
    )
    out = out.replace(
      /<meta property="og:image:alt" content="[^"]*" \/>/,
      `<meta property="og:image:alt" content="${(seo.imageAlt || seo.title).replace(/"/g, '&quot;')}" />`,
    )
    out = out.replace(
      /<meta name="twitter:image" content="[^"]*" \/>/,
      `<meta name="twitter:image" content="${seo.image}" />`,
    )
  }
  return out
}

function writeNginxKeywordLocations(dest) {
  const blocks = KEYWORD_SLUGS.flatMap((slug) => {
    const file = `/${slug}/index.html`
    const loc = `location = /${slug} {
    add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
    try_files ${file} /index.html;
}`
    const locSlash = `location = /${slug}/ {
    add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0" always;
    try_files ${file} /index.html;
}`
    return [loc, locSlash]
  })
  const body = `# Generated — ZeOrbit keyword landings (same header/footer SPA)\n${blocks.join('\n')}\n`
  fs.writeFileSync(dest, body)
}

function isSpaPath(urlPath) {
  const clean = (urlPath || '').split('?')[0].replace(/\/+$/, '') || '/'
  if (SPA_SHELL_ROUTES.some((route) => clean === `/${route}`)) return true
  const slug = clean.replace(/^\//, '')
  return KEYWORD_SET.has(slug.toLowerCase())
}

/** Serve the Vite app instead of crawler-only public/{route}/index.html. */
export function spaPublicShells() {
  return {
    name: 'spa-public-shells',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
          next()
          return
        }
        if (isSpaPath(req.url)) {
          req.url = '/index.html'
        }
        next()
      })
    },
    closeBundle() {
      const dist = path.resolve(__dirname, 'dist')
      const indexPath = path.join(dist, 'index.html')
      if (!fs.existsSync(indexPath)) return
      const index = fs.readFileSync(indexPath, 'utf8')
      for (const route of SPA_SHELL_ROUTES) {
        const destDir = path.join(dist, route)
        fs.mkdirSync(destDir, { recursive: true })
        const kw = route === 'news' ? null : keywordLandingContent(route)
        const html = kw
          ? applyKeywordSeo(index, kw)
          : applyRouteSeo(index, route)
        fs.writeFileSync(path.join(destDir, 'index.html'), html)
      }
      writeNginxKeywordLocations(path.join(dist, 'nginx-keyword-landings.conf'))
    },
  }
}
