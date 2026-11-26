import { Link } from 'react-router-dom'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import SeoHead from '../components/SeoHead'
import { INDUSTRIES } from '../data/premiumHome'
import { industryPath } from '../data/industryPages'

export default function IndustriesPage() {
  return (
    <div className="cz-page">
      <SeoHead
        title="Industries — ZeOrbit"
        description="Websites, apps, and search for the industries ZeOrbit works with."
        path="/industries"
        localBusiness={false}
      />
      <RevampHeader />
      <main style={{ padding: '140px 0 72px' }}>
        <div className="rv-shell" style={{ maxWidth: 980 }}>
          <p style={{ letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: 12, fontWeight: 700, color: '#6b7280' }}>
            {INDUSTRIES.kicker}
          </p>
          <h1 style={{ fontSize: 'clamp(32px, 4vw, 48px)', letterSpacing: '-0.03em', margin: '8px 0 12px' }}>{INDUSTRIES.title}</h1>
          <p style={{ maxWidth: 640, color: '#374151', lineHeight: 1.6 }}>{INDUSTRIES.line}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 28 }}>
            {INDUSTRIES.items.map((item) => (
              <Link key={item.label} to={industryPath(item.label)} style={{ display: 'block', padding: 16, borderRadius: 16, border: '1px solid #e6e6e8', textDecoration: 'none', color: 'inherit', background: '#fff' }}>
                <strong style={{ display: 'block', marginBottom: 6 }}>{item.label}</strong>
                <span style={{ color: '#4b5563', fontSize: 14, lineHeight: 1.5 }}>{item.blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
