import { useEffect, useState } from 'react'
import BrandLoader from './BrandLoader'
import { isHgBrand } from '../config/brand'

const CACHE_KEY = 'zo_geo_cc'
const US_ONLY_PATH = '/us-only.html'

async function lookupCountry() {
  const cached = sessionStorage.getItem(CACHE_KEY)
  if (cached) return cached
  try {
    const res = await fetch('https://ipwho.is/?fields=success,country_code', { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return ''
    const data = await res.json()
    const code = String(data.country_code || '').toUpperCase()
    if (code.length === 2) sessionStorage.setItem(CACHE_KEY, code)
    return code
  } catch {
    return ''
  }
}

export default function UsaGate({ children }) {
  const host = window.location.hostname
  const skip = import.meta.env.VITE_SKIP_US_GATE === 'true'
    || isHgBrand()
    || host.endsWith('.vercel.app')
    || ['localhost', '127.0.0.1'].includes(host)
  const [allowed, setAllowed] = useState(skip)

  useEffect(() => {
    if (skip) return undefined
    let cancelled = false
    lookupCountry().then((code) => {
      if (cancelled) return
      if (code === 'US') setAllowed(true)
      else window.location.replace(US_ONLY_PATH)
    })
    return () => { cancelled = true }
  }, [skip])

  if (!allowed) {
    return (
      <div style={{ minHeight: '100vh', background: '#fafaf8' }}>
        <BrandLoader label="Loading…" />
      </div>
    )
  }
  return children
}