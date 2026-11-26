import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Phone } from 'lucide-react'
import { FaqItem } from '../components/FaqAccordion'
import RevampHeader from '../components/revamp/RevampHeader'
import ContactForm from '../components/revamp/ContactForm'
import SiteFooter from '../components/SiteFooter'
import SeoHead from '../components/SeoHead'
import { Reveal } from '../components/premium/Reveal'
import { SITE_CONTACT } from '../data/revampContent'
import { scrollToHashId } from '../hooks/useHashScroll'
import '../components/premium/premium-home.css'
import './website-design-page.css'

const STEPS = [
  {
    title: 'The pages the business needs',
    copy: 'Services, proof, and a way to get in touch. The site starts from those pages, not a leftover demo theme.',
  },
  {
    title: 'Layouts for phone and desktop',
    copy: 'Each page is laid out so the offer, the proof, and the next step stay readable on a phone and on a desk.',
  },
  {
    title: 'A structure search can read',
    copy: 'Headings, links, and page names stay clear so people and search engines can tell what the business does.',
  },
  {
    title: 'A site the team can update',
    copy: 'Text and photos sit in WordPress so the team can change them after launch without a rebuild.',
  },
]

const INCLUDED = [
  'Custom WordPress pages built around the offer',
  'AI-assisted features where they help the visitor finish a task',
  'Responsive layouts for phone and desktop',
  'SEO-friendly headings, links, and page structure',
  'Performance work so the site stays light',
  'A handoff so the team can edit content',
]

const FAQS = [
  {
    q: 'Is this a new site or a rebuild?',
    a: 'Either. A new WordPress site starts from the pages the business needs. A rebuild keeps the content that still works and replaces the layout, speed, and structure around it.',
  },
  {
    q: 'Can our team edit the site after launch?',
    a: 'Yes. Posts and pages are set up so the team can change text and photos in WordPress without calling for a rebuild.',
  },
  {
    q: 'Where does ZeOrbit work?',
    a: 'ZeOrbit is available in the United States.',
  },
]

function scrollToContact() {
  scrollToHashId('contact')
}

export default function WordPressPage() {
  const [openFaq, setOpenFaq] = useState(-1)

  return (
    <div className="cz-page wds-page" data-hero="light">
      <SeoHead
        title="WordPress Business Website Development — ZeOrbit"
        description="Custom WordPress websites with AI-powered features, responsive layouts, SEO-friendly structure, and performance optimization tailored to your business needs."
        path="/wordpress-website-design"
        localBusiness={false}
      />
      <RevampHeader />

      <section className="wds-section" style={{ paddingTop: 'calc(var(--cz-header-clear, 108px) + 36px)' }}>
        <div className="cz-rail">
          <Reveal className="wds-section-head">
            <p className="cz-kicker">WordPress Web Design</p>
            <h1>WordPress Business Website Development</h1>
            <p className="cz-whisper">
              Custom WordPress websites with AI-powered features, responsive layouts, SEO-friendly structure, and performance optimization tailored to your business needs.
            </p>
          </Reveal>
          <img
            className="wp-shot"
            src="/banners/wordpress-website-design.png"
            width="1024"
            height="377"
            alt="WordPress website development: AI, SEO, and fast performance around a custom business site."
          />
          <div style={{ marginTop: 22 }}>
            <button type="button" className="cz-btn-solid" onClick={scrollToContact}>
              Build my WordPress website
              <ArrowRight size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </section>

      <section className="wds-section wds-section-snow">
        <div className="cz-rail">
          <Reveal className="wds-section-head">
            <p className="cz-kicker">How a build moves</p>
            <h2>From the pages you need to a site you can edit.</h2>
          </Reveal>
          <ol className="wds-process">
            {STEPS.map((step) => (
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
            <h2>The site, the structure, and the handoff.</h2>
            <p className="cz-whisper">
              ZeOrbit builds the WordPress site around how the business sells and gets found, then leaves it ready for the team to update.
            </p>
            <ul>
              {INCLUDED.map((item) => (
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
            <h2>Before the first page is built.</h2>
          </Reveal>
          <div className="wds-faq-list">
            {FAQS.map((item, i) => (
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
            <p className="wds-final-eyebrow">WordPress Web Design</p>
            <h2>Tell us what the site needs to do.</h2>
            <p>A short brief is enough to start: the pages, the offer, and how people should get in touch.</p>
            <a className="wds-final-call" href={`tel:${SITE_CONTACT.phoneTel}`}>
              <Phone size={16} strokeWidth={2.2} />
              Prefer to talk? {SITE_CONTACT.phone}
            </a>
          </Reveal>
          <div id="contact" className="wds-final-form">
            <div className="wds-final-form-head">
              <p>Project inquiry</p>
              <h3>Build my WordPress website</h3>
            </div>
            <ContactForm hideIntro submitLabel="Get a free quote" />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}
