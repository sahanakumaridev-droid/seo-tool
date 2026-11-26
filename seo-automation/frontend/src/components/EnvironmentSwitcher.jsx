import { useNavigate, useLocation } from 'react-router-dom'
import { Newspaper, ShoppingBag } from 'lucide-react'
import {
  ENV_SHOPIFY,
  ENV_ZEORBIT,
  getPreferredEnvironment,
  setPreferredEnvironment,
} from '../utils/appEnvironment'
import { isAppAdmin } from '../utils/role'

function activeEnv(pathname) {
  return pathname === '/shopify' || pathname.startsWith('/shopify/') ? ENV_SHOPIFY : ENV_ZEORBIT
}

/**
 * @param {'topbar' | 'sidebar' | 'login'} variant
 * @param {'zeorbit' | 'shopify' | null} value — login only (controlled)
 * @param {function} onChange — login only
 */
export default function EnvironmentSwitcher({ variant = 'topbar', value = null, onChange = null }) {
  const navigate = useNavigate()
  const location = useLocation()
  const admin = isAppAdmin()
  const current = value ?? activeEnv(location.pathname)
  const preferred = getPreferredEnvironment()

  if (variant !== 'login' && !admin) return null

  function pick(env) {
    if (env === ENV_SHOPIFY && !admin && variant !== 'login') return
    setPreferredEnvironment(env)
    onChange?.(env)
    if (variant === 'login') return
    if (env === ENV_SHOPIFY) {
      navigate('/shopify')
      return
    }
    if (activeEnv(location.pathname) === ENV_SHOPIFY) {
      navigate(preferred === ENV_ZEORBIT ? '/content' : '/write')
    }
  }

  const options = [
    { id: ENV_ZEORBIT, label: 'ZeOrbit', short: 'ZeOrbit', icon: Newspaper },
    { id: ENV_SHOPIFY, label: 'Fragranzy', short: 'Fragranzy', icon: ShoppingBag },
  ]

  if (variant === 'login') {
    return (
      <div className="env-switch-login">
        <p className="env-switch-login-label">Start in</p>
        <div className="env-switch-login-row" role="radiogroup" aria-label="Environment">
          {options.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={current === id}
              className={current === id ? 'is-active' : ''}
              onClick={() => pick(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <p className="env-switch-login-hint">Fragranzy is admin-only. Other accounts always land in ZeOrbit.</p>
      </div>
    )
  }

  if (variant === 'sidebar') {
    return (
      <div className="env-switch-sidebar">
        <div className="env-switch-sidebar-label">Environment</div>
        <div className="env-switch-seg env-switch-seg--dark">
          {options.map(({ id, short, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={current === id ? 'is-active' : ''}
              onClick={() => pick(id)}
              title={id === ENV_SHOPIFY ? 'Fragranzy store blog' : 'ZeOrbit SEO tools'}
            >
              <Icon size={13} />
              {short}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="env-switch-seg env-switch-seg--light" role="group" aria-label="Switch environment">
      {options.map(({ id, short, icon: Icon }) => (
        <button
          key={id}
          type="button"
          className={current === id ? 'is-active' : ''}
          onClick={() => pick(id)}
        >
          <Icon size={13} />
          {short}
        </button>
      ))}
    </div>
  )
}