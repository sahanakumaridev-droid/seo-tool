/**
 * Areas we serve — hub, regional groups, and per-city pages (unique copy in areaPages/*).
 */

import { sanDiegoCountyPages, SAN_DIEGO_COUNTY_SLUGS } from './areaPages/sanDiegoCounty.js'
import { losAngelesMetroPages, LOS_ANGELES_METRO_SLUGS } from './areaPages/losAngelesMetro.js'
import { sanFranciscoBayPages, SAN_FRANCISCO_BAY_SLUGS } from './areaPages/sanFranciscoBay.js'
import { nationwidePages, NATIONWIDE_SLUGS } from './areaPages/nationwide.js'

export const AREA_HUB = {
  eyebrow: 'Areas we serve',
  title: 'San Diego, Los Angeles, San Francisco & nationwide',
  lead:
    'ZeOrbit is headquartered in San Diego. We publish dedicated pages for cities and counties we serve — each with original copy, services, and FAQs — plus statewide and national programs.',
  metaTitle: 'Areas We Serve — ZeOrbit | San Diego, LA, SF & More',
  metaDescription:
    'Complete directory of ZeOrbit location pages: San Diego County, Los Angeles, Orange County, San Francisco Bay Area, California, Texas, Florida, New York, Arizona, and nationwide U.S.',
}

export const AREA_REGION_GROUPS = [
  {
    id: 'san-diego-county',
    title: 'San Diego County',
    description:
      'Headquarters on Balboa Avenue. North County, South Bay, East County, and coastal neighborhoods.',
    slugs: SAN_DIEGO_COUNTY_SLUGS,
  },
  {
    id: 'los-angeles-metro',
    title: 'Los Angeles & Orange County',
    description: 'LA County, OC hubs, and surrounding cities we build and market for regularly.',
    slugs: LOS_ANGELES_METRO_SLUGS,
  },
  {
    id: 'san-francisco-bay',
    title: 'San Francisco Bay Area',
    description: 'San Francisco, Silicon Valley, Peninsula, and East Bay location pages.',
    slugs: SAN_FRANCISCO_BAY_SLUGS,
  },
  {
    id: 'nationwide',
    title: 'California, other states & nationwide',
    description: 'Statewide programs and remote delivery across the United States.',
    slugs: NATIONWIDE_SLUGS,
  },
]

export const AREA_PAGES = {
  ...sanDiegoCountyPages,
  ...losAngelesMetroPages,
  ...sanFranciscoBayPages,
  ...nationwidePages,
}

export const AREA_SLUGS = Object.keys(AREA_PAGES)

/** Flat inventory: label + slug for chips, sitemaps, and footer. */
export const AREA_INVENTORY = AREA_SLUGS.map((slug) => ({
  slug,
  label: AREA_PAGES[slug].label,
  name: AREA_PAGES[slug].name,
  region: AREA_PAGES[slug].region,
  url: `https://zeorbit.com/areas/${slug}`,
}))

export const AREA_TIER_A = AREA_SLUGS.filter((slug) => AREA_PAGES[slug].tier !== 'b')
export const AREA_TIER_B = AREA_SLUGS.filter((slug) => AREA_PAGES[slug].tier === 'b')

/** Featured metros on hub hero grid (primary SEO targets). */
export const AREA_FEATURED_SLUGS = [
  'san-diego',
  'los-angeles',
  'san-francisco',
  'orange-county',
]

export const AREA_CHIPS = [
  { label: 'San Diego, CA', slug: 'san-diego' },
  { label: 'Los Angeles, CA', slug: 'los-angeles' },
  { label: 'San Francisco, CA', slug: 'san-francisco' },
  { label: 'Orange County', slug: 'orange-county' },
  { label: 'El Cajon, CA', slug: 'el-cajon' },
  { label: 'Carlsbad, CA', slug: 'carlsbad' },
  { label: 'Chula Vista, CA', slug: 'chula-vista' },
  { label: 'Oceanside, CA', slug: 'oceanside' },
  { label: 'California', slug: 'california' },
  { label: 'Nationwide U.S.', slug: 'nationwide' },
]

export function getAreaPage(slug) {
  return AREA_PAGES[slug] || null
}

export function getAreaRegionGroups() {
  return AREA_REGION_GROUPS.map((group) => ({
    ...group,
    pages: group.slugs.map((s) => AREA_PAGES[s]).filter(Boolean),
  }))
}