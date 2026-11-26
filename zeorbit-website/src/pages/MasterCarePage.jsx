import { Link } from 'react-router-dom'
import { Mail, Phone } from 'lucide-react'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import SeoHead from '../components/SeoHead'
import { SITE_CONTACT } from '../data/revampContent'
import './legal-page.css'

const buttonDark = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  background: '#111',
  color: '#fff',
  textDecoration: 'none',
  borderRadius: 999,
  padding: '12px 18px',
  fontWeight: 700,
}
const buttonLight = {
  ...buttonDark,
  background: '#fff',
  color: '#111',
  border: '1px solid #d4d4d8',
}

const CARDS = [
  {
    title: 'Updates',
    body: 'Core, plugin, and theme updates applied so the site does not sit on an old version.',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&h=640&fit=crop',
  },
  {
    title: 'Backups',
    body: 'A copy of the site kept so a broken change can be put back.',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=900&h=640&fit=crop',
  },
  {
    title: 'Fixes',
    body: 'Help when a form stops sending, a page looks wrong, or a login fails.',
    image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=900&h=640&fit=crop',
  },
  {
    title: 'A person to call',
    body: 'One team that already knows the site, instead of starting over with a new vendor.',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=900&h=640&fit=crop',
  },
]

export default function MasterCarePage() {
  return (
    <div className="cz-page zo-legal-page">
      <SeoHead
        title="Master Care — ZeOrbit"
        description="Website updates, backups, security, and support after launch."
        path="/master-care"
        localBusiness={false}
      />
      <RevampHeader />
      <main className="zo-legal-main" id="main">
        <div className="rv-shell zo-legal-inner" style={{ maxWidth: 920 }}>
          <p className="zo-legal-kicker">Websites</p>
          <h1>Master Care</h1>
          <p className="zo-legal-lead">Updates, backups, and help after the site is live.</p>
          <img
            src="https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=1400&h=760&fit=crop"
            alt="A team reviewing a website on a laptop"
            style={{ width: '100%', height: 360, objectFit: 'cover', borderRadius: 20, display: 'block', margin: '0 0 24px' }}
          />
          <p>
            Master Care is the work that happens after launch. ZeOrbit watches updates, keeps backups, and fixes the
            pages, forms, and logins that break in ordinary use.
          </p>
          <p>
            It fits a WordPress site, a store, or a custom site. The point is the same: the site stays online and
            someone who built it is still available.
          </p>
          <section className="zo-legal-section">
            <h2>What this covers</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginTop: 16 }}>
              {CARDS.map((card) => (
                <article key={card.title} style={{ border: '1px solid #e6e6e8', borderRadius: 16, overflow: 'hidden', background: '#fff' }}>
                  <img src={card.image} alt="" style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }} />
                  <div style={{ padding: '12px 14px 16px' }}>
                    <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{card.title}</h3>
                    <p style={{ margin: 0 }}>{card.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            <a href={`tel:${SITE_CONTACT.phoneTel}`} style={buttonDark}><Phone size={16} aria-hidden />{SITE_CONTACT.phone}</a>
            <Link to="/contact#contact" style={buttonLight}><Mail size={16} aria-hidden />Contact form</Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
