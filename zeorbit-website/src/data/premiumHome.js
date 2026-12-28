/** Cinematic homepage — product-launch storytelling + curated showcase imagery. */

import { HOME_INDUSTRY_ITEMS } from './industryCatalog'

export const HERO = {
  brand: 'ZeOrbit',
  eyebrow: 'Web · Apps · Growth',
  headline: 'Fundamental honesty\nis the keystone of business.',
  line: 'Clear work. Clear pricing. Websites, apps, SEO, and care you can trust — built to help ambitious brands grow.',
  primaryCta: 'Start with Master Care',
  primaryHref: '/?service=Master%20Care#contact',
  scene: '/videos/hero-agency-poster.webp',
  sceneAlt: 'ZeOrbit web design agency cinematic brand film',
  video: '/videos/hero-agency.mp4',
}

/** Alternating content | image strips right after hero (not an immediate full-bleed film). */
export const SERVICE_STRIPS = [
  {
    id: 'websites',
    num: '01',
    label: 'Web Design',
    title: 'Website design people trust before they call.',
    line: '',
    href: '/website-designing',
    cta: 'Explore websites',
    image: '/showcase/pro/web-wide.webp',
    video: '/videos/hero-devices.mp4',
    flip: false,
  },
  {
    id: 'apps',
    num: '02',
    label: 'App Design',
    title: 'Apps people actually open.',
    line: '',
    href: '/mobile-apps',
    cta: 'Explore apps',
    image: '/showcase/mobile-phones-fan.webp',
    alt: 'Several phones showing mobile app screens',
    flip: true,
  },
  {
    id: 'seo',
    num: '03',
    label: 'SEO & Ads',
    title: 'SEO that gets you found.',
    line: 'Technical SEO, local visibility, and paid campaigns that bring qualified demand — not vanity traffic.',
    href: '/seo-ppc',
    cta: 'Explore SEO',
    image: '/showcase/pro/commerce-storefront.webp',
    flip: false,
  },
  {
    id: 'branding',
    num: '04',
    label: 'Graphic Design',
    title: 'Identity that moves people.',
    line: 'Visual systems and creative direction that make your brand unmistakable on every screen.',
    href: '/website-designing#ux',
    cta: 'Explore branding',
    image: '/showcase/pro/graphic-wide-4.webp',
    flip: true,
  },
]

/** Studio 3–style full-bleed story panels — used mid-page, never right after hero. */
export const FILM_PANELS = {
  afterWork: {
    id: 'craft',
    label: 'Website Design',
    title: 'Designed to convert.\nBuilt to last.',
    line: 'Premium WordPress, Shopify, and custom websites for brands that need to look sharp and sell.',
    href: '/website-designing',
    cta: 'See website craft',
    mediaType: 'video',
    media: '/videos/hero-devices.mp4',
    poster: '/showcase/hero-devices-product.png',
  },
  beforeReviews: {
    id: 'growth',
    label: 'Digital Marketing',
    title: 'Get found.\nGet chosen.',
    line: 'SEO, ads, and local growth strategies that put the right customers in front of your business.',
    href: '/seo-ppc',
    cta: 'Explore growth',
    mediaType: 'image',
    media: '/showcase/ux-designer-desk.png',
    poster: '/showcase/ux-designer-desk.png',
  },
}

export const INDUSTRIES = {
  kicker: 'Industries We Serve',
  title: 'Growth built around your industry.',
  line: 'Websites, apps, and marketing for the businesses we work with. Open one to see what we build.',
  items: HOME_INDUSTRY_ITEMS,
}

export const INTRO = {
  headline: 'San Diego based.\nNationwide reach.',
  line: 'ZeOrbit builds websites, apps, and growth systems for ambitious brands across the United States — with hands-on strategy from first sketch to launch.',
}

export const PORTFOLIO = {
  kicker: 'Our Work',
  headline: 'Work that performs.',
  items: [
    {
      num: '01',
      title: 'Premium websites',
      meta: 'WordPress · Shopify · Custom web',
      copy: 'High-converting sites with clear structure, fast load times, and SEO baked in from day one — built for brands that need to look premium and sell.',
      result: 'Launch-ready in weeks, not months',
      image: '/showcase/hero-mac-ipad-product.webp',
      alt: 'Premium website shown on MacBook and iPad',
      href: '/website-designing',
      tone: 'dark',
      flip: false,
    },
    {
      num: '02',
      title: 'Mobile products',
      meta: 'iOS · Android · Cross-platform',
      copy: 'Native and cross-platform apps with real backends, clean UX, and App Store–ready delivery — so your product feels as polished as the brand behind it.',
      result: 'From wireframe to store listing',
      image: '/showcase/mobile-phones-fan.webp',
      alt: 'Web, app, and ecommerce work shown on laptop, phone, and tablet',
      href: '/mobile-apps',
      tone: 'light',
      flip: true,
      mediaFit: 'wide',
    },
    {
      num: '03',
      title: 'Ecommerce - stores',
      meta: 'Shopify · WooCommerce · Payments',
      copy: 'Ecommerce experiences that make browsing effortless — collections, product pages, and checkout flows designed to turn visitors into paying customers.',
      result: 'Built to convert on every device',
      image: '/showcase/pro/commerce-storefront.webp',
      alt: 'Fashion ecommerce store merchandised for conversion',
      href: '/website-designing',
      tone: 'dark',
      flip: true,
    },
    {
      num: '04',
      title: 'Growth systems',
      meta: 'SEO · Ads · Analytics',
      copy: 'Technical SEO, paid media, and reporting that show what is working — so you can double down on channels that bring qualified leads.',
      result: 'Traffic you can measure and scale',
      image: '/showcase/growth-charts-blue.png',
      alt: 'Laptop and phone on a desk for a ZeOrbit growth campaign',
      href: '/seo-ppc',
      tone: 'dark',
      flip: true,
    },
  ],
}

export const FINAL_CTA = {
  headline: 'Contact Us',
  line: 'Websites, apps, SEO, and custom AI systems — tell us what you need and we will map a clear next step.',
}
