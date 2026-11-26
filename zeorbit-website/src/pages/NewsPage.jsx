import { useEffect, useState } from 'react'
import RevampHeader from '../components/revamp/RevampHeader'
import SiteFooter from '../components/SiteFooter'
import { listNews } from '../api'
import './NewsPage.css'

function formatDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

function Picture({ src, label }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <div className="zo-news-placeholder">{label || 'News'}</div>
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
}

function Meta({ item }) {
  const bits = [item.author, formatDate(item.published_at)].filter(Boolean)
  return bits.length ? <p className="zo-news-meta">{bits.join(' · ')}</p> : null
}

function Card({ item, featured = false }) {
  return (
    <a
      className={featured ? 'zo-news-feature' : 'zo-news-card'}
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className={featured ? 'zo-news-media' : 'zo-news-card-media'}>
        <Picture src={item.image_url} label={item.source_name} />
      </div>
      <div className="zo-news-copy">
        <p className="zo-news-source">{item.source_name || 'Source'}</p>
        {featured ? <h2>{item.title}</h2> : <h3>{item.title}</h3>}
        {item.summary ? <p className="zo-news-summary">{item.summary}</p> : null}
        <Meta item={item} />
      </div>
    </a>
  )
}

export default function NewsPage() {
  const [featured, setFeatured] = useState(null)
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancel = false
    listNews(1, 12)
      .then(({ data }) => {
        if (cancel) return
        setFeatured(data.featured || null)
        setItems(data.items || [])
        setHasMore(Boolean(data.has_more))
        setPage(1)
      })
      .catch(() => {
        if (!cancel) setError('News is updating. Please try again in a minute.')
      })
      .finally(() => {
        if (!cancel) setLoading(false)
      })
    return () => { cancel = true }
  }, [])

  async function loadMore() {
    const next = page + 1
    setLoading(true)
    try {
      const { data } = await listNews(next, 12)
      const incoming = data.featured ? [data.featured, ...(data.items || [])] : (data.items || [])
      setItems((current) => [...current, ...incoming])
      setHasMore(Boolean(data.has_more))
      setPage(next)
    } catch {
      setError('Could not load more stories.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <RevampHeader />
      <main className="zo-news">
        <div className="zo-news-wrap">
          <p className="zo-news-kicker">Technology news</p>
          <h1>News</h1>
          <p className="zo-news-lead">
            Software, web design, and product stories from the publications we follow. Each card is a short summary and opens the original article.
          </p>
          {error ? <p className="zo-news-empty">{error}</p> : null}
          {!featured && !items.length && !loading ? (
            <p className="zo-news-empty">The first stories are on the way.</p>
          ) : null}
          {featured ? <Card item={featured} featured /> : null}
          {items.length ? (
            <>
              <h2 className="zo-news-section">Latest</h2>
              <div className="zo-news-grid">
                {items.map((item) => <Card key={item.id || item.url} item={item} />)}
              </div>
            </>
          ) : null}
          {hasMore ? (
            <button type="button" className="zo-news-more" onClick={loadMore} disabled={loading}>
              {loading ? 'Loading…' : 'Load more'}
            </button>
          ) : null}
          <p className="zo-news-note">
            Summaries only. The full article stays on the original publisher’s site.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
