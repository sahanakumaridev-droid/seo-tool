import { useEffect, useState } from 'react'
import { Bell, Search, ChevronDown, LogOut, Menu } from 'lucide-react'
import EnvironmentSwitcher from './EnvironmentSwitcher'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

function useBackendStatus() {
  const [status, setStatus] = useState('checking')
  useEffect(() => {
    const check = async () => {
      try {
        await axios.get('/api/content/llm-providers', { timeout: 8000 })
        setStatus('online')
        return
      } catch { /* try /health */ }
      try {
        await axios.get('/health', { timeout: 8000 })
        setStatus('online')
      } catch {
        setStatus('offline')
      }
    }
    check()
    const id = setInterval(check, 15000)
    return () => clearInterval(id)
  }, [])
  return status
}

function signedInUser() {
  try {
    const user = JSON.parse(localStorage.getItem('mp_user') || '{}')
    const email = (user.email || '').trim()
    const name = (user.name || '').trim() || email.split('@')[0] || 'Account'
    return { name, email, initial: (name[0] || 'A').toUpperCase() }
  } catch {
    return { name: 'Account', email: '', initial: 'A' }
  }
}

export default function Topbar({ onLogout, onMenuClick, environment = 'zeorbit' }) {
  const shopify = environment === 'shopify'
  const isAdmin = (() => {
    try { return JSON.parse(localStorage.getItem('mp_user') || '{}').role === 'admin' } catch { return false }
  })()
  const status = useBackendStatus()
  const navigate = useNavigate()
  const [showMenu, setShowMenu] = useState(false)
  const user = signedInUser()

  const S = {
    checking: { color: '#B45309', bg: 'rgba(180,83,9,0.08)', border: 'rgba(180,83,9,0.2)', label: 'Connecting' },
    online:   { color: '#17803D', bg: 'rgba(23,128,61,0.08)',  border: 'rgba(23,128,61,0.2)',  label: 'API Online' },
    offline:  { color: '#DC2626', bg: 'rgba(220,38,38,0.08)', border: 'rgba(220,38,38,0.2)', label: 'Offline' },
  }[status]

  return (
    <header style={{
      height: 54, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 24px', flexShrink: 0, position: 'sticky', top: 0, zIndex: 30,
      background: '#fff', borderBottom: '1px solid var(--border)',
    }}>
      {/* Mobile menu toggle */}
      <button className="mobile-only" onClick={onMenuClick} aria-label="Toggle navigation"
        style={{ padding: 7, borderRadius: 8, background: 'none', border: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text-2)', marginRight: 8 }}>
        <Menu size={16} />
      </button>

      {/* Search */}
      <div className="topbar-search" style={{ position: 'relative', width: 280 }}>
        <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-4)', pointerEvents: 'none' }} />
        <input
          type="text"
          placeholder={shopify ? 'Search store keywords, drafts…' : 'Search contacts, companies, keywords…'}
          style={{ width: '100%', paddingLeft: 34, paddingRight: 40, paddingTop: 8, paddingBottom: 8, fontSize: 13 }}
        />
        <kbd style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', fontSize: 10, padding: '2px 5px', borderRadius: 4, color: 'var(--text-4)', background: 'var(--bg-raised)', border: '1px solid var(--border)', pointerEvents: 'none' }}>⌘K</kbd>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {isAdmin ? <EnvironmentSwitcher variant="topbar" /> : null}
        {/* API status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '4px 10px', borderRadius: 6, color: S.color, background: S.bg, border: `1px solid ${S.border}` }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: S.color, flexShrink: 0, display: 'inline-block' }} />
          {S.label}
        </div>

        {/* Bell */}
        <button style={{ position: 'relative', padding: 7, borderRadius: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', display: 'flex', transition: 'all 0.15s' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'var(--bg-raised)'; e.currentTarget.style.color = 'var(--text-1)' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text-3)' }}>
          <Bell size={16} />
          <span style={{ position: 'absolute', top: 4, right: 4, minWidth: 14, height: 14, padding: '0 3px', borderRadius: 999, background: '#dc2626', color: '#fff', fontSize: 9, fontWeight: 700, display: 'grid', placeItems: 'center', lineHeight: 1 }}>3</span>
        </button>

        {/* User */}
        <div style={{ position: 'relative' }}>
          <button onClick={() => setShowMenu(m => !m)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 12, background: 'none', border: 'none', cursor: 'pointer', borderLeft: '1px solid var(--border)' }}>
            <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#6D6EF0,#5B5CE6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: 'white', flexShrink: 0 }}>{user.initial}</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)', lineHeight: 1 }}>{user.name}</div>
              <div style={{ fontSize: 10, color: 'var(--text-4)', marginTop: 2 }}>{user.email}</div>
            </div>
            <ChevronDown size={12} style={{ color: 'var(--text-4)' }} />
          </button>

          {showMenu && (
            <>
              <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setShowMenu(false)} />
              <div style={{ position: 'absolute', right: 0, top: 44, zIndex: 50, width: 164, borderRadius: 10, padding: 4, background: 'var(--bg-overlay)', border: '1px solid var(--border-bright)', boxShadow: 'var(--shadow-lg)' }}>
                <div style={{ padding: '8px 10px 6px', borderBottom: '1px solid var(--border)', marginBottom: 2 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>{user.name}</div>
                  <div style={{ fontSize: 10, color: 'var(--text-4)', marginTop: 1 }}>{user.email}</div>
                </div>
                <button onClick={() => { onLogout?.(); navigate('/login') }}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 7, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--red)', fontSize: 13, transition: 'background 0.15s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(248,113,113,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                  <LogOut size={13} /> Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
