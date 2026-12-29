import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Gift,
  Globe,
  Home,
  Layout,
  LineChart,
  Mail,
  MapPin,
  Menu,
  Paintbrush,
  Phone,
  RefreshCw,
  Server,
  ShoppingBag,
  Smartphone,
  Briefcase,
  Search,
  Settings,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import Logo from '../Logo'
import { PRIMARY_NAV, SITE_CONTACT } from '../../data/revampContent'
import { scrollToHashId } from '../../hooks/useHashScroll'
import { goToHomepageTop } from '../../utils/goHome'
import { useLanguage } from '../../i18n/LanguageContext'

function isActive(pathname, href) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

const LANGUAGES = [
  { code: 'EN', flagCode: 'us', label: 'English', flag: '🇺🇸' },
  { code: 'ES', flagCode: 'es', label: 'Español', flag: '🇪🇸' },
]

function CountryFlag({ code, label, emoji }) {
  const iso = String(code || '').toLowerCase()
  return (
    <span className="zo-util-flag" title={label || code} aria-hidden>
      <img
        className="zo-util-flag-img"
        src={`https://flagcdn.com/w40/${iso}.png`}
        srcSet={`https://flagcdn.com/w40/${iso}.png 1x, https://flagcdn.com/w80/${iso}.png 2x`}
        width={20}
        height={15}
        alt=""
        loading="lazy"
        decoding="async"
        onError={(event) => {
          const img = event.currentTarget
          img.style.display = 'none'
          const fallback = img.parentElement?.querySelector('.zo-util-flag-emoji')
          if (fallback) fallback.hidden = false
        }}
      />
      <span className="zo-util-flag-emoji" hidden>
        {emoji || iso.toUpperCase()}
      </span>
    </span>
  )
}

const NAV_ICON_META = {
  Home: { Icon: Home, tone: 'emerald' },
  Websites: { Icon: Globe, tone: 'sky' },
  'Mobile Apps': { Icon: Smartphone, tone: 'violet' },
  'SEO & Ads': { Icon: Search, tone: 'amber' },
  'Custom AI Systems': { Icon: Sparkles, tone: 'violet' },
  'Industry Insights': { Icon: FileText, tone: 'amber' },
  Industries: { Icon: Layout, tone: 'violet' },
  Portfolio: { Icon: Briefcase, tone: 'indigo' },
  Contact: { Icon: Mail, tone: 'rose' },
  Work: { Icon: Briefcase, tone: 'indigo' },
}

function NavLabel({ label, display, mobile = false }) {
  const meta = NAV_ICON_META[label]
  const text = display || label
  if (!meta) return <span className="zo-nav-text">{text}</span>
  const { Icon, tone } = meta
  if (mobile) {
    return (
      <>
        <span className={`zo-nav-icon-tile is-${tone}`} aria-hidden>
          <Icon size={18} strokeWidth={2.25} />
        </span>
        <span className="zo-nav-text">{text}</span>
      </>
    )
  }
  return (
    <>
      <span className="zo-nav-tab-icon" aria-hidden>
        <Icon size={15} strokeWidth={2.35} />
      </span>
      <span className="zo-nav-text">{text}</span>
    </>
  )
}

const ICON_MAP = {
  Globe,
  ShoppingBag,
  Layout,
  RefreshCw,
  Paintbrush,
  Wrench,
  Smartphone,
  Sparkles,
  FileText,
  LineChart,
  Mail,
  MapPin,
  Server,
}

const MEGA_BY_LABEL = {
  Websites: {
    columns: [
      {
        title: 'Hosting',
        items: [
          {
            label: 'Custom Websites',
            href: '/website-designing#business',
            icon: 'Globe',
            blurb: 'Sites built around your brand and conversion goals.',
          },
          {
            label: 'Shopify & Ecommerce',
            href: '/website-designing#ecommerce',
            icon: 'ShoppingBag',
            blurb: 'Stores that sell — design, checkout, and care.',
          },
          {
            label: 'Landing Pages',
            href: '/website-designing#landing',
            icon: 'Layout',
            blurb: 'Focused pages that turn traffic into leads.',
          },
        ],
      },
      {
        title: 'Get Online',
        items: [
          {
            label: 'Website Redesign',
            href: '/website-designing#redesign',
            icon: 'RefreshCw',
            blurb: 'Refresh outdated sites without losing SEO equity.',
          },
          {
            label: 'WordPress',
            href: '/website-designing#wordpress',
            icon: 'Globe',
            blurb: 'WordPress sites, updates, and care.',
          },
          {
            label: 'Care & Maintenance',
            href: '/master-care',
            icon: 'Wrench',
            blurb: 'Updates, security, and ongoing support.',
          },
        ],
      },
      {
        title: 'Design',
        items: [
          {
            label: 'UI / UX Design',
            href: '/website-designing#ux',
            icon: 'Paintbrush',
            blurb: 'Interfaces that feel clear and convert better.',
          },
        ],
      },
    ],
    promo: {
      image: '/showcase/pro/ux-office-monitors.jpg',
      title: 'Talk to our sales team',
      copy: 'Get in touch with our team to find the best solution for you.',
      href: '/contact',
    },
  },
  'Mobile Apps': {
    columns: [
      {
        title: 'Build',
        items: [
          {
            label: 'iOS & Android',
            href: '/mobile-apps#native',
            icon: 'Smartphone',
            blurb: 'Native apps ready for App Store and Play.',
          },
          {
            label: 'Cross-Platform',
            href: '/mobile-apps#cross',
            icon: 'Sparkles',
            blurb: 'One codebase that ships on both platforms.',
          },
        ],
      },
      {
        title: 'Plan',
        items: [
          {
            label: 'App Timeline',
            href: '/mobile-apps#timeline',
            icon: 'FileText',
            blurb: 'How we plan, build, and launch your app.',
          },
          {
            label: 'Mobile UX / UI',
            href: '/mobile-apps#ux',
            icon: 'Paintbrush',
            blurb: 'Mobile-first flows that users finish.',
          },
        ],
      },
    ],
    promo: {
      image: '/showcase/mobile-phones-grid.png',
      title: 'Talk to our sales team',
      copy: 'Get in touch with our team to find the best solution for you.',
      href: '/contact',
    },
  },
  'SEO & Ads': {
    columns: [
      {
        title: 'SEO',
        items: [
          {
            label: 'Technical SEO',
            href: '/seo-ppc#seo',
            icon: 'Server',
            blurb: 'Crawl health, speed, and indexation fixes.',
          },
          {
            label: 'Local SEO',
            href: '/seo-ppc#local',
            icon: 'MapPin',
            blurb: 'Maps, citations, and city-level visibility.',
          },
          {
            label: 'Content SEO',
            href: '/seo-ppc#content',
            icon: 'FileText',
            blurb: 'Pages and posts that rank and convert.',
          },
        ],
      },
      {
        title: 'Ads',
        items: [
          {
            label: 'Google Ads',
            href: '/seo-ppc#ads',
            icon: 'LineChart',
            blurb: 'Search and display campaigns that pay back.',
          },
          {
            label: 'Social Ads',
            href: '/seo-ppc#social-ads',
            icon: 'Sparkles',
            blurb: 'Paid social that reaches the right audience.',
          },
        ],
      },
      {
        title: 'More',
        items: [
          {
            label: 'Blog & Insights',
            href: '/seo-ppc#blog',
            icon: 'FileText',
            blurb: 'Guides and updates from the ZeOrbit team.',
          },
          {
            label: 'Pricing',
            href: '/seo-ppc#pricing',
            icon: 'Layout',
            blurb: 'Clear packages for websites, apps, and growth.',
          },
        ],
      },
    ],
    promo: {
      image: '/showcase/growth-charts-blue.png',
      title: 'Talk to our sales team',
      copy: 'Get in touch with our team to find the best solution for you.',
      href: '/contact',
    },
  },
  'Custom AI Systems': {
    columns: [
      {
        title: 'Build',
        items: [
          {
            label: 'AI Agents & Autonomous Agents',
            href: '/custom-ai-systems/ai-agents',
            icon: 'Sparkles',
            blurb: 'Agents that finish work inside your tools.',
          },
          {
            label: 'Custom AI Development',
            href: '/custom-ai-systems/custom-ai-development',
            icon: 'Server',
            blurb: 'Purpose-built AI systems, not a generic bot.',
          },
          {
            label: 'AI Chatbots & Virtual Assistants',
            href: '/custom-ai-systems/ai-chatbots',
            icon: 'Mail',
            blurb: 'Assistants grounded in your services and policies.',
          },
          {
            label: 'Generative AI Solutions',
            href: '/custom-ai-systems/generative-ai',
            icon: 'FileText',
            blurb: 'On-brand drafts with human approval.',
          },
        ],
      },
      {
        title: 'Automate',
        items: [
          {
            label: 'AI Automation & Workflow Automation',
            href: '/custom-ai-systems/ai-automation',
            icon: 'Wrench',
            blurb: 'Intake to finished result, with a person on exceptions.',
          },
          {
            label: 'Large Language Models (LLM)',
            href: '/custom-ai-systems/llm-solutions',
            icon: 'Sparkles',
            blurb: 'The right model, cost, and controls.',
          },
          {
            label: 'Retrieval-Augmented Generation (RAG)',
            href: '/custom-ai-systems/rag',
            icon: 'FileText',
            blurb: 'Answers grounded in your documents.',
          },
          {
            label: 'AI-Powered Business Applications',
            href: '/custom-ai-systems/ai-business-apps',
            icon: 'Layout',
            blurb: 'AI inside the screens your team already uses.',
          },
        ],
      },
      {
        title: 'Scale',
        items: [
          {
            label: 'AI Integration & API Development',
            href: '/custom-ai-systems/ai-integration',
            icon: 'Server',
            blurb: 'Connect models to CRM, site, and data.',
          },
          {
            label: 'AI Data Analytics & Intelligence',
            href: '/custom-ai-systems/ai-analytics',
            icon: 'LineChart',
            blurb: 'Decisions tied back to source numbers.',
          },
          {
            label: 'Enterprise AI Solutions',
            href: '/custom-ai-systems/enterprise-ai',
            icon: 'Settings',
            blurb: 'Identity, logging, and phased rollout.',
          },
          {
            label: 'AI Consulting & Strategy',
            href: '/custom-ai-systems/ai-consulting',
            icon: 'Globe',
            blurb: 'A practical plan before you fund a build.',
          },
        ],
      },
    ],
    promo: {
      image: '/showcase/ai-ops-dark.png',
      title: 'Talk to our sales team',
      copy: 'Get in touch with our team to find the best solution for you.',
      href: '/contact',
    },
  },
}

const MAIN_NAV = PRIMARY_NAV

export default function RevampHeader() {
  const [open, setOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState(null)
  const [utilityOpen, setUtilityOpen] = useState(null)
  const { lang, setLang, t } = useLanguage()
  const tNav = (label) => {
    if (lang !== 'es') return label
    const short = {
      Home: 'Inicio',
      Websites: 'Sitios',
      'Mobile Apps': 'Apps',
      'SEO & Ads': 'SEO',
      'Custom AI Systems': 'IA a medida',
      'Industry Insights': 'Perspectivas',
      Industries: 'Industrias',
      Portfolio: 'Portafolio',
      Contact: 'Contacto',
    }
    return short[label] || t(label)
  }
  const language = LANGUAGES.find((c) => c.code === (lang === 'es' ? 'ES' : 'EN')) || LANGUAGES[0]
  const [mobilePanel, setMobilePanel] = useState(null)
  const headerRef = useRef(null)
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()

  const activeMega = useMemo(() => (openMenu ? MEGA_BY_LABEL[openMenu] : null), [openMenu])

  const onHome = (event) => {
    event.preventDefault()
    closeMobile()
    goToHomepageTop(navigate, pathname)
  }

  useEffect(() => {
    setOpen(false)
    setOpenMenu(null)
    setUtilityOpen(null)
    setMobilePanel(null)
  }, [pathname, hash])

  useEffect(() => {
    const root = document.documentElement
    if (open) {
      document.body.style.overflow = 'hidden'
      root.style.overflow = 'hidden'
      root.classList.add('zo-mobile-menu-open')
    } else {
      document.body.style.overflow = ''
      root.style.overflow = ''
      root.classList.remove('zo-mobile-menu-open')
    }
    return () => {
      document.body.style.overflow = ''
      root.style.overflow = ''
      root.classList.remove('zo-mobile-menu-open')
    }
  }, [open])

  useEffect(() => {
    if (!openMenu && !utilityOpen) return undefined
    const onPointer = (event) => {
      if (!headerRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setUtilityOpen(null)
      }
    }
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpenMenu(null)
        setUtilityOpen(null)
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenu, utilityOpen])

  const [heroTop, setHeroTop] = useState(() => document.body.classList.contains('zh-hero-top'))
  useEffect(() => {
    const sync = () => setHeroTop(document.body.classList.contains('zh-hero-top'))
    sync()
    const obs = new MutationObserver(sync)
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])

  const toggleMenu = (label) => {
    setUtilityOpen(null)
    setOpenMenu((current) => (current === label ? null : label))
  }

  const toggleUtility = (key) => {
    setOpenMenu(null)
    setUtilityOpen((current) => (current === key ? null : key))
  }

  const closeMobile = () => {
    setOpen(false)
    setMobilePanel(null)
  }

  const closeMegaLink = (href) => {
    setOpenMenu(null)
    const id = href.split('#')[1]
    if (id) window.setTimeout(() => scrollToHashId(id), 40)
  }

  // Hero top: frosted white menu bar so dark logo stays readable.
  const onDark = false
  const headerClass = [
    'zo-site-header',
    'zo-host-header',
    heroTop ? 'is-top zh-nav-frost' : 'is-scrolled',
    open ? 'is-menu-open' : '',
    openMenu ? 'is-mega-open' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <header ref={headerRef} className={headerClass}>
      <div className="zo-topbar">
        <div className="zo-topbar-inner">
          <p className="zo-topbar-tagline">{t('Websites, apps & SEO — U.S. businesses')}</p>
          <a className="zo-topbar-email" href={`mailto:${SITE_CONTACT.email}`}>
            {SITE_CONTACT.email}
          </a>
          <a
            className="zo-topbar-phone"
            href={`tel:${SITE_CONTACT.phoneTel}`}
            aria-label={`Call ${SITE_CONTACT.phone}`}
            onClick={() => setOpenMenu(null)}
          >
            <Phone size={14} strokeWidth={2.4} aria-hidden />
            <span>{SITE_CONTACT.phone}</span>
          </a>
        </div>
      </div>

      <div className="zo-host-bar">
        <div className="zo-host-bar-inner">
          <div className="zo-brand">
            <Link to="/" className="zo-logo" aria-label="ZeOrbit home" onClick={onHome}>
              <Logo size={36} onDark={onDark} />
            </Link>
          </div>

          <nav className="zo-nav" aria-label="Primary">
            {MAIN_NAV.filter((item) => item.label !== 'Home').map((item) => {
              const hasChildren = Boolean(item.children?.length) && Boolean(MEGA_BY_LABEL[item.label])
              const isOpen = openMenu === item.label
              const active = isActive(pathname, item.href)

              if (!hasChildren) {
                return (
                  <div key={item.label} className="zo-nav-item">
                    <Link
                      to={item.href}
                      className={active ? 'active' : undefined}
                      onClick={(event) => {
                        setOpenMenu(null)
                        if (item.href === '/') {
                          event.preventDefault()
                          goToHomepageTop(navigate, pathname)
                        }
                      }}
                    >
                      <NavLabel label={item.label} display={tNav(item.label)} />
                    </Link>
                  </div>
                )
              }

              return (
                <div key={item.label} className={`zo-nav-item has-children${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className={`zo-nav-trigger${active || isOpen ? ' active' : ''}`}
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => toggleMenu(item.label)}
                  >
                    <NavLabel label={item.label} display={tNav(item.label)} />
                    <ChevronDown size={14} className="zo-nav-caret" aria-hidden />
                  </button>
                </div>
              )
            })}
          </nav>

          <div className="zo-host-actions">
            <div className={`zo-util-item${utilityOpen === 'country' ? ' is-open' : ''}`}>
              <button
                type="button"
                className="zo-util-trigger zo-lang-trigger"
                aria-expanded={utilityOpen === 'country'}
                aria-haspopup="listbox"
                onClick={() => toggleUtility('country')}
              >
                <CountryFlag code={language.flagCode} label={language.label} emoji={language.flag} />
                <span className="zo-util-label">{language.code}</span>
                <ChevronDown size={12} className="zo-util-caret" aria-hidden />
              </button>
              {utilityOpen === 'country' ? (
                <div className="zo-util-dropdown zo-country-dropdown" role="listbox" aria-label="Select your language">
                  <p className="zo-util-dropdown-kicker">Select your language / Seleccione el idioma</p>
                  <ul className="zo-country-list">
                    {LANGUAGES.map((item) => {
                      const selected = item.code === language.code
                      return (
                        <li key={item.code}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`zo-country-option${selected ? ' is-selected' : ''}`}
                            onClick={() => {
                              setLang(item.code === 'ES' ? 'es' : 'en')
                              setUtilityOpen(null)
                            }}
                          >
                            <CountryFlag code={item.flagCode} label={item.label} emoji={item.flag} />
                            <span>{item.label}</span>
                            {selected ? <Check size={16} className="zo-country-check" aria-hidden /> : null}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="zo-country-footer">
                    English / <strong>Español</strong>
                  </p>
                </div>
              ) : null}
            </div>

            <a className="zo-nav-quote" href={`tel:${SITE_CONTACT.phoneTel}`} onClick={() => setOpenMenu(null)}>
              <Phone size={16} color="#ef4444" fill="#ef4444" aria-hidden />
              {t('Call')} {SITE_CONTACT.phone}
            </a>
            <button
              type="button"
              className="zo-mobile-toggle"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              onClick={() => {
                setOpen((prev) => !prev)
                setMobilePanel(null)
                setUtilityOpen(null)
                setOpenMenu(null)
              }}
            >
              {open ? <X size={22} strokeWidth={2.6} /> : <Menu size={22} strokeWidth={2.6} />}
            </button>
          </div>
        </div>
      </div>

      {activeMega ? (
        <div className="zo-mega zo-host-mega" role="menu" aria-label={`${openMenu} menu`}>
          <div className="zo-mega-grid">
            {activeMega.columns.map((column) => (
              <div key={column.title} className="zo-mega-col">
                <p className="zo-mega-col-title">{t(column.title)}</p>
                <div className="zo-mega-col-items">
                  {column.items.map((child) => {
                    const Icon = ICON_MAP[child.icon] || Globe
                    return (
                      <Link
                        key={child.label}
                        to={child.href}
                        role="menuitem"
                        className="zo-mega-card"
                        onClick={() => closeMegaLink(child.href)}
                      >
                        <span className="zo-mega-card-icon" aria-hidden>
                          <Icon size={18} strokeWidth={2} />
                        </span>
                        <span className="zo-mega-card-copy">
                          <strong>{t(child.label)}</strong>
                          <small>{t(child.blurb)}</small>
                        </span>
                        <ArrowRight size={16} className="zo-mega-card-arrow" aria-hidden />
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
            <Link to={activeMega.promo.href} className="zo-mega-promo" onClick={() => setOpenMenu(null)}>
              <img src={activeMega.promo.image} alt="" className="zo-mega-promo-media" />
              <span className="zo-mega-promo-body">
                <strong>{t(activeMega.promo.title)}</strong>
                <small>{t(activeMega.promo.copy)}</small>
                <span className="zo-mega-promo-arrow" aria-hidden>
                  <ArrowRight size={16} />
                </span>
              </span>
            </Link>
          </div>
        </div>
      ) : null}

      {open ? (
        <>
          <button
            type="button"
            className="zo-mobile-backdrop"
            aria-label="Close menu"
            onClick={closeMobile}
          />
          <nav className="zo-mobile-nav" aria-label="Mobile">
            <div className="zo-mobile-nav-head">
              {mobilePanel ? (
                <button
                  type="button"
                  className="zo-mobile-head-back"
                  aria-label="Back to main menu"
                  onClick={() => setMobilePanel(null)}
                >
                  <ChevronLeft size={20} strokeWidth={2.4} />
                </button>
              ) : (
                <Link
                  to="/"
                  className="zo-mobile-nav-logo"
                  aria-label="ZeOrbit home"
                  onClick={(event) => {
                    event.preventDefault()
                    onHome(event)
                  }}
                >
                  <Logo size={36} onDark className="zo-mobile-nav-logo-img" />
                </Link>
              )}
              {mobilePanel ? <p className="zo-mobile-nav-title">{t(mobilePanel.label)}</p> : null}
              <button type="button" className="zo-mobile-close" aria-label="Close menu" onClick={closeMobile}>
                <X size={20} strokeWidth={2.2} />
              </button>
            </div>
            <div className="zo-mobile-nav-sheet">
            <div className="zo-mobile-nav-scroll">
              {mobilePanel ? (
                <div className="zo-mobile-panel">
                  <ul className="zo-mobile-nav-list">
                  <li>
                    <Link
                      to={mobilePanel.href}
                      className="zo-mobile-row-link zo-mobile-panel-overview"
                      onClick={closeMobile}
                    >
                      <span className="zo-mobile-row-label">
                        <span className="zo-nav-text">All {t(mobilePanel.label)}</span>
                      </span>
                      <ArrowRight size={18} aria-hidden className="zo-mobile-row-chevron" />
                    </Link>
                  </li>
                  {mobilePanel.children.map((child) => (
                    <li key={child.label}>
                      <Link
                        to={child.href}
                        className="zo-mobile-panel-link"
                        onClick={() => {
                          closeMobile()
                          const id = child.href.split('#')[1]
                          if (id) window.setTimeout(() => scrollToHashId(id), 80)
                        }}
                      >
                        {t(child.label)}
                        <ArrowRight size={16} aria-hidden />
                      </Link>
                    </li>
                  ))}
                  </ul>
                </div>
              ) : (
                <ul className="zo-mobile-nav-list">
                  {MAIN_NAV.map((item) => {
                    const hasChildren = Boolean(item.children?.length)
                    const active = isActive(pathname, item.href)
                    if (hasChildren) {
                      return (
                        <li key={item.label}>
                          <button
                            type="button"
                            className={`zo-mobile-row-link${active ? ' active' : ''}`}
                            aria-label={`Open ${item.label} menu`}
                            onClick={() => setMobilePanel(item)}
                          >
                            <span className="zo-mobile-row-label">
                              <NavLabel label={item.label} display={t(item.label)} mobile />
                            </span>
                            <ChevronRight size={18} aria-hidden className="zo-mobile-row-chevron" />
                          </button>
                        </li>
                      )
                    }

                    return (
                      <li key={item.label}>
                        <Link
                          to={item.href}
                          className={`zo-mobile-row-link${active ? ' active' : ''}`}
                          onClick={(event) => {
                            if (item.href === '/') {
                              event.preventDefault()
                              onHome(event)
                              return
                            }
                            closeMobile()
                          }}
                        >
                          <span className="zo-mobile-row-label">
                            <NavLabel label={item.label} display={t(item.label)} mobile />
                          </span>
                          <ChevronRight size={18} aria-hidden className="zo-mobile-row-chevron" />
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            {!mobilePanel ? (
              <div className="zo-mobile-nav-foot">
                <a className="zo-mobile-cta-call" href={`tel:${SITE_CONTACT.phoneTel}`} onClick={closeMobile}>
                  <span className="zo-mobile-cta-leading">
                    <Phone size={18} strokeWidth={2.2} aria-hidden />
                    {t('Call')} {SITE_CONTACT.phone}
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </a>
                <Link to="/contact#contact" className="zo-mobile-cta-quote" onClick={closeMobile}>
                  <span className="zo-mobile-cta-leading">
                    <Gift size={18} strokeWidth={2.2} aria-hidden />
                    {t('Get a free quote')}
                  </span>
                  <ChevronRight size={18} aria-hidden />
                </Link>
                <div className="zo-mobile-socials" aria-label="Social media">
                  <a href="https://www.instagram.com/zeorbit/" aria-label="Instagram" target="_blank" rel="noreferrer">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>
                  </a>
                  <a href="https://www.linkedin.com/company/zeorbit/" aria-label="LinkedIn" target="_blank" rel="noreferrer">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M6.5 9H4V20h2.5V9zM5.2 4A1.6 1.6 0 1 0 5.2 7.2 1.6 1.6 0 0 0 5.2 4zM20 20h-2.5v-5.6c0-1.6-.6-2.6-2-2.6-1 0-1.6.7-1.9 1.4-.1.2-.1.6-.1.9V20H11V9h2.4v1.5c.4-.7 1.3-1.8 3.2-1.8 2.3 0 4 1.5 4 4.8V20z"/></svg>
                  </a>
                  <a href="https://www.youtube.com/@ZeOrbit-Firm" aria-label="YouTube" target="_blank" rel="noreferrer">
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M23 12.2s0-3.2-.4-4.6c-.2-.9-.9-1.6-1.8-1.8C19.2 5.4 12 5.4 12 5.4s-7.2 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.2 1 12.2s0 3.2.4 4.6c.2.9.9 1.6 1.8 1.8 1.6.4 8.8.4 8.8.4s7.2 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.4.4-4.6.4-4.6zM9.8 15.5v-6.6l6.2 3.3-6.2 3.3z"/></svg>
                  </a>
                </div>
              </div>
            ) : null}
            </div>
          </nav>
        </>
      ) : null}
    </header>
  )
}
