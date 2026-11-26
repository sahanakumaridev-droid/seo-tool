import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { applyShopifyEnvironment } from '../utils/appEnvironment'
import { isAppAdmin } from '../utils/role'

/** Admin Shopify workspace — isolated shell from ZeOrbit SEO tools. */
export default function ShopifyShell({ children, onLogout }) {
  const [navOpen, setNavOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    if (isAppAdmin()) applyShopifyEnvironment()
  }, [])

  useEffect(() => {
    setNavOpen(false)
  }, [location.pathname])

  if (!isAppAdmin()) {
    return <Navigate to="/content" replace />
  }

  return (
    <div
      className="crm-shell shopify-shell"
      style={{
        display: 'flex',
        minHeight: '100vh',
        background: '#f8faf9',
        color: '#1d1d1f',
      }}
    >
      <Sidebar open={navOpen} environment="shopify" />
      {navOpen ? <div className="sidebar-backdrop" onClick={() => setNavOpen(false)} role="presentation" /> : null}
      <div className="main-content" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Topbar onLogout={onLogout} onMenuClick={() => setNavOpen((v) => !v)} environment="shopify" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto' }}>
          <div className="dashboard-content-pad" style={{ flex: 1 }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}