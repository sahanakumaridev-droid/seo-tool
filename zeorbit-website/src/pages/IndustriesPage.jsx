import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import SeoHead from '../components/SeoHead'
import { INDUSTRY_GROUPS } from '../data/industryCatalog'
import { industryPath } from '../data/industryPages'
import './industry-page.css'

export default function IndustriesPage() {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const groups = useMemo(() => {
    if (!needle) return INDUSTRY_GROUPS
    return INDUSTRY_GROUPS
      .map((group) => ({
        ...group,
        children: group.children.filter((child) => `${group.label} ${child.label}`.toLowerCase().includes(needle)),
      }))
      .filter((group) => group.label.toLowerCase().includes(needle) || group.children.length)
  }, [needle])

  return (
    <div className="cz-page">
      <SeoHead
        title="Industries We Serve — ZeOrbit"
        description="Websites, mobile apps, and marketing for the businesses ZeOrbit serves."
        path="/industries"
        localBusiness={false}
      />
      <RevampHeader />
      <main style={{ padding: '140px 0 72px' }}>
        <div className="rv-shell" style={{ maxWidth: 1100 }}>
          <p className="cz-industries-kicker">Industries We Serve</p>
          <h1 style={{ fontSize: 'clamp(32px, 4vw, 48px)', letterSpacing: '-0.03em', margin: '8px 0 12px' }}>Find your industry</h1>
          <p style={{ maxWidth: 640, color: '#374151', lineHeight: 1.6 }}>
            Websites, mobile apps, and marketing for the businesses we work with. Open one to see what we build.
          </p>
          <input
            className="zo-ind-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find your industry"
            aria-label="Find your industry"
          />
          {groups.map((group) => (
            <section key={group.slug} style={{ marginTop: 28 }}>
              <h2 style={{ fontSize: 22, margin: '0 0 12px' }}>
                <Link to={industryPath(group.label)}>{group.label}</Link>
              </h2>
              <div className="zo-ind-grid">
                {(needle ? group.children : [group]).map((item) => (
                  <Link key={item.slug} to={`/industries/${item.slug}`} className="zo-ind-card">
                    <img src={`/showcase/industries/ref/${item.slug}.jpg`} alt="" onError={(event) => { event.currentTarget.src = item.image }} />
                    <span>
                      <strong>{item.label}</strong>
                      <em>{item.summary}</em>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
          {!groups.length ? <p>No industry matches that search.</p> : null}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
