export const APP_BRAND = String(import.meta.env.VITE_APP_BRAND || 'zeorbit').toLowerCase()
export const isHgBrand = () => APP_BRAND === 'hg'

export const brandConfig = isHgBrand()
  ? {
      name: 'HG',
      tagline: 'CRM + SEO',
      domain: 'hg-seo.demo',
      website: 'https://hg-seo.demo',
      logoLight: '/hg-logo.svg',
      logoDark: '/hg-logo.svg',
      logoAlt: 'HG',
      hideEnvironmentSwitcher: true,
      defaultProject: { business_name: 'HG', website: 'https://hg-seo.demo' },
    }
  : {
      name: 'ZeOrbit',
      tagline: 'CRM + SEO',
      domain: 'zeorbit.com',
      website: 'https://zeorbit.com',
      logoLight: '/zeorbit-logo.png',
      logoDark: '/zeorbit-logo-nav.png',
      logoAlt: 'ZeOrbit',
      hideEnvironmentSwitcher: false,
      defaultProject: { business_name: 'ZeOrbit', website: 'https://zeorbit.com' },
    }