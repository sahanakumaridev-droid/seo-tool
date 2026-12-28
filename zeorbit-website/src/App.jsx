import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import ScrollToTop from './components/ScrollToTop'
import PageJump from './components/PageJump'
import RouteMeta from './components/RouteMeta'
import VisitBeacon from './components/VisitBeacon'
import IdentifyGate from './components/IdentifyGate'
import PageTranslator from './i18n/PageTranslator'
import LandingPage from './pages/LandingPage'
import NotFoundPage from './pages/NotFoundPage'
import KeywordLandingPage from './pages/KeywordLandingPage'
import { SAN_DIEGO_PATHS } from './data/sanDiegoPages'
import ServicePage from './pages/ServicePage'
import WebsiteDesignPage from './pages/WebsiteDesignPage'

const SiteDock = lazy(() => import('./components/SiteDock'))
const SiteChat = lazy(() => import('./components/SiteChat'))
const WebDesignerNearMePage = lazy(() => import('./pages/WebDesignerNearMePage'))
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'))
const BlogPage = lazy(() => import('./pages/BlogPage'))
const IndustryInsightsPage = lazy(() => import('./pages/IndustryInsightsPage'))
const IndustryInsightArticlePage = lazy(() =>
  import('./pages/IndustryInsightsPage').then((mod) => ({ default: mod.IndustryInsightArticlePage })),
)
const CustomAiSystemsPage = lazy(() => import('./pages/CustomAiSystemsPage'))
const AiServiceDetailPage = lazy(() => import('./pages/AiServiceDetailPage'))
const LeadAdminPage = lazy(() => import('./pages/LeadAdminPage'))
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'))
const Microsoft365Page = lazy(() => import('./pages/Microsoft365Page'))
const WordPressPage = lazy(() => import('./pages/WordPressPage'))
const MasterCarePage = lazy(() => import('./pages/MasterCarePage'))
const IndustriesPage = lazy(() => import('./pages/IndustriesPage'))
const IndustryDetailPage = lazy(() => import('./pages/IndustryDetailPage'))
const AreasPage = lazy(() => import('./pages/AreasPage'))
const SanDiegoServicePage = lazy(() => import('./pages/SanDiegoServicePage'))

function DelayedChrome() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 800)
    return () => window.clearTimeout(id)
  }, [])
  if (!ready) return null
  return (
    <Suspense fallback={null}>
      <SiteDock />
      <SiteChat />
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <PageJump />
      <RouteMeta />
      <VisitBeacon />
      <IdentifyGate />
      <PageTranslator />
      <DelayedChrome />
      <Suspense fallback={<div style={{ padding: 32 }}>Loading ZeOrbit…</div>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/blog" element={<Navigate to="/blogs" replace />} />
          <Route path="/blogs" element={<BlogPage />} />
          <Route path="/news" element={<Navigate to="/insights" replace />} />
          <Route path="/insights" element={<IndustryInsightsPage />} />
          <Route path="/insights/:slug" element={<IndustryInsightArticlePage />} />
          <Route path="/industries" element={<Suspense fallback={null}><IndustriesPage /></Suspense>} />
          <Route path="/website-designing" element={<WebsiteDesignPage />} />
          <Route path="/web-designer-near-me" element={<WebDesignerNearMePage />} />
          {SAN_DIEGO_PATHS.map((path) => (
            <Route key={path} path={path} element={<SanDiegoServicePage />} />
          ))}
          <Route path="/mobile-apps" element={<ServicePage slug="mobile-apps" />} />
          <Route path="/custom-software" element={<Navigate to="/custom-ai-systems" replace />} />
          <Route path="/custom-ai-systems" element={<CustomAiSystemsPage />} />
          <Route path="/custom-ai-systems/:slug" element={<AiServiceDetailPage />} />
          <Route path="/ops/leads" element={<LeadAdminPage />} />
          <Route path="/microsoft-365" element={<Suspense fallback={null}><Microsoft365Page /></Suspense>} />
          <Route path="/wordpress" element={<Navigate to="/wordpress-website-design" replace />} />
          <Route path="/wordpress-website-design" element={<Suspense fallback={null}><WordPressPage /></Suspense>} />
          <Route path="/master-care" element={<Suspense fallback={null}><MasterCarePage /></Suspense>} />
          <Route path="/seo-ppc" element={<ServicePage slug="seo-ppc" />} />
          <Route path="/contact" element={<ServicePage slug="contact" />} />
          <Route path="/industries/:slug" element={<IndustryDetailPage />} />
          <Route path="/areas" element={<AreasPage />} />
          <Route path="/areas/:slug" element={<AreasPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/revamp-preview" element={<LandingPage />} />
          <Route path="/:keywordSlug" element={<KeywordLandingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
