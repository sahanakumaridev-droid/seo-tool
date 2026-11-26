import { useEffect, useState } from 'react'
import { Building2, CheckCircle2, Save } from 'lucide-react'
import { listWorkspaces, updateWorkspace } from '../api'

export default function WorkspacesPage() {
  const [rows, setRows] = useState([])
  const [active, setActive] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  const load = () => {
    listWorkspaces()
      .then((res) => {
        const list = res.data?.workspaces || []
        setRows(list)
        const id = localStorage.getItem('seo_workspace_id')
        const pick = list.find((r) => String(r.id) === String(id)) || list[0]
        if (pick) selectLocal(pick)
      })
      .catch(() => setRows([]))
  }

  useEffect(() => { load() }, [])

  const selectLocal = (row) => {
    setActive(row)
    setForm({
      name: row.name || '',
      website: row.website || '',
      business_type: row.business_type || '',
      base_location: row.base_location || '',
      zeorbit_url: row.zeorbit_url || '',
      wp_url: row.wp_url || '',
      wp_username: row.wp_username || '',
      wp_app_password: '',
    })
    setNotice('')
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async () => {
    if (!active) return
    setSaving(true)
    setNotice('')
    try {
      const res = await updateWorkspace(active.id, form)
      setNotice('Saved.')
      selectLocal({ ...active, ...res.data })
      load()
    } catch (err) {
      setNotice(err.response?.data?.detail || 'Could not save workspace.')
    } finally {
      setSaving(false)
    }
  }

  const showWp = active && (active.wordpress_ready || form.wp_url || form.wp_username)
  const showZeorbit = active && (active.zeorbit_ready || form.zeorbit_url)

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: '8px 0 40px' }}>
      <div className="write-title" style={{ marginBottom: 20 }}>
        <span className="write-mark"><Building2 size={18} /></span>
        <div>
          <h1>Client workspaces</h1>
          <p>Business profile for content and publishing. Pick a workspace in the sidebar before you generate or publish.</p>
        </div>
      </div>

      <div className="workspaces-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map((row) => (
            <button
              key={row.id}
              type="button"
              onClick={() => selectLocal(row)}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 12,
                border: active?.id === row.id ? '2px solid #1d7a3a' : '1px solid #e5e7eb',
                background: active?.id === row.id ? '#f3faf4' : '#fff',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700 }}>{row.name}</div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>{row.website || row.slug}</div>
            </button>
          ))}
        </div>

        {active ? (
          <div className="write-card" style={{ display: 'grid', gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{active.name}</h2>
            <label>Name<input value={form.name} onChange={set('name')} /></label>
            <label>Website<input value={form.website} onChange={set('website')} placeholder="https://…" /></label>
            <label>Business type<input value={form.business_type} onChange={set('business_type')} /></label>
            <label>Base location<input value={form.base_location} onChange={set('base_location')} /></label>

            {active.shopify_publish_ready || active.shopify_connected ? (
              <p style={{ margin: 0, fontSize: 13, color: '#1d7a3a', display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={14} /> Blog publishing ready
              </p>
            ) : null}

            {showWp ? (
              <>
                <h3 style={{ margin: '8px 0 0', fontSize: 15 }}>WordPress</h3>
                <label>Site URL<input value={form.wp_url} onChange={set('wp_url')} /></label>
                <label>Username<input value={form.wp_username} onChange={set('wp_username')} autoComplete="off" /></label>
                <label>Application password<input type="password" value={form.wp_app_password} onChange={set('wp_app_password')} placeholder={active.wp_password_set ? 'Saved — type to replace' : ''} autoComplete="off" /></label>
              </>
            ) : null}

            {showZeorbit ? (
              <>
                <h3 style={{ margin: '8px 0 0', fontSize: 15 }}>ZeOrbit site</h3>
                <label>Marketing URL<input value={form.zeorbit_url} onChange={set('zeorbit_url')} /></label>
              </>
            ) : null}

            {notice ? <p style={{ margin: 0, fontSize: 14, color: notice === 'Saved.' ? '#1d7a3a' : '#b42318' }}>{notice}</p> : null}

            <button type="button" className="btn btn-primary" disabled={saving} onClick={save}>
              <Save size={16} /> {saving ? 'Saving…' : 'Save workspace'}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}