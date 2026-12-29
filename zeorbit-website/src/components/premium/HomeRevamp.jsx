import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  PenTool,
  Phone,
  Search,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  MapPin,
  Users,
} from 'lucide-react'
import { SITE_CONTACT } from '../../data/revampContent'

const MOBILE_STRIP = [
  ['SEO', Search],
  ['UI/UX', PenTool],
  ['Stores', ShoppingBag],
  ['Apps', Smartphone],
  ['AI Systems', Sparkles],
]

const SERVICE_CARDS = [
  {
    num: '01',
    title: 'Mobile Products',
    copy: 'Native and cross-platform apps with real backends, clean UX, and App Store-ready delivery.',
    href: '/mobile-apps',
    image: '/showcase/edits/mobile-products.png',
    tone: 'blue',
    tags: ['iOS', 'Android', 'Cross-platform'],
  },
  {
    num: '02',
    title: 'eCommerce Stores',
    copy: 'Shopping experiences that convert — with beautiful design, secure checkout, and scalable infrastructure.',
    href: '/website-designing#ecommerce',
    image: '/showcase/svc-commerce.jpg',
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
    href: '/website-designing',
    image: '/showcase/hero-mac-ipad-product.webp',
    tone: 'lilac',
    tags: ['WordPress', 'Custom Web', 'Enterprise'],
  },
  {
    num: '05',
    title: 'Custom AI Systems',
    copy: 'Agents, assistants, RAG, and automation that return a finished result inside the tools your team already uses.',
    href: '/custom-ai-systems',
    image: '/showcase/svc-software.jpg',
    tone: 'blue',
    tags: ['Agents', 'RAG', 'Automation'],
  },
  {
    num: '06',
    title: 'AI Chatbots & Assistants',
    copy: 'Website, SMS, and internal assistants grounded in your knowledge base — ready for real customer conversations.',
    href: '/custom-ai-systems/ai-chatbots',
    image: '/showcase/svc-ux.jpg',
    tone: 'mint',
    tags: ['Chatbots', 'LLM', 'Support'],
  },
  {
    num: '07',
    title: 'AI Automation',
    copy: 'Repeatable back-office flows — intake, classification, drafting, and handoff — that finish the work for your team.',
    href: '/custom-ai-systems/ai-automation',
    image: '/showcase/svc-seo.jpg',
    tone: 'sand',
    tags: ['Workflows', 'APIs', 'Ops'],
  },
]

const WORK = [
  {
    title: 'Business Website',
    copy: 'Modern, responsive website with custom design.',
    image: '/showcase/edits/work-website.png',
    to: '/portfolio#port-websites',
  },
  {
    title: 'Mobile App',
    copy: 'Cross-platform app with intuitive UI/UX.',
    image: '/showcase/edits/work-mobile.png',
    to: '/portfolio#port-apps',
  },
  {
    title: 'eCommerce Store',
    copy: 'Built for performance, security and growth.',
    image: '/showcase/edits/work-ecommerce.png',
    to: '/portfolio#port-ecommerce',
  },
]

const WHY = [
  { title: 'Clear from the First Call', copy: 'You hear what we can do, what we will not do, and what happens next. No vague promises.' },
  { title: 'Work That Fits the Business', copy: 'We build the website, app, or marketing plan your company needs now, and we agree the scope before we start.' },
  { title: 'One Team After Launch', copy: 'Design, development, and support stay with ZeOrbit, so you are not handed off once the site goes live.' },
  { title: 'Made to Keep Working', copy: 'Pages stay fast, easy to update, and ready for the next feature, not only for launch day.' },
]

const LOGOS = [
  { name: 'GoDaddy', href: 'https://www.godaddy.com/', icon: 'godaddy', color: '#1BDBDB' },
  { name: 'Google', href: 'https://www.google.com/', icon: 'google', color: '#4285F4' },
  { name: 'Bing', href: 'https://www.bing.com/', icon: 'microsoftbing', color: '#008373' },
  { name: 'WordPress', href: 'https://wordpress.org/', icon: 'wordpress', color: '#21759B' },
  { name: 'Shopify', href: 'https://www.shopify.com/', icon: 'shopify', color: '#96BF48' },
  { name: 'WooCommerce', href: 'https://woocommerce.com/', icon: 'woocommerce', color: '#7F54B3' },
  { name: 'Wix', href: 'https://www.wix.com/', icon: 'wix', color: '#0C6EFC' },
  { name: 'Squarespace', href: 'https://www.squarespace.com/', icon: 'squarespace', color: '#222222' },
  { name: 'Webflow', href: 'https://webflow.com/', icon: 'webflow', color: '#4353FF' },
  { name: 'AWS', href: 'https://aws.amazon.com/', icon: 'amazonaws', color: '#FF9900' },
  { name: 'Cloudflare', href: 'https://www.cloudflare.com/', icon: 'cloudflare', color: '#F38020' },
  { name: 'OpenAI', href: 'https://openai.com/', icon: 'openai', color: '#10A37F' },
]

const RECOGNITION = [
  { quote: 'San Diego web design company listed for local businesses.', source: 'Expertise', href: 'https://www.expertise.com/business/web-design/california/san-diego' },
  { quote: 'Agency profile for websites, apps, and digital work.', source: 'DesignRush', href: 'https://www.designrush.com/agency/profile/zeorbit' },
  { quote: 'Reviewed software and web company profile.', source: 'GoodFirms', href: 'https://www.goodfirms.co/company/zeorbit' },
]

export function HomeHero() {
  useEffect(() => {
    const onScroll = () => {
      document.body.classList.toggle('zh-hero-top', window.scrollY < 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.body.classList.remove('zh-hero-top')
    }
  }, [])

  return (
    <section className="zh-hero" aria-label="Introduction">
      <div className="zh-mobile-home">
        <div className="zh-m-hero zh-m-plain">
          <p className="zh-m-place">Your digital growth partner</p>
          <h1>
            Crafted websites.
            <br />
            Flawless apps.
            <br />
            <span>Real results.</span>
          </h1>
          <p className="zh-m-lead">
            Websites, apps, SEO, and custom AI systems for businesses that want a clear next step.
          </p>
          <div className="zh-m-actions">
            <a className="zh-m-cta" href={`tel:${SITE_CONTACT.phoneTel}`}>
              <Phone size={18} color="#fff" />
              Call {SITE_CONTACT.phone}
            </a>
            <Link className="zh-m-cta zh-m-project" to="/contact#contact">
              Start a Project <ArrowRight size={16} />
            </Link>
          </div>
          <div className="zh-m-shot-wrap">
            <span className="zh-m-shot-glow" aria-hidden="true" />
            <img
              className="zh-m-shot"
              src="/showcase/digital-services-devices.webp"
              alt="Laptop and phone showing a website and an app"
            />
          </div>
        </div>
        <div className="zh-m-tiles" aria-label="Services">
          {MOBILE_STRIP.map(([label, Icon]) => (
            <span key={label}>
              <Icon size={18} strokeWidth={1.8} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="zh-shell zh-hero-grid">
        <div>
          <p className="zh-eyebrow">Your digital growth partner</p>
          <h1>
            Crafted Websites.
            <br />
            Flawless Mobile Apps.
            <br />
            <span>Exceptional Results.</span>
          </h1>
          <p className="zh-lead">
            We help businesses grow with modern websites, mobile applications, SEO, and custom AI
            systems — built for today and ready for tomorrow.
          </p>
          <div className="zh-actions">
            <a className="zh-btn zh-btn-start" href={`tel:${SITE_CONTACT.phoneTel}`}>
              <Phone size={18} color="#e11d48" fill="#e11d48" />
              Call {SITE_CONTACT.phone}
            </a>
            <Link className="zh-btn zh-btn-ghost" to="/contact#contact">
              Start a Project
            </Link>
          </div>
        </div>
        <img
          className="zh-hero-photo"
          src="/showcase/digital-services-devices.webp"
          alt="Laptop, phone, and tablet showing websites, apps, and an online store"
        />
      </div>
    </section>
  )
}

export function HomeServices() {
  const scroller = useRef(null)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)

  const sync = () => {
    const el = scroller.current
    if (!el) return
    setAtStart(el.scrollLeft < 8)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8)
  }

  useEffect(() => {
    sync()
    const el = scroller.current
    if (!el) return undefined
    const onResize = () => sync()
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const move = (dir) => {
    const el = scroller.current
    if (!el) return
    const card = el.querySelector('.cz-selected-card')
    const step = card ? card.getBoundingClientRect().width + 16 : 360
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }

  return (
    <section className="cz-selected zh-services-showcase" aria-label="Our services">
      <div className="cz-selected-head">
        <div>
          <p>Our services</p>
          <h2>
            Everything you need<br />
            <span>to build &amp; grow</span>
          </h2>
        </div>
        <p className="cz-selected-lead">
          Websites, mobile apps, SEO, and custom AI systems — scroll to explore all seven offerings.
        </p>
        <div className="cz-selected-nav">
          <button type="button" aria-label="Previous services" disabled={atStart} onClick={() => move(-1)}>←</button>
          <button type="button" className="is-next" aria-label="Next services" disabled={atEnd} onClick={() => move(1)}>→</button>
          <Link to="/website-designing">Explore all services <ArrowRight size={16} /></Link>
        </div>
      </div>
      <div className="cz-selected-row" ref={scroller} onScroll={sync}>
        {SERVICE_CARDS.map((item) => (
          <article key={item.num} className={`cz-selected-card is-${item.tone}`}>
            <span className="cz-selected-num">{item.num}</span>
            <h3>{item.title}</h3>
            <p>{item.copy}</p>
            <Link to={item.href}>View case study <ArrowRight size={15} /></Link>
            <img src={item.image} alt="" loading="lazy" decoding="async" />
            <ul>
              {item.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  )
}

export function HomeLogos() {
  const loop = [...LOGOS, ...LOGOS]
  return (
    <section className="zh-logos" aria-label="Platforms we work with">
      <div className="zh-logo-track">
        {loop.map((logo, index) => (
          <a key={`${logo.name}-${index}`} href={logo.href} target="_blank" rel="noreferrer">
            <img src={`/icons/brands/${logo.icon}.svg`} alt="" width="16" height="16" />
            <span>{logo.name}</span>
          </a>
        ))}
      </div>
    </section>
  )
}

export function HomeWork() {
  return (
    <section className="zh-work" aria-label="Featured work">
      <div className="zh-shell zh-work-layout">
        <div>
          <p className="zh-kicker">Featured work</p>
          <h2>Real Projects.<br />Real Results.</h2>
          <p className="zh-lead">We take pride in delivering high-quality digital solutions that help our clients succeed.<br />Here are a few examples of our recent work.</p>
          <Link className="zh-btn" to="/portfolio">View Our Portfolio <ArrowRight size={16} /></Link>
        </div>
        <div className="zh-work-grid">
          {WORK.map((item) => (
            <article key={item.title} className="zh-work-card">
              <img src={item.image} alt="" />
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
              <Link to={item.to}>Learn more <ArrowRight size={14} /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export function HomeWhy() {
  const videoRef = useRef(null)
  useEffect(() => {
    const el = videoRef.current
    if (!el) return undefined
    el.muted = true
    el.defaultMuted = true
    el.playsInline = true
    el.setAttribute('muted', '')
    el.setAttribute('playsinline', '')
    const play = () => {
      const run = el.play()
      if (run && typeof run.catch === 'function') run.catch(() => {})
    }
    play()
    el.addEventListener('loadeddata', play)
    el.addEventListener('canplay', play)
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) play()
    }, { threshold: 0.35 })
    observer.observe(el)
    return () => {
      observer.disconnect()
      el.removeEventListener('loadeddata', play)
      el.removeEventListener('canplay', play)
    }
  }, [])
  return (
    <section className="zh-why" aria-label="Why ZeOrbit">
      <div className="zh-shell zh-why-band">
        <div className="zh-why-copy">
          <p className="zh-kicker">Why ZeOrbit</p>
          <h2>A Partner You Can Trust.</h2>
          <p className="zh-why-line">We believe in clear communication, transparent scope, and long-term partnerships. Your success is our success.</p>
          <ul className="zh-why-pills">
            <li><Shield size={18} strokeWidth={1.8} aria-hidden /><span><strong>21+ Years</strong>of Experience</span></li>
            <li><Star size={18} strokeWidth={1.8} aria-hidden /><span><strong>Award-Winning</strong>& A+ Rated</span></li>
            <li><MapPin size={18} strokeWidth={1.8} aria-hidden /><span><strong>Local to San Diego</strong>US-Wide Service</span></li>
            <li><Users size={18} strokeWidth={1.8} aria-hidden /><span><strong>Dedicated</strong>Expert Team</span></li>
          </ul>
        </div>
        <div className="zh-why-photo">
          <video
            ref={videoRef}
            src="/videos/hero-agency.mp4"
            poster="/videos/hero-agency-poster.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label="ZeOrbit banner video"
          />
        </div>
      </div>
    </section>
  )
}

export function HomeRecognition() {
  return (
    <section className="zh-recog" aria-label="Recognition">
      <div className="zh-shell">
        <h2>Recognition</h2>
        <p>Profiles and listings for ZeOrbit’s website, app, and digital marketing work.</p>
        <div className="zh-recog-grid">
          {RECOGNITION.map((item) => (
            <a key={item.source} href={item.href} target="_blank" rel="noreferrer">
              <strong>{item.source}</strong>
              <span>{item.quote}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
