import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { getSrinithiTracking } from '../api'

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function parseDay(value) {
  const [year, month, day] = String(value || '').split('-').map(Number)
  if (!year || !month || !day) return new Date()
  return new Date(year, month - 1, day)
}

function formatWhen(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDay(value) {
  if (!value) return '—'
  return parseDay(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function TrackingPage() {
  const [params, setParams] = useSearchParams()
  const member = params.get('member') === 'admin' ? 'admin' : 'srinithi'
  const [cursor, setCursor] = useState(() => new Date())
  const [selected, setSelected] = useState(() => dayKey(new Date()))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activity, setActivity] = useState('all')
  const [status, setStatus] = useState('all')
  const [query, setQuery] = useState('')
  const [daysWithWork, setDaysWithWork] = useState(false)

  const load = async (date, month) => {
    setLoading(true)
    setError('')
    try {
      const res = await getSrinithiTracking(date, month, member)
      setData(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Could not load tracking.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(selected, monthKey(cursor))
    const id = setInterval(() => load(selected, monthKey(cursor)), 15000)
    return () => clearInterval(id)
  }, [selected, cursor, member])

  const marks = useMemo(() => {
    const map = {}
    for (const day of data?.days || []) map[day.date] = day
    return map
  }, [data])

  const cells = useMemo(() => {
    const year = cursor.getFullYear()
    const month = cursor.getMonth()
    const first = new Date(year, month, 1)
    const startPad = first.getDay()
    const count = new Date(year, month + 1, 0).getDate()
    const items = []
    for (let i = 0; i < startPad; i += 1) items.push(null)
    for (let day = 1; day <= count; day += 1) items.push(new Date(year, month, day))
    return items
  }, [cursor])

  const changeMonth = (next) => {
    setCursor(next)
    const key = monthKey(next)
    if (!selected.startsWith(key)) {
      const today = dayKey(new Date())
      setSelected(today.startsWith(key) ? today : `${key}-01`)
    }
  }

  const profile = data?.profile || {}
  const title = cursor.toLocaleString('en-US', { month: 'long', year: 'numeric' })
  const selectedLabel = parseDay(selected).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
  const posts = data?.posts || []
  const daily = data?.days || []
  const needle = query.trim().toLowerCase()
  const visiblePosts = posts.filter((post) => {
    if (activity === 'generated' && !post.generated_on_day) return false
    if (activity === 'published' && !post.published_on_day) return false
    if (status === 'live' && post.status !== 'live') return false
    if (status === 'draft' && post.status === 'live') return false
    if (!needle) return true
    const hay = [post.title, post.keyword, post.city, post.state, post.url, post.slug].join(' ').toLowerCase()
    return hay.includes(needle)
  })
  const visibleDays = daysWithWork ? daily.filter((day) => day.generated || day.published) : daily

  return (
    <div className="space-y-5 fade-in">
      <div>
        <p className="crm-crumb">Admin &gt; Tracking</p>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-1)' }}>Tracking</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--text-3)' }}>
          Daily blog work. Pick Admin or Srinithi, then a date. Generated includes drafts. Published is live. Drafts are waiting for Publish. US Pacific.
        </p>
        <div className="flex gap-2 mt-3">
          {[
            ['admin', 'Admin'],
            ['srinithi', 'Srinithi'],
          ].map(([id, label]) => (
            <button key={id} type="button" onClick={() => setParams({ member: id })}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{
                background: member === id ? 'var(--brand)' : '#fff',
                color: member === id ? '#fff' : '#0f172a',
                border: `1px solid ${member === id ? 'var(--brand)' : '#94a3b8'}`,
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl p-3" style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#7F1D1D' }}>
          {error}
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-start gap-3">
          <div style={{
            width: 44, height: 44, borderRadius: '50%', background: '#1c305c', color: '#fff',
            display: 'grid', placeItems: 'center', fontWeight: 700, flexShrink: 0,
          }}>
            {(profile.name || 'S')[0]}
          </div>
          <div style={{ minWidth: 0 }}>
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-1)' }}>{profile.name || (member === 'admin' ? 'Admin' : 'Srinithi')}</h2>
            <p className="text-sm" style={{ color: 'var(--text-3)' }}>
              Login {profile.login || 'srinithi'} · {profile.role || 'member'} · {profile.active ? 'Account active' : 'Account inactive'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          {[
            ['Member since', formatDay(profile.member_since)],
            ['Last check-in', data?.last_seen ? formatWhen(data.last_seen) : 'None'],
            ['Login now', data?.signed_in ? 'Signed in' : 'Not signed in'],
            ['This month', `${data?.month_generated ?? 0} generated · ${data?.month_published ?? 0} published`],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs font-semibold" style={{ color: 'var(--text-3)' }}>{label}</p>
              <p className="text-sm font-semibold mt-1" style={{ color: 'var(--text-1)' }}>{loading && !data ? '—' : value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        {[
          { label: 'Generated on this date', value: data?.generated },
          { label: 'Published on this date', value: data?.published },
          { label: 'Drafts on this date', value: data?.drafts },
          { label: 'Posts on this date', value: posts.length },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-semibold" style={{ color: 'var(--text-3)' }}>{card.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'var(--text-1)' }}>
              {loading && data == null ? '—' : (card.value ?? 0)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <button type="button" aria-label="Previous month" onClick={() => changeMonth(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="p-1.5 rounded-lg" style={{ border: '1px solid #94a3b8', background: '#fff' }}>
              <ChevronLeft size={16} />
            </button>
            <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-1)' }}>
              <CalendarDays size={15} /> {title}
            </div>
            <button type="button" aria-label="Next month" onClick={() => changeMonth(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="p-1.5 rounded-lg" style={{ border: '1px solid #94a3b8', background: '#fff' }}>
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold mb-1" style={{ color: 'var(--text-3)' }}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => <div key={name}>{name}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <div key={`empty-${index}`} />
              const key = dayKey(day)
              const mark = marks[key]
              const worked = mark && (mark.generated || mark.published)
              const on = key === selected
              return (
                <button key={key} type="button" onClick={() => setSelected(key)}
                  className="rounded-lg py-1.5 text-xs font-semibold"
                  style={{
                    background: on ? 'var(--brand)' : worked ? 'var(--brand-soft, #eef2ff)' : '#fff',
                    color: on ? '#fff' : '#0f172a',
                    border: `1px solid ${on || worked ? 'var(--brand)' : '#e2e8f0'}`,
                    minHeight: 42,
                  }}>
                  <div>{day.getDate()}</div>
                  {worked ? (
                    <div style={{ fontSize: 9, opacity: 0.85 }}>{mark.generated}/{mark.published}</div>
                  ) : null}
                </button>
              )
            })}
          </div>
          <p className="text-[11px] mt-3" style={{ color: 'var(--text-3)' }}>
            Numbers on a day are generated / published. Click a date to check that day.
          </p>
        </div>

        <div className="card">
          <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>{selectedLabel}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>
              {loading ? 'Loading…' : `${visiblePosts.length} of ${posts.length} post${posts.length === 1 ? '' : 's'} for ${member === 'admin' ? 'Admin' : 'Srinithi'} on this date`}
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <select value={activity} onChange={(e) => setActivity(e.target.value)}
                className="text-xs font-semibold rounded-lg px-2 py-1.5"
                style={{ border: '1px solid #94a3b8', background: '#fff', color: '#0f172a' }}>
                <option value="all">All activity</option>
                <option value="generated">Generated this day</option>
                <option value="published">Published this day</option>
              </select>
              <select value={status} onChange={(e) => setStatus(e.target.value)}
                className="text-xs font-semibold rounded-lg px-2 py-1.5"
                style={{ border: '1px solid #94a3b8', background: '#fff', color: '#0f172a' }}>
                <option value="all">All statuses</option>
                <option value="live">Published</option>
                <option value="draft">Draft</option>
              </select>
              <input value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter keyword, city, or URL"
                className="text-xs rounded-lg px-2 py-1.5"
                style={{ border: '1px solid #94a3b8', minWidth: 200, color: '#0f172a' }} />
            </div>
          </div>
          <div className="p-4">
            {!loading && posts.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>{member === 'admin' ? 'Admin' : 'Srinithi'} has no generated or published posts on this date.</p>
            ) : !loading && visiblePosts.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--text-3)' }}>No posts match this filter.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Post</th>
                      <th>On this date</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePosts.map((post) => (
                      <tr key={`${post.slug}-${post.generated_at || ''}`}>
                        <td>
                          <div className="text-sm font-medium" style={{ color: 'var(--text-1)' }}>{post.title || post.slug}</div>
                          <div className="text-xs muted-cell mt-0.5">{[post.keyword, post.city, post.state].filter(Boolean).join(' · ')}</div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>{post.url}</div>
                        </td>
                        <td className="text-xs" style={{ color: 'var(--text-2)' }}>
                          {post.generated_on_day ? `Generated ${formatWhen(post.generated_at)}` : ''}
                          {post.generated_on_day && post.published_on_day ? <br /> : null}
                          {post.published_on_day ? `Published ${formatWhen(post.published_at)}` : ''}
                        </td>
                        <td className="text-xs font-semibold" style={{ color: post.status === 'live' ? '#065F46' : '#92400E' }}>
                          {post.status === 'live' ? 'Published' : 'Draft'}
                        </td>
                        <td>
                          {post.url ? (
                            <a href={post.url} target="_blank" rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold"
                              style={{ color: 'var(--brand)' }}>
                              Open <ExternalLink size={11} />
                            </a>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>Daily check for {title}</h2>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>Every day in this month. Click a row to open that date.</p>
            <label className="text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--text-2)' }}>
              <input type="checkbox" checked={daysWithWork} onChange={(e) => setDaysWithWork(e.target.checked)} />
              Days with work only
            </label>
          </div>
        </div>
        <div className="p-4" style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Generated</th>
                <th>Published</th>
              </tr>
            </thead>
            <tbody>
              {visibleDays.map((day) => (
                <tr key={day.date} onClick={() => setSelected(day.date)} style={{ cursor: 'pointer', background: day.date === selected ? '#f8fafc' : undefined }}>
                  <td className="text-sm font-medium" style={{ color: 'var(--text-1)' }}>{formatDay(day.date)}</td>
                  <td className="text-sm">{day.generated}</td>
                  <td className="text-sm">{day.published}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
