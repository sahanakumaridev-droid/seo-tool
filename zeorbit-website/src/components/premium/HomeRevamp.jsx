import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Cog,
  Database,
  Globe,
  Headset,
  Megaphone,
  Phone,
  Rocket,
  Search,
  Shield,
  ShoppingBag,
  Smartphone,
  Star,
  MapPin,
  Users,
} from 'lucide-react'
import { SITE_CONTACT } from '../../data/revampContent'

const HERO_TRUST = [
  { icon: Shield, label: 'Trusted Partner' },
  { icon: Rocket, label: 'Fast Delivery' },
  { icon: Star, label: 'Proven Results' },
]

const HERO_FLOAT_TAGS = [
  { label: 'Websites', Icon: Globe },
  { label: 'Mobile Apps', Icon: Smartphone },
  { label: 'SEO', Icon: Search },
  { label: 'AI Agents', Icon: Bot },
  { label: 'Automation', Icon: Cog },
  { label: 'RAG', Icon: Database },
  { label: 'Google Ads', Icon: Megaphone },
  { label: 'Shopify', Icon: ShoppingBag },
]

const HERO_FEATURES = [
  { icon: Rocket, title: 'Innovative Solutions', copy: 'Stay ahead with cutting-edge tech' },
  { icon: Users, title: 'Expert Team', copy: 'Skilled professionals at your service' },
  { icon: Shield, title: 'Secure & Reliable', copy: 'Your data, our priority' },
  { icon: Headset, title: 'Dedicated Support', copy: 'Always here to help' },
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
    document.body.classList.add('zh-hero-top')
    document.body.classList.remove('zh-hero-light')
    const onScroll = () => {
      document.body.classList.toggle('zh-hero-top', window.scrollY < 64)
      document.body.classList.remove('zh-hero-light')
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.body.classList.remove('zh-hero-light', 'zh-hero-top')
    }
  }, [])

  return (
    <section className="zh-hero zh-hero--premium zh-hero--dark" aria-label="Introduction">
      <div className="zh-hero-bg" aria-hidden="true" />

      <div className="zh-hero-inner">
        <div className="zh-hero-copy">
          <p className="zh-eyebrow">Your Digital Growth Partner</p>
          <h1 className="zh-hero-h1">
            <span className="zh-hero-title-row">
              <img className="zh-hero-ai-mark" src="/showcase/hero-ai-neon.png" alt="AI" />
              <span className="zh-hero-powered">Powered</span>
            </span>
            <span className="zh-hero-line">
              <span className="zh-hero-digital">Digital</span>{' '}
              <span className="zh-hero-h1-accent">Excellence</span>
            </span>
          </h1>
          <p className="zh-lead">
            Websites, Mobile Apps, SEO &amp; More — Built for <span>Tomorrow</span>.
          </p>
          <div className="zh-actions">
            <a className="zh-btn zh-btn-start" href={`tel:${SITE_CONTACT.phoneTel}`}>
              <Phone size={18} color="#fff" fill="#fff" />
              Call {SITE_CONTACT.phone}
            </a>
            <Link className="zh-btn zh-btn-ghost" to="/contact#contact">
              Start a Project <ArrowRight size={16} />
            </Link>
          </div>
          <ul className="zh-hero-trust" aria-label="Trust signals">
            {HERO_TRUST.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon size={16} strokeWidth={2} aria-hidden />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="zh-hero-visual">
          <div className="zh-hero-stage zh-hero-stage--desk">
            <div className="zh-hero-tag-ring" aria-hidden="true">
              {HERO_FLOAT_TAGS.map(({ label, Icon }, index) => (
                <span key={label} className={`zh-hero-tag zh-hero-tag--${index + 1}`}>
                  <Icon size={14} strokeWidth={2.2} aria-hidden />
                  {label}
                </span>
              ))}
            </div>
            <div className="zh-hero-video-frame">
              <video
                className="zh-hero-loop-video"
                src="/videos/hero-ai-loop.mp4"
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                poster="/assets/hero/hero-ai-loop-poster.webp"
                width={854}
                height={480}
                aria-label="AI-powered websites, mobile apps, and SEO"
              />
            </div>
            <span className="zh-hero-glow" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="zh-hero-features" aria-label="Why ZeOrbit">
        {HERO_FEATURES.map(({ icon: Icon, title, copy }) => (
          <article key={title} className="zh-hero-feature">
            <Icon size={22} strokeWidth={1.8} aria-hidden />
            <div>
              <strong>{title}</strong>
              <p>{copy}</p>
            </div>
          </article>
        ))}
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
