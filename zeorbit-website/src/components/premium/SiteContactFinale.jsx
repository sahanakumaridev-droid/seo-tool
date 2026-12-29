import { lazy, Suspense } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  Sparkles,
} from 'lucide-react'
import { WhenVisible } from './Reveal'
import { FINAL_CTA } from '../../data/premiumHome'
import { SITE_CONTACT } from '../../data/revampContent'
import PhoneLink from '../PhoneLink'
import './premium-home.css'

const ContactForm = lazy(() => import('../revamp/ContactForm'))

const STUDIOS = [
  {
    key: 'sanDiego',
    title: 'San Diego HQ',
    lines: [SITE_CONTACT.address.line1, SITE_CONTACT.address.line2],
    mapsUrl: SITE_CONTACT.address.mapsUrl,
    embed: SITE_CONTACT.address.streetEmbed,
  },
]

function ContactVisual() {
  return (
    <div className="cz-finale-visual" aria-hidden="true">
      <span className="cz-finale-orb cz-finale-orb-a" />
      <span className="cz-finale-orb cz-finale-orb-b" />
      <div className="cz-finale-envelope">
        <div className="cz-finale-envelope-flap" />
        <div className="cz-finale-envelope-body">
          <span className="cz-finale-at">@</span>
        </div>
      </div>
      <span className="cz-finale-float cz-finale-float-phone">
        <Phone size={16} strokeWidth={2.2} />
      </span>
      <span className="cz-finale-float cz-finale-float-plane">
        <Plane size={15} strokeWidth={2.2} />
      </span>
      <span className="cz-finale-float cz-finale-float-mail">
        <Mail size={15} strokeWidth={2.2} />
      </span>
      <span className="cz-finale-float cz-finale-float-chat">
        <MessageCircle size={15} strokeWidth={2.2} />
      </span>
    </div>
  )
}

export default function SiteContactFinale() {
  const studio = STUDIOS[0]

  return (
    <section className="cz-finale" aria-label="Contact">
      <div className="cz-finale-bg" aria-hidden="true">
        <span className="cz-finale-wave cz-finale-wave-a" />
        <span className="cz-finale-wave cz-finale-wave-b" />
        <span className="cz-finale-deco-dots" />
      </div>

      <div className="cz-finale-inner">
        <div className="cz-finale-left">
          <div className="cz-finale-copy">
            <p className="cz-finale-eyebrow">
              <Headphones size={13} strokeWidth={2.4} aria-hidden="true" />
              GET IN TOUCH
            </p>
            <h2>
              Contact&nbsp;<span>Us</span>
            </h2>
            <p className="cz-whisper is-light">{FINAL_CTA.line}</p>
          </div>

          <div className="cz-finale-channels">
            <PhoneLink className="cz-finale-channel">
              <span className="cz-finale-channel-icon is-phone" aria-hidden="true">
                <Phone size={17} strokeWidth={2.2} />
              </span>
              <span className="cz-finale-channel-copy">
                <span>Phone</span>
                <strong>{SITE_CONTACT.phone}</strong>
              </span>
              <span className="cz-finale-channel-go" aria-hidden="true">
                <ArrowRight size={16} strokeWidth={2.2} />
              </span>
            </PhoneLink>

            <a className="cz-finale-channel" href={`mailto:${SITE_CONTACT.email}`}>
              <span className="cz-finale-channel-icon is-email" aria-hidden="true">
                <Mail size={17} strokeWidth={2.2} />
              </span>
              <span className="cz-finale-channel-copy">
                <span>Email</span>
                <strong>{SITE_CONTACT.email}</strong>
              </span>
              <span className="cz-finale-channel-go" aria-hidden="true">
                <ArrowRight size={16} strokeWidth={2.2} />
              </span>
            </a>

            <a
              className="cz-finale-channel"
              href={studio.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              <span className="cz-finale-channel-icon is-map" aria-hidden="true">
                <MapPin size={17} strokeWidth={2.2} />
              </span>
              <span className="cz-finale-channel-copy">
                <span>{studio.title}</span>
                <strong>
                  {studio.lines[0]}
                  {studio.lines[1] ? `, ${studio.lines[1]}` : ''}
                </strong>
              </span>
              <span className="cz-finale-channel-go" aria-hidden="true">
                <ArrowRight size={16} strokeWidth={2.2} />
              </span>
            </a>
          </div>

          <WhenVisible rootMargin="240px" minHeight={200}>
            <article className="cz-finale-map-feature">
              <div className="cz-finale-map-stage">
                <iframe
                  className="cz-finale-map-iframe"
                  title="San Diego HQ map"
                  src={studio.embed}
                  referrerPolicy="no-referrer-when-downgrade"
                  tabIndex={-1}
                />
              </div>
              <a
                className="cz-finale-map-open"
                href={studio.mapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open San Diego HQ in Maps
                <ArrowUpRight size={14} strokeWidth={2.4} aria-hidden="true" />
              </a>
            </article>
          </WhenVisible>
        </div>

        <ContactVisual />

        <div id="contact" className="cz-finale-form-card">
          <span className="cz-finale-form-spark" aria-hidden="true">
            <Sparkles size={16} strokeWidth={2.2} />
          </span>
          <div className="cz-finale-form-head">
            <p>
              <span className="cz-finale-form-dot" aria-hidden="true" />
              PROJECT INQUIRY
            </p>
            <h3>Send a short brief</h3>
            <p className="cz-finale-form-sub">Tell us what you need — we reply within one business day.</p>
          </div>
          <WhenVisible minHeight={360}>
            <Suspense fallback={null}>
              <ContactForm hideIntro submitLabel="Send message →" variant="contactPage" />
            </Suspense>
          </WhenVisible>
        </div>
      </div>
    </section>
  )
}
