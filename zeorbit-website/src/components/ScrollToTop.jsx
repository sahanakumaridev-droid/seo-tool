import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isKeywordLandingSlug } from '../data/keywordLandings'

/** Reset scroll on every route change so tab navigation always opens at the top. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const slug = pathname.replace(/^\//, '')
    if (hash && isKeywordLandingSlug(slug)) {
      window.history.replaceState(null, '', `${pathname}${window.location.search || ''}`)
      window.scrollTo(0, 0)
      return
    }
    if (hash) {
      const id = decodeURIComponent(hash.replace(/^#/, ''))
      window.requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}
