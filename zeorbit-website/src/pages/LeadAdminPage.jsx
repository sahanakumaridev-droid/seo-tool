import { useEffect, useMemo, useState } from 'react'
import './lead-admin.css'

const STATUSES = ['New', 'Contacted', 'Interested', 'Proposal Sent', 'Converted', 'Not Interested']
const PLATFORMS = [
  'Yelp',
  'Google Business Profile',
  'Alignable',
  'Manta',
  'Bark',
  'Expertise.com',
  'Thumbtack',
  'Chamber of Commerce',
  'Better Business Bureau',
  'Reddit',
  'Medium',
  'Quora',
  'LinkedIn',
  'Substack',
  'Capterra',
  'Trustpilot',
  'G2',
  'Clutch',
  'DesignRush',
  'GoodFirms',
  'The Manifest',
  'UpCity',
  'Top Design Firms',
  'Behance',
  'Dribbble',
  'Website',
  'Referral',
  'Other',
]

const EMPTY = {
  platform_name: 'Google Business Profile',
  source_url: '',
  lead_name: '',
  company_name: '',
  email: '',
  phone: '',
  service_interest: 'Custom AI Systems',
  lead_source: '',
  inquiry_details: '',
  status: 'New',
  follow_up_date: '',
  internal_notes: '',
}

async function api(path, options = {}) {
  const res = await fetch(`/ops-api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (path === '/export.csv') return res
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.detail || `Request failed (${res.status})`)
  return data
}

export default function LeadAdminPage() {
  const [ready, setReady] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [q, setQ] = useState('')
  const [platform, setPlatform] = useState('')
  const [status, setStatus] = useState('')
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (platform) params.set('platform', platform)
    if (status) params.set('status', status)
    const data = await api(`/leads?${params.toString()}`)
    setItems(data.items || [])
  }

  useEffect(() => {
    document.title = 'Lead operations — ZeOrbit'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex,nofollow'
    document.head.appendChild(meta)
    api('/leads')
      .then((data) => {
        setAuthed(true)
        setItems(data.items || [])
      })
      .catch(() => setAuthed(false))
      .finally(() => setReady(true))
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (!authed) return undefined
    load().catch((err) => setError(err.message))
    return undefined
  }, [authed, q, platform, status])

  const followUps = useMemo(
    () => items.filter((item) => item.follow_up_date).sort((a, b) => a.follow_up_date.localeCompare(b.follow_up_date)),
    [items],
  )

  if (!ready) return <main className="zo-leads" data-no-translate>Loading…</main>

  if (!authed) {
    return (
      <main className="zo-leads zo-leads-login" data-no-translate>
        <h1>Lead operations</h1>
        <p>Authorized ZeOrbit staff only. This page is not part of the public website.</p>
        <form
          onSubmit={async (event) => {
            event.preventDefault()
            setError('')
            try {
              await api('/login', { method: 'POST', body: JSON.stringify({ password }) })
              setAuthed(true)
            } catch (err) {
              setError(err.message)
            }
          }}
        >
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p className="zo-leads-error">{error}</p> : null}
          <button type="submit">Sign in</button>
        </form>
      </main>
    )
  }

  return (
    <main className="zo-leads" data-no-translate>
      <header className="zo-leads-head">
        <div>
          <h1>Lead operations</h1>
          <p>Internal records only. Do not share this page.</p>
        </div>
        <div className="zo-leads-actions">
          <a href="/ops-api/export.csv">Export CSV</a>
          <button
            type="button"
            onClick={async () => {
              await api('/logout', { method: 'POST' })
              setAuthed(false)
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="zo-leads-filters">
        <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Search leads" />
        <select value={platform} onChange={(event) => setPlatform(event.target.value)}>
          <option value="">All platforms</option>
          {PLATFORMS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </section>

      <section className="zo-leads-grid">
        <form
          className="zo-leads-form"
          onSubmit={async (event) => {
            event.preventDefault()
            setSaving(true)
            setError('')
            try {
              await api('/leads', { method: 'POST', body: JSON.stringify(form) })
              setForm(EMPTY)
              await load()
            } catch (err) {
              setError(err.message)
            } finally {
              setSaving(false)
            }
          }}
        >
          <h2>Record a lead</h2>
          <label>
            Platform name
            <select
              value={form.platform_name}
              onChange={(event) => setForm((prev) => ({ ...prev, platform_name: event.target.value }))}
            >
              {PLATFORMS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Business profile or source URL
            <input
              value={form.source_url}
              onChange={(event) => setForm((prev) => ({ ...prev, source_url: event.target.value }))}
            />
          </label>
          <label>
            Lead / customer name
            <input
              required
              value={form.lead_name}
              onChange={(event) => setForm((prev) => ({ ...prev, lead_name: event.target.value }))}
            />
          </label>
          <label>
            Company name
            <input
              value={form.company_name}
              onChange={(event) => setForm((prev) => ({ ...prev, company_name: event.target.value }))}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
            />
          </label>
          <label>
            Phone
            <input
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
            />
          </label>
          <label>
            Service interested in
            <input
              value={form.service_interest}
              onChange={(event) => setForm((prev) => ({ ...prev, service_interest: event.target.value }))}
            />
          </label>
          <label>
            Lead source
            <input
              value={form.lead_source}
              onChange={(event) => setForm((prev) => ({ ...prev, lead_source: event.target.value }))}
            />
          </label>
          <label>
            Inquiry details
            <textarea
              value={form.inquiry_details}
              onChange={(event) => setForm((prev) => ({ ...prev, inquiry_details: event.target.value }))}
            />
          </label>
          <label>
            Lead status
            <select
              value={form.status}
              onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
            >
              {STATUSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Follow-up date
            <input
              type="date"
              value={form.follow_up_date}
              onChange={(event) => setForm((prev) => ({ ...prev, follow_up_date: event.target.value }))}
            />
          </label>
          <label>
            Internal notes
            <textarea
              value={form.internal_notes}
              onChange={(event) => setForm((prev) => ({ ...prev, internal_notes: event.target.value }))}
            />
          </label>
          {error ? <p className="zo-leads-error">{error}</p> : null}
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save lead'}
          </button>
        </form>

        <div>
          <h2>Submitted leads</h2>
          <ul className="zo-leads-list">
            {items.map((item) => (
              <li key={item.id}>
                <strong>{item.lead_name}</strong>
                <span>
                  {item.platform_name} · {item.status}
                </span>
                <p>{item.company_name || item.email || item.phone}</p>
                <label>
                  Status
                  <select
                    value={item.status}
                    onChange={async (event) => {
                      await api(`/leads/${item.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: event.target.value }),
                      })
                      await load()
                    }}
                  >
                    {STATUSES.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Internal notes
                  <textarea
                    defaultValue={item.internal_notes}
                    onBlur={async (event) => {
                      await api(`/leads/${item.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ internal_notes: event.target.value }),
                      })
                    }}
                  />
                </label>
              </li>
            ))}
          </ul>
          <h2>Follow-ups</h2>
          <ul>
            {followUps.map((item) => (
              <li key={`f-${item.id}`}>
                {item.follow_up_date}: {item.lead_name} ({item.status})
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  )
}
