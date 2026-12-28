import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import { INSIGHT_CATEGORIES, INDUSTRY_INSIGHTS, insightBySlug } from '../data/industryInsights'
import { SITE_CONTACT } from '../data/revampContent'
import NotFoundPage from './NotFoundPage'
import './industry-insights.css'

function formatDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

export function IndustryInsightArticlePage() {
  const { slug } = useParams()
  const article = insightBySlug(slug)
  if (!article) return <NotFoundPage />
  const category = INSIGHT_CATEGORIES.find((item) => item.id === article.category)

  return (
    <div className="zo-insights-page">
      <RevampHeader />
      <main className="zo-insights-wrap">
        <p className="zo-insights-kicker">
          <Link to="/insights">Industry Insights</Link>
          {category ? ` · ${category.label}` : ''}
        </p>
        <h1>{article.title}</h1>
        <p className="zo-insights-meta">{formatDate(article.date)}</p>
        {article.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p>
          Questions about visibility or a custom AI system? Email{' '}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>.
        </p>
        <Link to="/insights">Back to Industry Insights</Link>
      </main>
      <SiteFooter />
    </div>
  )
}

export default function IndustryInsightsPage() {
  const [category, setCategory] = useState('all')
  const items = useMemo(
    () =>
      INDUSTRY_INSIGHTS.filter((item) => category === 'all' || item.category === category).sort(
        (a, b) => String(b.date).localeCompare(String(a.date)),
      ),
    [category],
  )

  return (
    <div className="zo-insights-page">
      <RevampHeader />
      <main className="zo-insights-wrap">
        <p className="zo-insights-kicker">Digital presence</p>
        <h1>Industry Insights</h1>
        <p className="zo-insights-lead">
          Original guidance on websites, apps, SEO, custom AI systems, and the platforms that help a
          U.S. technology firm earn visibility without spam. Each article lives here first.
        </p>
        <div className="zo-insights-filters" role="tablist" aria-label="Insight categories">
          {INSIGHT_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={category === item.id}
              className={category === item.id ? 'is-active' : undefined}
              onClick={() => setCategory(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="zo-insights-grid">
          {items.map((item) => (
            <article key={item.slug} className="zo-insights-card">
              <p>{INSIGHT_CATEGORIES.find((cat) => cat.id === item.category)?.label}</p>
              <h2>
                <Link to={`/insights/${item.slug}`}>{item.title}</Link>
              </h2>
              <span>{item.excerpt}</span>
              <Link to={`/insights/${item.slug}`}>Read insight</Link>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
