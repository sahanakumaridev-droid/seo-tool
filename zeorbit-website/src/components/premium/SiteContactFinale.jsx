import { lazy, Suspense } from 'react'
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react'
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

export default function SiteContactFinale() {
  return (
    <section className="cz-finale" aria-label="Contact">
      <div className="cz-finale-glow" aria-hidden="true" />
      <div className="cz-finale-inner">
        <div className="cz-finale-left">
          <div className="cz-finale-copy">
            <p className="cz-finale-brand">ZeOrbit</p>
            <h2>{FINAL_CTA.headline}</h2>
            <p className="cz-whisper is-light">{FINAL_CTA.line}</p>

            <div className="cz-finale-channels">
              <PhoneLink className="cz-finale-channel">
                <span className="cz-finale-channel-icon" aria-hidden="true">
                  <Phone size={16} strokeWidth={2.2} />
                </span>
                <span className="cz-finale-channel-copy">
                  <span>Phone</span>
                  <strong>{SITE_CONTACT.phone}</strong>
                </span>
              </PhoneLink>
              <a className="cz-finale-channel" href={`mailto:${SITE_CONTACT.email}`}>
                <span className="cz-finale-channel-icon" aria-hidden="true">
                  <Mail size={16} strokeWidth={2.2} />
                </span>
                <span className="cz-finale-channel-copy">
                  <span>Email</span>
                  <strong>{SITE_CONTACT.email}</strong>
                </span>
              </a>
            </div>
          </div>

          <div className="cz-finale-studios" aria-label="Office locations">
            {STUDIOS.map((studio) => (
              <a
                key={studio.key}
                className="cz-finale-studio"
                href={studio.mapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                <span className="cz-finale-studio-pin" aria-hidden="true">
                  <MapPin size={15} strokeWidth={2.4} />
                </span>
                <span className="cz-finale-studio-copy">
                  <strong>{studio.title}</strong>
                  {studio.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
                <span className="cz-finale-studio-go" aria-hidden="true">
                  <ArrowUpRight size={16} strokeWidth={2.2} />
                </span>
              </a>
            ))}
          </div>

          <WhenVisible rootMargin="240px" minHeight={200}>
            <article className="cz-finale-map-feature">
              <div className="cz-finale-map-stage">
                <iframe
                  className="cz-finale-map-iframe"
                  title="San Diego HQ map"
                  src={STUDIOS[0].embed}
                  referrerPolicy="no-referrer-when-downgrade"
                  tabIndex={-1}
                />
              </div>
              <a
                className="cz-finale-map-open"
                href={STUDIOS[0].mapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open San Diego HQ in Maps
                <ArrowUpRight size={14} strokeWidth={2.4} aria-hidden="true" />
              </a>
            </article>
          </WhenVisible>
        </div>

        <div id="contact" className="cz-finale-form-card">
          <div className="cz-finale-form-head">
            <p>Project inquiry</p>
            <h3>Send a short brief</h3>
            <p className="cz-finale-form-sub">Tell us what you need — we reply within one business day.</p>
          </div>
          <WhenVisible minHeight={360}>
            <Suspense fallback={null}>
              <ContactForm hideIntro submitLabel="Send message" variant="contactPage" />
            </Suspense>
          </WhenVisible>
        </div>
      </div>
    </section>
  )
}
