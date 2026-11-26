/** Srinithi's member account (not admin / not Fragranzy Shopify mode). */
export function isSrinithiMember() {
  try {
    const u = JSON.parse(localStorage.getItem('mp_user') || '{}')
    const email = String(u.email || '').toLowerCase()
    return email === 'srinithi' || email === 'srinithi@zeorbit.com'
  } catch {
    return false
  }
}

/** True when the logged-in marketplace user is an admin. */
export function isAppAdmin() {
  try {
    const u = JSON.parse(localStorage.getItem('mp_user') || '{}')
    const role = String(u.role || '').toLowerCase()
    const email = String(u.email || '').toLowerCase()
    return role === 'admin' || email === 'admin' || email === 'admin@zeorbit.com'
  } catch {
    return false
  }
}