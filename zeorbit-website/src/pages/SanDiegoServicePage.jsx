import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Phone } from 'lucide-react'
import { FaqItem } from '../components/FaqAccordion'
import RevampHeader from '../components/revamp/RevampHeader'
import ContactForm from '../components/revamp/ContactForm'
import SiteFooter from '../components/SiteFooter'
import { Reveal } from '../components/premium/Reveal'
import { AppHeroPhones } from '../components/premium/DeviceMocks'
import { SITE_CONTACT } from '../data/revampContent'
import { scrollToHashId } from '../hooks/useHashScroll'
import { SAN_DIEGO_PAGES } from '../data/sanDiegoPages'
import '../components/premium/premium-home.css'
import './website-design-page.css'

export default function SanDiegoServicePage() {
  const { pathname } = useLocation()
  const page = SAN_DIEGO_PAGES[pathname]
  const [openFaq, setOpenFaq] = useState(-1)
  if (!page) return null

  return (
    <div className="cz-page wds-page" data-hero="light">
      <RevampHeader />

      <section className="wds-section" style={{ paddingTop: 'calc(var(--cz-header-clear, 108px) + 36px)' }}>
        <div className="cz-rail">
          <Reveal className="wds-section-head">
            <p className="cz-kicker">{page.kicker}</p>
            <h1>{page.h1}</h1>
            <p className="cz-whisper">{page.lead}</p>
          </Reveal>
          {pathname === '/mobile-app-development-san-diego' ? (
            <div className="wds-hero-visual" style={{ marginTop: 12 }}>
              <AppHeroPhones />
            </div>
          ) : null}
          <div style={{ marginTop: 22 }}>
            <button type="button" className="cz-btn-solid" onClick={() => scrollToHashId('contact')}>
              {page.cta}
              <ArrowRight size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </section>

      <section className="wds-section wds-section-snow">
        <div className="cz-rail">
          <Reveal className="wds-section-head">
            <p className="cz-kicker">How the work moves</p>
            <h2>{page.processTitle}</h2>
          </Reveal>
          <ol className="wds-process">
            {page.steps.map((step) => (
              <Reveal as="li" key={step.title} className="wds-process-step">
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="wds-section">
        <div className="cz-rail wds-support-grid">
          <Reveal className="wds-support-copy">
            <p className="cz-kicker">What is included</p>
            <h2>{page.includedTitle}</h2>
            <p className="cz-whisper">{page.includedLead}</p>
            <ul>
              {page.included.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={17} strokeWidth={2} />
                  {item}
                </li>
              ))}
            </ul>
            <a className="wds-hero-ghost" href={`tel:${SITE_CONTACT.phoneTel}`} style={{ marginTop: 8 }}>
              <Phone size={15} strokeWidth={2.4} />
              Call {SITE_CONTACT.phone}
            </a>
          </Reveal>
        </div>
      </section>

      <section className="wds-section wds-section-snow">
        <div className="cz-rail wds-faq-rail">
          <Reveal className="wds-section-head">
            <p className="cz-kicker">FAQ</p>
            <h2>Questions before the first conversation.</h2>
          </Reveal>
          <div className="wds-faq-list">
            {page.faqs.map((item, i) => (
              <FaqItem
                key={item.q}
                item={item}
                open={openFaq === i}
                onToggle={() => setOpenFaq(openFaq === i ? -1 : i)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="wds-final">
        <div className="cz-rail wds-final-inner">
          <Reveal className="wds-final-copy">
            <p className="wds-final-eyebrow">{page.kicker}</p>
            <h2>{page.closeTitle}</h2>
            <p>{page.closeCopy}</p>
            <a className="wds-final-call" href={`tel:${SITE_CONTACT.phoneTel}`}>
              <Phone size={16} strokeWidth={2.2} />
              Prefer to talk? {SITE_CONTACT.phone}
            </a>
          </Reveal>
          <div id="contact" className="wds-final-form">
            <div className="wds-final-form-head">
              <p>Project inquiry</p>
              <h3>{page.cta}</h3>
            </div>
            <ContactForm hideIntro submitLabel="Get a free quote" />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}
