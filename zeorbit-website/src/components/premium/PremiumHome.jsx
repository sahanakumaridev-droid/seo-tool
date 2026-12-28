import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Car,
  Cog,
  Cpu,
  Droplets,
  Dumbbell,
  GraduationCap,
  Handshake,
  HardHat,
  HeartPulse,
  Home,
  Hotel,
  LineChart,
  MapPin,
  MessagesSquare,
  Music,
  Phone,
  Plane,
  Scale,
  Scissors,
  ShieldPlus,
  Smile,
  ShoppingBag,
  UtensilsCrossed,
  Warehouse,
} from 'lucide-react'
import RevampHeader from '../revamp/RevampHeader'
import SiteFooter from '../SiteFooter'
import { Reveal, WhenVisible } from './Reveal'
import SeoOrbit from './SeoOrbit'
import { useHashScroll } from '../../hooks/useHashScroll'
import {
  HERO,
  INDUSTRIES,
  PORTFOLIO,
  SERVICE_STRIPS,
} from '../../data/premiumHome'
import { industryPath } from '../../data/industryPages'
import { SITE_CONTACT } from '../../data/revampContent'
import PhoneLink from '../PhoneLink'
import { HomeHero, HomeLogos, HomeServices, HomeWhy, HomeWork } from './HomeRevamp'
import { AI_SERVICES } from '../../data/aiServices'
import './home-revamp.css'

const PremiumGoogleReviews = lazy(() => import('./PremiumGoogleReviews'))
const SiteContactFinale = lazy(() => import('./SiteContactFinale'))

const INDUSTRY_ICONS = {
  UtensilsCrossed,
  Cog,
  Scale,
  Car,
  MapPin,
  Home,
  Dumbbell,
  Droplets,
  LineChart,
  Scissors,
  MessagesSquare,
  CalendarDays,
  Music,
  Cpu,
  Plane,
  ShieldPlus,
  HeartPulse,
  HardHat,
  GraduationCap,
  Smile,
  Handshake,
  Hotel,
  ShoppingBag,
  Warehouse,
}

function usePreferMotionVideo({ allowNarrow = false } = {}) {
  const [preferVideo, setPreferVideo] = useState(false)

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia('(max-width: 768px)')
    const sync = () =>
      setPreferVideo(!motion.matches && (allowNarrow || !narrow.matches))
    sync()
    motion.addEventListener('change', sync)
    narrow.addEventListener('change', sync)
    return () => {
      motion.removeEventListener('change', sync)
      narrow.removeEventListener('change', sync)
    }
  }, [allowNarrow])

  return preferVideo
}

function useDeferredMotion(enabled, delayMs = 2800) {
  const [go, setGo] = useState(false)

  useEffect(() => {
    if (!enabled) {
      setGo(false)
      return undefined
    }
    let timeoutId
    const arm = () => {
      timeoutId = window.setTimeout(() => setGo(true), delayMs)
    }
    if (document.readyState === 'complete') arm()
    else window.addEventListener('load', arm)
    return () => {
      window.removeEventListener('load', arm)
      window.clearTimeout(timeoutId)
    }
  }, [enabled, delayMs])

  return go
}

function useAutoPlayVideo(enabled) {
  const videoRef = useRef(null)

  useEffect(() => {
    const el = videoRef.current
    if (!enabled || !el) return undefined

    el.muted = true
    el.defaultMuted = true
    el.volume = 0
    el.playsInline = true
    el.setAttribute('muted', '')
    el.setAttribute('playsinline', '')
    el.setAttribute('webkit-playsinline', 'true')

    const play = () => {
      const run = el.play()
      if (run && typeof run.catch === 'function') run.catch(() => {})
    }

    play()
    el.addEventListener('loadeddata', play)
    el.addEventListener('canplay', play)
    document.addEventListener('touchstart', play, { once: true, passive: true })
    document.addEventListener('visibilitychange', play)
    const retryA = window.setTimeout(play, 400)
    const retryB = window.setTimeout(play, 1600)
    return () => {
      el.removeEventListener('loadeddata', play)
      el.removeEventListener('canplay', play)
      document.removeEventListener('touchstart', play)
      document.removeEventListener('visibilitychange', play)
      window.clearTimeout(retryA)
      window.clearTimeout(retryB)
    }
  }, [enabled])

  return videoRef
}

function HeroVideo({ preferVideo }) {
  const [videoFailed, setVideoFailed] = useState(false)
  const [videoOn, setVideoOn] = useState(false)
  const allowVideo = preferVideo && !videoFailed
  const videoRef = useAutoPlayVideo(allowVideo)

  return (
    <div className="cz-hero-bg" aria-hidden="true">
      <img
        className="cz-hero-poster"
        src="/videos/hero-agency-poster.webp"
        srcSet="/videos/hero-agency-poster-800.webp 800w, /videos/hero-agency-poster.webp 1200w, /videos/hero-agency-poster-1600.webp 1600w"
        sizes="100vw"
        width={1500}
        height={900}
        alt=""
        loading="eager"
        decoding="async"
        fetchPriority="high"
      />
      {allowVideo ? (
        <video
          ref={videoRef}
          className={`cz-hero-video${videoOn ? ' is-on' : ''}`}
          src={HERO.video}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          onPlaying={() => setVideoOn(true)}
          onCanPlay={() => setVideoOn(true)}
          onError={() => setVideoFailed(true)}
        />
      ) : null}
      <div className="cz-hero-scrim" />
    </div>
  )
}

function WireFrames({ className = '' }) {
  return (
    <div className={`cz-wireframes ${className}`} aria-hidden="true">
      <svg viewBox="0 0 420 520" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect
          width="250"
          height="460"
          rx="44"
          stroke="currentColor"
          strokeWidth="2"
          transform="translate(80 40) rotate(-20 125 230)"
        />
      </svg>
    </div>
  )
}

function FluidImg({ src, alt = '', eager = false, sizes = '(max-width: 768px) 100vw, 46vw' }) {
  const src800 = src.replace(/(\.[a-z0-9]+)$/i, '-800$1')
  return (
    <img
      src={src}
      srcSet={`${src800} 800w, ${src} 1400w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  )
}

function ServiceStrip({ item }) {
  const preferVideo = usePreferMotionVideo()
  const [videoFailed, setVideoFailed] = useState(false)
  const allowVideo = useDeferredMotion(Boolean(item.video) && preferVideo, 4000) && !videoFailed
  const videoRef = useAutoPlayVideo(allowVideo)

  return (
    <Reveal eager className={`cz-strip${item.flip ? ' is-flip' : ''}`} id={item.id}>
      <div className="cz-strip-inner">
        <div className="cz-strip-copy">
          <p className="cz-strip-label">{item.label}</p>
          <h2>{item.title}</h2>
          {item.line ? <p>{item.line}</p> : null}
          <Link to={item.href} className="cz-btn-solid">
            {item.cta}
            <ArrowRight size={16} strokeWidth={2.4} />
          </Link>
        </div>
        <div className="cz-strip-media">
          <FluidImg src={item.image} />
          {allowVideo ? (
            <video
              ref={videoRef}
              src={item.video}
              autoPlay
              loop
              muted
              playsInline
              preload="none"
              onError={() => setVideoFailed(true)}
            />
          ) : null}
        </div>
      </div>
    </Reveal>
  )
}

const SELECTED_PROJECTS = [
  {
    num: '01',
    title: 'Mobile Products',
    copy: 'Native and cross-platform apps with real backends, clean UX, and App Store-ready delivery.',
    href: '/portfolio#port-apps',
    image: '/showcase/edits/mobile-products.png',
    tone: 'blue',
    tags: ['iOS', 'Android', 'Cross-platform'],
  },
  {
    num: '02',
    title: 'eCommerce Stores',
    copy: 'Shopping experiences that convert — with beautiful design, secure checkout, and scalable infrastructure.',
    href: '/portfolio#port-ecommerce',
    image: '/showcase/pro/commerce-storefront.webp',
    tone: 'sand',
    tags: ['Shopify', 'WooCommerce', 'Payments'],
  },
  {
    num: '03',
    title: 'Performance Marketing',
    copy: 'Technical SEO, paid media, and analytics platforms that show what is working — so you can scale faster.',
    href: '/seo-ppc',
    image: '/showcase/edits/performance-marketing.png',
    tone: 'mint',
    tags: ['SEO', 'Ads', 'Analytics'],
  },
  {
    num: '04',
    title: 'Premium Websites',
    copy: 'High-converting websites with clear structure, fast load times, and SEO built in from day one.',
    href: '/portfolio#port-websites',
    image: '/showcase/hero-mac-ipad-product.webp',
    tone: 'lilac',
    tags: ['WordPress', 'Custom Web', 'Enterprise'],
  },
]

function SelectedProjects() {
  const scroller = useRef(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  const sync = () => {
    const el = scroller.current
    if (!el) return
    setAtStart(el.scrollLeft < 8)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8)
  }

  useEffect(() => { sync() }, [])

  const move = (dir) => {
    const el = scroller.current
    if (!el) return
    const card = el.querySelector('.cz-selected-card')
    const step = card ? card.getBoundingClientRect().width + 16 : 360
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  return (
    <section className="cz-selected" aria-label="Client work">
      <div className="cz-selected-head">
        <div>
          <p>Client work</p>
          <h2>Selected<br /><span>Projects</span></h2>
        </div>
        <p className="cz-selected-lead">Real ideas. Real products. From web platforms to mobile apps and eCommerce, here are some of the solutions we have built for our clients.</p>
        <div className="cz-selected-nav">
          <button type="button" aria-label="Previous projects" disabled={atStart} onClick={() => move(-1)}>←</button>
          <button type="button" className="is-next" aria-label="Next projects" disabled={atEnd} onClick={() => move(1)}>→</button>
          <Link to="/portfolio">View all projects <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div className="cz-selected-row" ref={scroller} onScroll={sync}>
        {SELECTED_PROJECTS.map((item) => (
          <article key={item.num} className={`cz-selected-card is-${item.tone}`}>
            <span className="cz-selected-num">{item.num}</span>
            <h3>{item.title}</h3>
            <p>{item.copy}</p>
            <Link to={item.href}>View case study <ArrowRight size={15} /></Link>
            <img src={item.image} alt="" />
            <ul>
              {item.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

function IndustriesExplorer() {
  const items = INDUSTRIES.items

  return (
    <div className="cz-industries-explorer">
      <div className="cz-industries-grid">
        {items.map((item) => {
          const Icon = INDUSTRY_ICONS[item.icon]
          return (
            <Link
              key={item.label}
              to={industryPath(item.label)}
              className="cz-industry-item cz-industry-card"
            >
              <img
                src={`/showcase/industries/ref/${item.slug}.jpg`}
                alt=""
                onError={(event) => { event.currentTarget.src = item.image }}
              />
              <span className="cz-industry-card-copy">
                <span className="cz-industry-item-icon" aria-hidden="true">
                  {Icon ? <Icon size={18} strokeWidth={1.8} /> : null}
                </span>
                <span className="cz-industry-card-text">
                  <strong>{item.label}</strong>
                </span>
              </span>
              <span className="cz-industry-card-explore">
                Explore industry solutions
                <ArrowRight size={14} strokeWidth={2} aria-hidden />
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export default function PremiumHome() {
  useHashScroll()

  return (
    <div className="cz-page" id="main">
      <RevampHeader />

      <HomeHero />
      <HomeServices />
      <section className="zh-ai-home" aria-label="Custom AI Systems">
        <div className="zh-shell">
          <p className="zh-kicker">Custom AI Systems</p>
          <div className="zh-services-head">
            <div>
              <h2>Software that finishes the work — websites, apps, SEO, and AI.</h2>
              <p className="zh-lead">
                ZeOrbit builds traditional products and custom AI systems: agents, assistants, RAG, and
                automation that return a finished result inside the tools your team already uses.
              </p>
            </div>
            <Link to="/custom-ai-systems">Explore Custom AI Systems <ArrowRight size={16} /></Link>
          </div>
          <div className="zh-ai-home-grid">
            {AI_SERVICES.slice(0, 6).map((item) => (
              <Link key={item.slug} to={`/custom-ai-systems/${item.slug}`} className="zh-ai-home-card">
                <strong>{item.label}</strong>
                <span>{item.summary}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <HomeWork />
      <HomeWhy />
      <HomeLogos />

      <SelectedProjects />

      {/* 6. INDUSTRIES */}
      <section id="industries" className="cz-industries" aria-label="Industries we serve">
        <div className="cz-industries-inner">
          <div className="cz-industries-top">
            <Reveal className="cz-industries-head">
              <p className="cz-industries-kicker">{INDUSTRIES.kicker}</p>
              <h2>{INDUSTRIES.title}</h2>
              <p>{INDUSTRIES.line}</p>
            </Reveal>
            <div className="cz-industries-photo">
              <img src="/showcase/industries-boardroom.jpg" alt="" />
            </div>
          </div>
          <Reveal>
            <IndustriesExplorer />
          </Reveal>
          <Link className="cz-industries-more" to="/industries">Explore all industries <ArrowRight size={16} /></Link>
        </div>
      </section>


      {/* 8. GOOGLE REVIEWS */}
      <WhenVisible minHeight={160}>
        <Suspense fallback={null}>
          <PremiumGoogleReviews />
        </Suspense>
      </WhenVisible>

      <WhenVisible minHeight={180}>
        <Suspense fallback={null}>
          <SiteContactFinale />
        </Suspense>
      </WhenVisible>

      <SiteFooter />
    </div>
  )
}
