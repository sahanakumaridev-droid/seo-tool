import { Link } from 'react-router-dom'
import { ArrowRight, Mail, Phone } from 'lucide-react'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import ContactForm from '../components/revamp/ContactForm'
import { AI_HUB, AI_SERVICES } from '../data/aiServices'
import { SITE_CONTACT } from '../data/revampContent'
import './custom-ai-systems.css'

export default function CustomAiSystemsPage() {
  return (
    <div className="cz-page zo-ai-page">
      <RevampHeader />
      <main>
        <section className="zo-ai-hero">
          <div className="zo-ai-wrap">
            <p className="zo-ai-kicker">{AI_HUB.eyebrow}</p>
            <h1>{AI_HUB.title}</h1>
            <p className="zo-ai-lead">{AI_HUB.lead}</p>
            <ul className="zo-ai-proof">
              {AI_HUB.proof.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="zo-ai-hero-actions">
              <a className="zo-ai-btn" href="#ai-services">
                Explore the 12 AI services
                <ArrowRight size={16} />
              </a>
              <a className="zo-ai-btn is-ghost" href={`mailto:${SITE_CONTACT.email}`}>
                <Mail size={16} />
                {SITE_CONTACT.email}
              </a>
            </div>
          </div>
        </section>

        <section className="zo-ai-intro">
          <div className="zo-ai-wrap zo-ai-intro-grid">
            <article>
              <h2>Traditional software, plus AI that finishes the work</h2>
              <p>
                ZeOrbit still builds websites, iOS and Android apps, and SEO. Custom AI Systems is the
                service category for companies that need agents, assistants, retrieval, and automation
                around the tools they already run — not another unused dashboard.
              </p>
            </article>
            <article>
              <h2>Built for a finished outcome</h2>
              <p>
                A useful system qualifies the lead, drafts the proposal, answers from approved
                documents, or updates the record. A person stays on exceptions, pricing, and final
                approval. That is the difference between a demo and an operating system.
              </p>
            </article>
          </div>
        </section>

        <section id="ai-services" className="zo-ai-grid-section">
          <div className="zo-ai-wrap">
            <p className="zo-ai-kicker">Service categories</p>
            <h2>Twelve Custom AI Systems offerings</h2>
            <div className="zo-ai-grid">
              {AI_SERVICES.map((service) => (
                <Link key={service.slug} className="zo-ai-card" to={`/custom-ai-systems/${service.slug}`}>
                  <p>{service.kicker}</p>
                  <h3>{service.label}</h3>
                  <span>{service.summary}</span>
                  <strong>
                    View service
                    <ArrowRight size={14} />
                  </strong>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="zo-ai-contact">
          <div className="zo-ai-wrap zo-ai-contact-grid">
            <div>
              <p className="zo-ai-kicker">Start a conversation</p>
              <h2>Tell us the workflow you want finished.</h2>
              <p>
                Call {SITE_CONTACT.phone} or email{' '}
                <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>.
              </p>
              <a className="zo-ai-phone" href={`tel:${SITE_CONTACT.phoneTel}`}>
                <Phone size={16} />
                {SITE_CONTACT.phone}
              </a>
            </div>
            <ContactForm hideIntro submitLabel="Get a free quote" />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
