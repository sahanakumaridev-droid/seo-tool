# Areas We Serve — page inventory

Hub: **https://zeorbit.com/areas**

Each city page includes unique `title`, `lead`, `whyTitle`, `servicesTitle`, `faqTitle`, `localSpotlight`, bullet copy, services, and FAQs (see `src/data/areaPages/`).

## San Diego County (8)

| City | URL |
|------|-----|
| San Diego | https://zeorbit.com/areas/san-diego |
| El Cajon | https://zeorbit.com/areas/el-cajon |
| Carlsbad | https://zeorbit.com/areas/carlsbad |
| Chula Vista | https://zeorbit.com/areas/chula-vista |
| Oceanside | https://zeorbit.com/areas/oceanside |
| La Jolla | https://zeorbit.com/areas/la-jolla |
| Encinitas | https://zeorbit.com/areas/encinitas |
| Escondido | https://zeorbit.com/areas/escondido |

## Los Angeles & Orange County (7)

| City | URL |
|------|-----|
| Los Angeles | https://zeorbit.com/areas/los-angeles |
| Orange County | https://zeorbit.com/areas/orange-county |
| Santa Monica | https://zeorbit.com/areas/santa-monica |
| Long Beach | https://zeorbit.com/areas/long-beach |
| Pasadena | https://zeorbit.com/areas/pasadena |
| Anaheim | https://zeorbit.com/areas/anaheim |
| Irvine | https://zeorbit.com/areas/irvine |

## San Francisco Bay Area (5)

| City | URL |
|------|-----|
| San Francisco | https://zeorbit.com/areas/san-francisco |
| Oakland | https://zeorbit.com/areas/oakland |
| San Jose | https://zeorbit.com/areas/san-jose |
| Berkeley | https://zeorbit.com/areas/berkeley |
| Palo Alto | https://zeorbit.com/areas/palo-alto |

## California, other states & nationwide (6)

| Market | URL |
|--------|-----|
| California | https://zeorbit.com/areas/california |
| Texas | https://zeorbit.com/areas/texas |
| Florida | https://zeorbit.com/areas/florida |
| New York | https://zeorbit.com/areas/new-york |
| Arizona | https://zeorbit.com/areas/arizona |
| Nationwide U.S. | https://zeorbit.com/areas/nationwide |

**Total: 26 location pages + hub**

## Maintenance

- Data: `src/data/areas.js` + `src/data/areaPages/*.js`
- UI: `src/pages/AreasPage.jsx` (hub lists all URLs by region)
- Prerender shells: `vite.spa-shells.js` (from `AREA_SLUGS`)
- After adding a slug: extend regional file, verify hub inventory, run build, deploy