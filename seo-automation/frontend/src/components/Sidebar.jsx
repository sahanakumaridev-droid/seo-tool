import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Search, Newspaper, TrendingUp, BarChart2,
  HelpCircle, Share2, Users, Shield,
  UserPlus, Target, ChevronDown, Megaphone, ScanSearch, Plug, Rocket, Globe2, Building2, Server,
  Trophy, Bot, Hand, LineChart, Rss, ShoppingBag, MapPin, ArrowLeftRight, CalendarDays,
} from 'lucide-react'
import Logo from './Logo'
import WorkspaceSwitcher from './WorkspaceSwitcher'
import EnvironmentSwitcher from './EnvironmentSwitcher'
import useProjectInfo from '../hooks/useProjectInfo'
import { isAppAdmin } from '../utils/role'

const CRM_NAV = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/leads',     icon: UserPlus, label: 'Contacts' },
  { to: '/prospects', icon: Building2, label: 'Prospects' },
]

const SHOPIFY_ENV_NAV = [
  { to: '/shopify', icon: Newspaper, label: 'Generate posts' },
]

const SEO_NAV = [
  { to: '/top3',       icon: Trophy,          label: 'Top 3 Engine' },
  { to: '/content',    icon: LayoutDashboard, label: 'SEO Content' },
  { to: '/write',      icon: Newspaper,       label: 'Generate Blog' },
  { to: '/keywords',   icon: Search,          label: 'Keyword Research' },
  { to: '/site-audit', icon: Target,          label: 'Site Audit' },
  { to: '/sitemaps',   icon: Globe2,          label: 'Sitemaps' },
  { to: '/indexing',   icon: ScanSearch,      label: 'Indexing' },
  { to: '/gsc',        icon: LineChart,       label: 'Search Console' },
  { to: '/rankings',   icon: TrendingUp,      label: 'Rankings' },
  { to: '/competitors',icon: Users,           label: 'Competitors' },
  { to: '/reports',    icon: BarChart2,       label: 'Reports' },
]

const CONTENT_AUTOMATION_NAV = [
  { to: '/posted-blogs', icon: Rss,            label: 'Published URLs' },
  { to: '/articles',    icon: Newspaper,       label: 'Articles' },
  { to: '/index-automation', icon: Bot,            label: 'Index Automation' },
  { to: '/daily-10',         icon: Hand,           label: 'Daily 10%' },
  { to: '/social',      icon: Share2,          label: 'Social Media' },
  { to: '/google-ads',  icon: Megaphone,       label: 'Google Ads' },
  { to: '/lead-engine', icon: Rocket,          label: 'Lead Engine' },
  { to: '/integrations',icon: Plug,            label: 'API Integrations' },
  { to: '/custom-plugin', icon: Server,        label: 'Custom Plugin' },
  { to: '/news-feeds', icon: Rss,              label: 'News Feeds' },
]

function writeNavActive(to, location) {
  const path = location.pathname
  const onShopify = path === '/shopify' || path.startsWith('/shopify/')
  const onZeWrite = path === '/write' || path === '/write/preview'
  if (to === '/shopify') return onShopify
  if (to === '/write') return onZeWrite
  if (to.includes('publish=shopify')) return onShopify
  return false
}

function NavItem({ to, icon: Icon, label, end }) {
  const location = useLocation()
  const contentHome = to === '/content' && (location.pathname === '/' || location.pathname === '/landing' || location.pathname === '/revamp-preview')
  const writeRoute = to === '/write' || to === '/shopify' || to.includes('publish=shopify')
  const queryRoute = to.includes('?')
  const active = writeRoute
    ? writeNavActive(to, location)
    : queryRoute && `${location.pathname}${location.search}` === to
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => ((writeRoute || queryRoute ? active : (isActive || contentHome)) ? 'nav-active' : 'nav-inactive')}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '7px 10px',
        fontSize: 12.5,
        textDecoration: 'none',
        transition: 'background 150ms ease, color 150ms ease',
      }}
    >
      {Icon && <Icon size={14} style={{ flexShrink: 0, opacity: 0.9 }} />}
      {label}
    </NavLink>
  )
}

export default function Sidebar({ open = false, environment = 'zeorbit' }) {
  const project = useProjectInfo()
  const admin = isAppAdmin()
  const shopify = environment === 'shopify'
  const projectName = shopify
    ? (project.business_name || 'Fragranzy')
    : 'ZeOrbit'
  const projectSub = shopify
    ? (project.website || 'www.fragranzy.com')
    : 'zeorbit.com'

  return (
    <aside className={`sidebar${open ? ' open' : ''}${shopify ? ' sidebar-shopify' : ''}`}>
      <div className="sidebar-logo">
        <Logo size={34} onDark />
        <div className="sidebar-kicker">{shopify ? 'Fragranzy store blog' : 'CRM + SEO'}</div>
      </div>

      {admin && shopify ? <WorkspaceSwitcher /> : null}
      {admin ? <EnvironmentSwitcher variant="sidebar" /> : null}
      <div className="sidebar-project">
        <div className="sidebar-project-btn">
          <div style={{ minWidth: 0 }}>
            <div className="name truncate">{projectName}</div>
            <div className="sub truncate">{projectSub}</div>
          </div>
          <ChevronDown size={12} style={{ color: 'var(--sidebar-muted)', flexShrink: 0 }} />
        </div>
      </div>

      <nav className="sidebar-nav">
        {shopify ? (
          <>
            <div className="sidebar-section">Store blog</div>
            {SHOPIFY_ENV_NAV.map((item) => <NavItem key={item.to} {...item} />)}
            <div className="sidebar-section">CRM</div>
            {CRM_NAV.map((item) => <NavItem key={item.to} {...item} />)}
            <div className="sidebar-section">Switch</div>
            <NavItem to="/write" icon={ArrowLeftRight} label="ZeOrbit" />
            {admin ? (
              <>
                <div className="sidebar-section">Admin</div>
                <NavItem to="/workspaces" icon={Building2} label="Client workspaces" />
              </>
            ) : null}
          </>
        ) : (
          <>
            <div className="sidebar-section">CRM</div>
            {CRM_NAV.map((item) => <NavItem key={item.to} {...item} />)}

            <div className="sidebar-section">SEO</div>
            {SEO_NAV.slice(0, 3).map((item) => <NavItem key={item.to} {...item} />)}

            {admin ? (
              <>
                <div className="sidebar-section">Tracking</div>
                <NavItem to="/tracking?member=admin" icon={CalendarDays} label="Admin" />
                <NavItem to="/tracking?member=srinithi" icon={CalendarDays} label="Srinithi" />
                <div className="sidebar-section">Admin</div>
                <NavItem to="/gbp-studio" icon={MapPin} label="Google Business" />
                <NavItem to="/custom-plugin" icon={Server} label="Publish servers" />
                <NavItem to="/workspaces" icon={Building2} label="Client workspaces" />
                <NavItem to="/admin" icon={Shield} label="Admin Panel" />
              </>
            ) : null}

            {SEO_NAV.slice(3).map((item) => <NavItem key={item.to} {...item} />)}

            <div className="sidebar-section">Content Automation</div>
            {CONTENT_AUTOMATION_NAV.map((item) => <NavItem key={item.to} {...item} />)}
          </>
        )}
      </nav>

      <div className="sidebar-foot">
        <button type="button" className="sidebar-help">
          <HelpCircle size={14} /> Help & Docs
        </button>
      </div>
    </aside>
  )
}
