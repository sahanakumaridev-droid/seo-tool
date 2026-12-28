import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import SocialBrandIcon from './SocialBrandIcon'
import { SITE_CONTACT } from '../data/revampContent'
import { goToHomepageTop } from '../utils/goHome'

const WEBSITES = [
  { label: 'Custom Websites', to: '/website-designing#business' },
  { label: 'WordPress Web Design', to: '/wordpress-website-design' },
  { label: 'Shopify & Ecommerce', to: '/website-designing#ecommerce' },
  { label: 'Landing Pages', to: '/website-designing#landing' },
  { label: 'Website Redesign', to: '/website-designing#redesign' },
  { label: 'UI / UX Design', to: '/website-designing#ux' },
  { label: 'Care & Maintenance', to: '/master-care' },
]

const APPS = [
  { label: 'iOS & Android', to: '/mobile-apps#native' },
  { label: 'Cross-Platform', to: '/mobile-apps#cross' },
  { label: 'App Timeline', to: '/mobile-apps#timeline' },
  { label: 'Mobile UX / UI', to: '/mobile-apps#ux' },
]

const GROWTH = [
  { label: 'Technical SEO', to: '/seo-ppc#seo' },
  { label: 'Local SEO', to: '/seo-ppc#local' },
  { label: 'Content SEO', to: '/seo-ppc#content' },
  { label: 'Google Ads', to: '/seo-ppc#ads' },
  { label: 'Social Ads', to: '/seo-ppc#social-ads' },
  { label: 'Pricing', to: '/seo-ppc#pricing' },
]

const AI_SYSTEMS = [
  { label: 'Custom AI Systems', to: '/custom-ai-systems' },
  { label: 'AI Agents & Autonomous Agents', to: '/custom-ai-systems/ai-agents' },
  { label: 'Custom AI Development', to: '/custom-ai-systems/custom-ai-development' },
  { label: 'AI Chatbots & Virtual Assistants', to: '/custom-ai-systems/ai-chatbots' },
  { label: 'AI Automation & Workflow Automation', to: '/custom-ai-systems/ai-automation' },
  { label: 'Generative AI Solutions', to: '/custom-ai-systems/generative-ai' },
  { label: 'Large Language Models (LLM)', to: '/custom-ai-systems/llm-solutions' },
  { label: 'Retrieval-Augmented Generation (RAG)', to: '/custom-ai-systems/rag' },
  { label: 'AI-Powered Business Applications', to: '/custom-ai-systems/ai-business-apps' },
  { label: 'AI Integration & API Development', to: '/custom-ai-systems/ai-integration' },
  { label: 'AI Data Analytics & Intelligence', to: '/custom-ai-systems/ai-analytics' },
  { label: 'Enterprise AI Solutions', to: '/custom-ai-systems/enterprise-ai' },
  { label: 'AI Consulting & Strategy', to: '/custom-ai-systems/ai-consulting' },
  { label: 'Microsoft 365', to: '/microsoft-365' },
]

const QUICK = [
  { label: 'San Diego Web Design Services', to: '/areas/san-diego' },
  { label: 'Custom Website Design', to: '/website-designing' },
  { label: 'SEO & Local Marketing', to: '/seo-ppc' },
  { label: 'E-Commerce Website Solutions', to: '/website-designing#ecommerce' },
  { label: 'Website Maintenance & Support', to: '/master-care' },
  { label: 'Best San Diego Web Design Company', to: '/web-designer-near-me' },
  { label: 'Web Design Agency in San Diego', to: '/areas/san-diego' },
  { label: 'Local Web Design Company Near Me', to: '/web-designer-near-me' },
]

const RESOURCES = [
  { label: 'Industry Insights', to: '/insights' },
  { label: 'Blog', to: '/blogs' },
  { label: 'Portfolio', to: '/portfolio' },
]

const COMPANY = [
  { label: 'About ZeOrbit', to: '/' },
  { label: 'Contact', to: '/contact' },
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: "Let's Talk", to: '/contact' },
]

const AREAS = [
  { label: 'All location pages', to: '/areas' },
  { label: 'San Diego', to: '/areas/san-diego' },
  { label: 'Los Angeles', to: '/areas/los-angeles' },
  { label: 'San Francisco', to: '/areas/san-francisco' },
  { label: 'Orange County', to: '/areas/orange-county' },
  { label: 'El Cajon', to: '/areas/el-cajon' },
  { label: 'Carlsbad', to: '/areas/carlsbad' },
  { label: 'Chula Vista', to: '/areas/chula-vista' },
  { label: 'Oceanside', to: '/areas/oceanside' },
  { label: 'California', to: '/areas/california' },
]

const COLUMNS = [
  { title: 'Areas We Serve', items: AREAS },
  { title: 'Quick Links', items: QUICK },
  { title: 'Websites', items: WEBSITES },
  { title: 'Mobile Apps', items: APPS },
  { title: 'SEO & Ads', items: GROWTH },
  { title: 'Custom AI Systems', items: AI_SYSTEMS },
  { title: 'Resources', items: RESOURCES },
  { title: 'Company', items: COMPANY },
]

function SocialLink({ s }) {
  return (
    <a
      href={s.href}
      target="_blank"
      rel="noreferrer"
      aria-label={s.label}
      className={`zo-host-social is-${s.label.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <SocialBrandIcon label={s.label} />
    </a>
  )
}

export default function SiteFooter() {
  const year = new Date().getFullYear()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const social = SITE_CONTACT.social || []

  return (
    <footer id="about" className="zo-site-footer zo-host-footer">

      {/* SVG wave curve at the very top */}
      <div className="zo-host-footer-wave" aria-hidden>
        <svg viewBox="0 0 1440 56" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M0,32 C240,56 480,8 720,28 C960,48 1200,16 1440,32 L1440,0 L0,0 Z"
            fill="#dbeafe"
          />
        </svg>
      </div>

      {/* Logo + tagline */}
      <div className="zo-host-footer-brand">
        <div className="rv-shell zo-host-footer-brand-inner">
          <Link
            to="/"
            className="zo-host-footer-logo"
            aria-label="ZeOrbit home"
            onClick={(event) => {
              event.preventDefault()
              goToHomepageTop(navigate, pathname)
            }}
          >
            <Logo size={48} />
          </Link>
          <p className="zo-host-footer-tagline">
            Websites, apps, SEO, and custom AI systems for ambitious U.S. brands.
          </p>
          <a className="zo-host-footer-email" href={`mailto:${SITE_CONTACT.email}`}>
            {SITE_CONTACT.email}
          </a>
        </div>
      </div>

      {/* Divider */}
      <div className="zo-host-footer-divider" aria-hidden>
        <div className="rv-shell"><hr /></div>
      </div>

      {/* Link columns */}
      <div className="zo-host-footer-main">
        <div className="rv-shell zo-host-footer-grid">
          {COLUMNS.map((col) => (
            <div key={col.title} className="zo-host-footer-col">
              <h4 className="zo-host-footer-col-heading">
                {col.title}
                <span className="zo-host-footer-col-bar" aria-hidden />
              </h4>
              <ul>
                {col.items.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar: socials left, copyright centre/right */}
      <div className="zo-host-footer-bottom">
        <div className="rv-shell zo-host-footer-bottom-inner">
          <div className="zo-host-footer-socials" role="group" aria-label="Social media">
            {social.map((s) => (
              <SocialLink key={s.label} s={s} />
            ))}
          </div>
          <p className="zo-host-footer-copy">© {year} ZeOrbit. All rights reserved.</p>
          <div className="zo-host-footer-legal-links">
            <Link to="/privacy-policy">Privacy Policy</Link>
            <span aria-hidden>|</span>
            <Link to="/contact">Terms of Service</Link>
          </div>
        </div>
      </div>

    </footer>
  )
}
