import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Mail } from 'lucide-react'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import ContactForm from '../components/revamp/ContactForm'
import { AI_SERVICES, aiServiceBySlug } from '../data/aiServices'
import { SITE_CONTACT } from '../data/revampContent'
import NotFoundPage from './NotFoundPage'
import './custom-ai-systems.css'

export default function AiServiceDetailPage() {
  const { slug } = useParams()
  const service = aiServiceBySlug(slug)
  if (!service) return <NotFoundPage />

  return (
    <div className="cz-page zo-ai-page">
      <RevampHeader />
      <main>
        <section className="zo-ai-hero">
          <div className="zo-ai-wrap">
            <p className="zo-ai-kicker">
              <Link to="/custom-ai-systems">Custom AI Systems</Link>
              {' · '}
              {service.kicker}
            </p>
            <h1>{service.title}</h1>
            <p className="zo-ai-lead">{service.copy}</p>
            <div className="zo-ai-hero-actions">
              <a className="zo-ai-btn" href="#contact">
                Discuss this system
                <ArrowRight size={16} />
              </a>
              <a className="zo-ai-btn is-ghost" href={`mailto:${SITE_CONTACT.email}`}>
                <Mail size={16} />
                {SITE_CONTACT.email}
              </a>
            </div>
          </div>
        </section>

        <section className="zo-ai-detail">
          <div className="zo-ai-wrap zo-ai-detail-grid">
            <div>
              <h2>What this engagement includes</h2>
              <ul>
                {service.points.map((point) => (
                  <li key={point}>
                    <CheckCircle2 size={18} />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <aside>
              <h2>Typical outcomes</h2>
              <ul className="zo-ai-outcomes">
                {service.outcomes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </aside>
          </div>
        </section>

        <section className="zo-ai-related">
          <div className="zo-ai-wrap">
            <h2>Related AI services</h2>
            <div className="zo-ai-related-row">
              {AI_SERVICES.filter((item) => item.slug !== service.slug)
                .slice(0, 4)
                .map((item) => (
                  <Link key={item.slug} to={`/custom-ai-systems/${item.slug}`}>
                    {item.label}
                  </Link>
                ))}
            </div>
          </div>
        </section>

        <section id="contact" className="zo-ai-contact">
          <div className="zo-ai-wrap zo-ai-contact-grid">
            <div>
              <p className="zo-ai-kicker">{service.label}</p>
              <h2>Scope this system with ZeOrbit.</h2>
              <p>
                Email <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> or use the form.
                Voice dictation is optional; typing always works.
              </p>
            </div>
            <ContactForm hideIntro submitLabel="Get a free quote" />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
