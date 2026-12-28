import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import SeoHead from '../components/SeoHead'
import ContactForm from '../components/revamp/ContactForm'
import { SITE_CONTACT } from '../data/revampContent'
import { INDUSTRY_BY_SLUG, LEGACY_INDUSTRY_SLUGS } from '../data/industryCatalog'
import { INDUSTRY_OFFERS } from '../data/industryOffers'
import './industry-page.css'

function Missing() {
  return (
    <div className="cz-page">
      <RevampHeader />
      <main className="rv-shell zo-ind-missing">
        <h1>That industry page is not on the site.</h1>
        <Link to="/industries">Back to industries</Link>
      </main>
      <SiteFooter />
    </div>
  )
}

function OfferCard({ item }) {
  const offer = INDUSTRY_OFFERS[item.slug] || {}
  return (
    <Link to={`/industries/${item.slug}`} className="zo-ind-card">
      <img src={`/showcase/industries/ref/${item.slug}.jpg`} alt="" onError={(event) => { event.currentTarget.src = item.image }} />
      <span>
        <strong>{item.label}</strong>
        {offer.website ? <em>Website: {offer.website}</em> : <em>{item.summary}</em>}
        {offer.app ? <em>App: {offer.app}</em> : null}
        {offer.marketing ? <em>Marketing: {offer.marketing}</em> : null}
      </span>
    </Link>
  )
}

export default function IndustryDetailPage() {
  const { slug = '' } = useParams()
  if (Object.prototype.hasOwnProperty.call(LEGACY_INDUSTRY_SLUGS, slug)) {
    const legacy = LEGACY_INDUSTRY_SLUGS[slug]
    return <Navigate to={legacy ? `/industries/${legacy}` : '/industries'} replace />
  }

  const page = INDUSTRY_BY_SLUG[slug]
  if (!page) return <Missing />
  const offer = INDUSTRY_OFFERS[page.slug] || {}
  const description = offer.website
    ? `ZeOrbit builds ${page.label.toLowerCase()} websites, mobile apps, and search campaigns. ${offer.website}`
    : page.summary

  return (
    <div className="cz-page">
      <SeoHead
        title={`${page.label} websites, apps, and marketing — ZeOrbit`}
        description={description}
        path={`/industries/${page.slug}`}
        image={page.image}
        faqs={page.faqs || null}
      />
      <RevampHeader />
      <main>
        <section className="zo-ind-hero">
          <img
            src={`/showcase/industries/ref/${page.slug}.jpg`}
            alt=""
            onError={(event) => {
              const img = event.currentTarget
              if (img.dataset.fallback === '1') {
                img.style.display = 'none'
                return
              }
              img.dataset.fallback = '1'
              img.src = page.image
            }}
          />
          <div className="rv-shell zo-ind-hero-copy">
            <p className="cz-industries-kicker">
              {page.kind === 'group' ? 'Industries we serve' : page.parentLabel}
            </p>
            <h1 style={{ color: '#ffffff', WebkitTextFillColor: '#ffffff' }}>{page.label}</h1>
            <p>{page.body}</p>
            <div className="zo-ind-actions">
              <Link className="cz-btn-solid" to="/contact">
                Get a free quote
                <ArrowRight size={16} />
              </Link>
              <a href={`tel:${SITE_CONTACT.phoneTel}`}>Call {SITE_CONTACT.phone}</a>
            </div>
          </div>
        </section>

        <section className="rv-shell zo-ind-body">
          {page.kind === 'group' ? (
            <>
              <h2>Industries in {page.label}</h2>
              <p className="zo-ind-note">Each card opens its own page for websites, apps, SEO, and ads.</p>
              <div className="zo-ind-grid">
                {page.children.map((item) => <OfferCard key={item.slug} item={item} />)}
              </div>
            </>
          ) : (
            <>
              <p className="zo-ind-note">
                <Link to={`/industries/${page.parentSlug}`}>{page.parentLabel}</Link>
                {' · '}
                <Link to="/industries">All industries</Link>
              </p>
              <h2>What gets in the way for {page.label}</h2>
              <p className="zo-ind-lead">{page.body}</p>

              <div className="zo-ind-blocks">
                <article>
                  <h2>Website design and development</h2>
                  <p>{offer.website}</p>
                </article>
                {offer.app ? (
                  <article>
                    <h2>Mobile app development</h2>
                    <p>{offer.app}</p>
                  </article>
                ) : null}
                <article>
                  <h2>SEO, Google Ads, and marketing</h2>
                  <p>{offer.marketing}</p>
                </article>
              </div>

              <h2>Why ZeOrbit for {page.label}</h2>
              <ul className="zo-ind-why">
                <li>The page is written for this business, not a generic company template.</li>
                <li>Website, iOS, and Android stay on the same offer and the same phone number.</li>
                <li>Search and ads only go where that channel is actually allowed for this industry.</li>
                <li>You get a quote before anything is published.</li>
              </ul>

              {page.faqs?.length ? (
                <div className="zo-ind-faqs">
                  <h2>Questions about {page.label}</h2>
                  {page.faqs.map((faq) => (
                    <details key={faq.q}>
                      <summary>{faq.q}</summary>
                      <p>{faq.a}</p>
                    </details>
                  ))}
                </div>
              ) : null}

              <div className="zo-ind-final">
                <h2>Get a free quote</h2>
                <p>Call <a href={`tel:${SITE_CONTACT.phoneTel}`}>{SITE_CONTACT.phone}</a> or send a short brief.</p>
              </div>
              <div id="contact" className="zo-ind-form">
                <ContactForm hideIntro submitLabel="Get a free quote" />
              </div>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
