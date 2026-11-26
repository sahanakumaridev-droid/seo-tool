import { useEffect, useState } from 'react'
import { CheckCircle2, Loader2, MapPin, Save, Send, Sparkles } from 'lucide-react'
import { getGbpConfig, saveGbpConfig, suggestGbpPost, publishGbpPost, testGbpConnection, getGbpStatus } from '../api'

export default function GbpStudioPage() {
  const [config, setConfig] = useState({ gbp_account_id: '', gbp_location_id: '', gbp_refresh_token: '' })
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState('setup')
  const [saving, setSaving] = useState(false)
  const [business, setBusiness] = useState('')
  const [city, setCity] = useState('')
  const [topic, setTopic] = useState('')
  const [message, setMessage] = useState('')
  const [ctaUrl, setCtaUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = () => {
    Promise.all([getGbpConfig(), getGbpStatus()])
      .then(([cfg, status]) => {
        const data = cfg.data || {}
        setConfig({
          gbp_account_id: data.gbp_account_id || '',
          gbp_location_id: data.gbp_location_id || '',
          gbp_refresh_token: '',
        })
        setReady(!!data.gbp_ready || !!data.live)
        setMode(status.data?.mode || 'setup')
      })
      .catch(() => {})
  }

  useEffect(() => { load() }, [])

  const set = (key) => (e) => setConfig((c) => ({ ...c, [key]: e.target.value }))

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const res = await saveGbpConfig({
        gbp_account_id: config.gbp_account_id,
        gbp_location_id: config.gbp_location_id,
        gbp_refresh_token: config.gbp_refresh_token || undefined,
      })
      setReady(!!res.data?.gbp_ready)
      setConfig((c) => ({ ...c, gbp_refresh_token: '' }))
      setNotice('GBP settings saved.')
      load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save GBP settings.')
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    setError('')
    try {
      const res = await testGbpConnection()
      if (res.data?.ok) {
        setNotice(res.data.detail)
        setReady(true)
      } else {
        setError(res.data?.detail || 'Connection check failed.')
      }
    } catch {
      setError('Connection test failed.')
    }
  }

  const suggest = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await suggestGbpPost({
        business_name: business,
        city,
        service: topic,
        tone: 'friendly',
      })
      setMessage(res.data?.message || '')
      setNotice('Draft ready — edit if needed, then publish.')
    } catch {
      setError('Could not generate a draft.')
    } finally {
      setBusy(false)
    }
  }

  const publish = async () => {
    if (!message.trim()) return
    setPublishing(true)
    setError('')
    try {
      const res = await publishGbpPost({
        message: message.trim(),
        cta_type: 'LEARN_MORE',
        cta_url: ctaUrl.trim() || undefined,
      })
      if (!res.data?.success) throw new Error(res.data?.error || 'Publish failed.')
      setNotice(res.data.demo ? 'Demo mode: post simulated (connect GBP for live).' : 'Posted to Google Business Profile.')
    } catch (err) {
      setError(err.message || err.response?.data?.detail || 'Publish failed.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="shopify-studio">
      <header className="write-title shopify-studio-head">
        <span className="write-mark" aria-hidden="true"><MapPin size={18} /></span>
        <div>
          <h1>Google Business Profile studio</h1>
          <p>Connect once, check the token, write updates here, and publish to Maps — no opening Google separately.</p>
        </div>
      </header>

      <section className="write-card shopify-studio-block">
        <h2>1 — GBP connection</h2>
        <p className="shopify-studio-hint">
          Google Cloud OAuth client (same as Ads setup) + refresh token with <code>business.manage</code>.
          Account ID and location ID from the Business Profile API or your onboarding doc.
        </p>
        <div className="shopify-studio-fields">
          <label>Account ID<input value={config.gbp_account_id} onChange={set('gbp_account_id')} autoComplete="off" /></label>
          <label>Location ID<input value={config.gbp_location_id} onChange={set('gbp_location_id')} autoComplete="off" /></label>
          <label>
            Refresh token
            <input
              type="password"
              value={config.gbp_refresh_token}
              onChange={set('gbp_refresh_token')}
              placeholder="Paste new token to save"
              autoComplete="off"
            />
          </label>
        </div>
        <div className="shopify-studio-actions">
          <button type="button" className="btn btn-primary" disabled={saving} onClick={save}><Save size={16} /> Save</button>
          <button type="button" className="btn" onClick={test}>Check connection</button>
          {ready ? <span className="shopify-studio-ok"><CheckCircle2 size={14} /> Ready ({mode})</span> : <span className="shopify-studio-warn">Not connected</span>}
        </div>
      </section>

      <section className="write-card shopify-studio-block">
        <h2>2 — Generate update</h2>
        <div className="shopify-studio-fields">
          <label>Business name<input value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="Fragranzy" /></label>
          <label>City<input value={city} onChange={(e) => setCity(e.target.value)} placeholder="San Diego" /></label>
          <label>Topic / service<input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="New blog post, sale, seasonal tip…" /></label>
        </div>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={suggest}>
          {busy ? <><Loader2 size={16} className="spin" /> Drafting…</> : <><Sparkles size={16} /> Generate GBP post</>}
        </button>
      </section>

      <section className="write-card shopify-studio-block">
        <h2>3 — Edit &amp; publish</h2>
        <label className="shopify-studio-keyword">
          Post text (max ~1500 chars)
          <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8 }} />
        </label>
        <label className="shopify-studio-keyword">
          Link button URL (optional)
          <input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="https://… new Shopify blog URL" />
        </label>
        <button type="button" className="btn btn-primary" disabled={publishing || !message.trim()} onClick={publish}>
          {publishing ? <><Loader2 size={16} className="spin" /> Publishing…</> : <><Send size={16} /> Publish to Google</>}
        </button>
      </section>

      {error ? <div className="alert alert-error">⚠ {error}</div> : null}
      {notice ? <div className="alert alert-success">{notice}</div> : null}
    </div>
  )
}