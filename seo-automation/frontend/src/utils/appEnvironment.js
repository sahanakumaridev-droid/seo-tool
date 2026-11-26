/** ZeOrbit SEO vs Shopify store publishing — separate routes and storage. */

export const ENV_SHOPIFY = 'shopify'
export const ENV_ZEORBIT = 'zeorbit'
export const PREF_KEY = 'seo_preferred_environment'

export function getPreferredEnvironment() {
  try {
    return localStorage.getItem(PREF_KEY) === ENV_SHOPIFY ? ENV_SHOPIFY : ENV_ZEORBIT
  } catch {
    return ENV_ZEORBIT
  }
}

export function setPreferredEnvironment(env) {
  try {
    localStorage.setItem(PREF_KEY, env === ENV_SHOPIFY ? ENV_SHOPIFY : ENV_ZEORBIT)
  } catch { /* ignore */ }
}

/** Post-login landing when there is no ?from= redirect. */
export function homeAfterLogin(role, hasProject) {
  const admin = String(role || '').toLowerCase() === 'admin'
  if (!admin && getPreferredEnvironment() === ENV_SHOPIFY) {
    setPreferredEnvironment(ENV_ZEORBIT)
  }
  if (admin && getPreferredEnvironment() === ENV_SHOPIFY) return '/shopify'
  if (admin) return '/content'
  return hasProject ? '/' : '/onboarding'
}

export function isShopifyEnvironment() {
  if (typeof window === 'undefined') return false
  const path = window.location.pathname || ''
  if (path === '/shopify' || path.startsWith('/shopify/')) return true
  return new URLSearchParams(window.location.search).get('publish') === 'shopify'
}

export function applyShopifyEnvironment() {
  sessionStorage.setItem('seo_publish_dest', 'shopify')
  sessionStorage.setItem('seo_environment', ENV_SHOPIFY)
}

export function applyZeorbitEnvironment() {
  sessionStorage.removeItem('seo_publish_dest')
  sessionStorage.setItem('seo_environment', ENV_ZEORBIT)
}