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
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  background: '#fff',
  color: '#111',
  textDecoration: 'none',
  borderRadius: 999,
  padding: '12px 18px',
  fontWeight: 700,
  border: '1px solid #d4d4d8',
}

const CARDS = [
  {
    title: 'Professional email',
    body: 'Mail on your own domain, with the names and shared boxes your team already uses.',
    image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&h=640&fit=crop',
  },
  {
    title: 'Outlook setup',
    body: 'Desktop and phone Outlook so mail, calendar, and contacts open in one place.',
    image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&h=640&fit=crop',
  },
  {
    title: 'Mailbox migration',
    body: 'Existing mail moved into Microsoft 365 so the team does not start from an empty inbox.',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=900&h=640&fit=crop',
  },
  {
    title: 'Troubleshooting',
    body: 'Help when a message will not send, a sign-in fails, or a shared mailbox needs a change.',
    image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&h=640&fit=crop',
  },
]

export default function Microsoft365Page() {
  return (
    <div className="cz-page zo-legal-page">
      <SeoHead
        title="Microsoft 365 — ZeOrbit"
        description="Business email setup and support. Professional email, Outlook, Microsoft 365 migration, and troubleshooting."
        path="/microsoft-365"
        localBusiness={false}
      />
      <RevampHeader />
      <main className="zo-legal-main" id="main">
        <div className="rv-shell zo-legal-inner" style={{ maxWidth: 920 }}>
          <p className="zo-legal-kicker">Business systems</p>
          <h1>Microsoft 365</h1>
          <p className="zo-legal-lead">Business email setup and support.</p>
          <img
            src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=1400&h=760&fit=crop"
            alt="A team working together in a bright office"
            style={{ width: '100%', height: 360, objectFit: 'cover', borderRadius: 20, display: 'block', margin: '0 0 24px' }}
          />
          <p>
            Professional email setup, Outlook configuration, Microsoft 365 migration, and troubleshooting to keep your
            business communication running smoothly.
          </p>
          <p>
            ZeOrbit sets up the mailbox, connects Outlook, and stays available when something in that mail stops
            working. ZeOrbit is available in the United States.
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
