import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || '/api'
const api = axios.create({ baseURL: BASE })

export function tokenExpired(token) {
  if (!token) return true
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(part))
    if (!payload.exp) return false
    return payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

export function hasValidSession() {
  try {
    const token = localStorage.getItem('access_token') || localStorage.getItem('mp_token')
    return localStorage.getItem('seo_auth') === 'true' && !!token && !tokenExpired(token)
  } catch {
    return false
  }
}

export function sessionExpired() {
  localStorage.removeItem('seo_auth')
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('mp_token')
  localStorage.removeItem('mp_user')
  sessionStorage.setItem('seo_session_expired', '1')
  if (!window.location.pathname.startsWith('/login')) {
    window.location.assign('/login')
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('mp_token')
  const url = config.url || ''
  const signingIn = url.includes('/users/login') || url.includes('/users/register')
  if (!signingIn && localStorage.getItem('seo_auth') === 'true' && (!token || tokenExpired(token))) {
    sessionExpired()
    return Promise.reject(new Error('Session expired'))
  }
  if (!signingIn && token && tokenExpired(token)) {
    sessionExpired()
    return Promise.reject(new Error('Session expired'))
  }
  if (token && !tokenExpired(token)) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  const workspaceId = localStorage.getItem('seo_workspace_id')
  if (workspaceId) {
    config.headers = config.headers || {}
    config.headers['X-Workspace-Id'] = workspaceId
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    const signingIn = url.includes('/users/login') || url.includes('/users/register')
    if (!signingIn && error.response?.status === 401) sessionExpired()
    return Promise.reject(error)
  },
)

function storeAuthTokens(data) {
  if (data?.access_token) {
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('mp_token', data.access_token)
  }
  if (data?.refresh_token) localStorage.setItem('refresh_token', data.refresh_token)
  if (data?.user) localStorage.setItem('mp_user', JSON.stringify(data.user))
}

export function logoutSession() {
  const token = localStorage.getItem('access_token') || localStorage.getItem('mp_token')
  if (!token) return Promise.resolve()
  const base = String(BASE || '/api').replace(/\/$/, '')
  return fetch(`${base}/users/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: '{}',
    keepalive: true,
  }).catch(() => {})
}

export function clearAuthTokens() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('mp_token')
  localStorage.removeItem('mp_user')
  localStorage.removeItem('seo_auth')
}

export const loginUser = async (email, password) => {
  const res = await api.post('/users/login', { email, password })
  storeAuthTokens(res.data)
  return res
}

export const registerUser = async ({ name, email, password, role = 'client' }) => {
  const res = await api.post('/users/register', { name, email, password, role })
  storeAuthTokens(res.data)
  return res
}

// ── Content ──────────────────────────────────────────────────────
export const generateKeywordBlog = (keyword, button = {}) =>
  api.post('/blog/generate', {
    keyword,
    button_label: button.button_label ?? button.label ?? '',
    button_url: button.button_url ?? button.url ?? '',
    word_count: button.wordCount || 800,
    keyword_length: button.keywordLength || 'short',
    brand: button.brand || 'zeorbit',
  }, { timeout: 600000 })

export const repairKeywordBlog = (body) =>
  api.post('/blog/repair', body, { timeout: 60000 })

export const generateKeywordBlogBatch = ({ keyword, counties, cities, unique = false, brand, button_label, button_url, word_count }) =>
  api.post('/blog/generate-batch', {
    keyword,
    counties,
    cities,
    count: cities.length,
    unique,
    brand: brand || 'zeorbit',
    button_label: button_label || '',
    button_url: button_url || '',
    word_count: word_count || 800,
  }, { timeout: 1800000 })

export const getUsCounties = () => api.get('/locations/us-counties')
export const getCountyCities = (state, county) =>
  api.get('/locations/county-cities', { params: { state, county, limit: 25 } })

export const saveKeywordBlog = (blog, opts = {}) =>
  api.post('/blog/draft', {
    keyword: blog.keyword || blog.primary_keyword || blog.title || blog.slug,
    slug: blog.slug,
    title: blog.title || '',
    seo_title: blog.seo_title,
    meta_description: blog.meta_description,
    content_html: blog.content_html,
    detected_industry: blog.detected_industry,
    city: blog.city || '',
    state: blog.state || '',
    brand: blog._brand || opts.brand || '',
    publish_dest: blog._publish_dest || opts.publish_dest || '',
  })

export const generateBulk = (data) =>
  api.post('/content/generate', data, { timeout: 1800000 })

export const suggestContentBrief = (data) =>
  api.post('/content/suggest-brief', data)

// Keyword + website-driven articles
export const analyzeWebsite = (websiteUrl) =>
  api.post('/content/analyze-website', { website_url: websiteUrl })

export const generateArticles = (data) =>
  api.post('/content/generate-articles', data)

export const generateSingle = (businessType, city, state = 'CA', useAi = false) =>
  api.post('/content/generate/single', null, { params: { business_type: businessType, city, state, use_ai: useAi } })

export const boostPageScores = (block) =>
  api.post('/content/boost-scores', block)

export const correctBlock = (block, correction = '') =>
  api.post('/content/correct', { ...block, correction }, { timeout: 60000 })

export const repairBlockImages = (block) =>
  api.post('/content/repair-images', block, { timeout: 60000 })

export const exportJson = (data) =>
  api.post('/content/export/json', data)

export const exportWordpress = (data) =>
  api.post('/content/export/wordpress', data)

// ── Locations ────────────────────────────────────────────────────
export const getNearbyCities = (baseLocation, numCities) =>
  api.get('/locations/nearby', { params: { base_location: baseLocation, num_cities: numCities } })

export const getSanDiegoCounty = () =>
  api.get('/locations/san-diego-county')

export const searchCities = (q = '', limit = 40) =>
  api.get('/locations/cities', { params: { q, limit } })

export const getCounties = (state = 'CA') =>
  api.get('/locations/counties', { params: { state } })

export const getPlaceCatalog = ({ baseLocation = '', county = '', city = '' } = {}) =>
  api.get('/locations/place-catalog', {
    params: { base_location: baseLocation, county, city },
  })

export const getGeoCountries = () => api.get('/locations/geo/countries')
export const getGeoStates = (country) => api.get('/locations/geo/states', { params: { country } })
export const getGeoCounties = (country, state) => api.get('/locations/geo/counties', { params: { country, state } })
export const getGeoCities = (country, state, county = '') =>
  api.get('/locations/geo/cities', { params: { country, state, county } })
export const getGeoAreas = (country, state, city = '', county = '') =>
  api.get('/locations/geo/areas', { params: { country, state, city, county } })

// ── Keywords ─────────────────────────────────────────────────────
export const getKeywords = (businessType, city, state = 'CA') =>
  api.get('/keywords/generate', { params: { business_type: businessType, city, state } })

export const researchKeywords = (keyword, location = 'US') =>
  api.get('/keywords/research', { params: { keyword, location } })

// ── Site Audit ───────────────────────────────────────────────────
export const runSiteAudit = (url) =>
  api.post('/seo-audit/run', { url }, { timeout: 90000 })

// ── Rankings ─────────────────────────────────────────────────────
export const getRankings = (businessType, baseLocation, website) =>
  api.get('/rankings', { params: { business_type: businessType, base_location: baseLocation, website } })

// ── Competitor Analysis ────────────────────────────────────────────
export const analyzeCompetitor = (competitorUrl, businessType, city) =>
  api.post('/semantic/competitor-analysis', { competitor_url: competitorUrl, business_type: businessType, city })

export const discoverCompetitors = (website, businessType, city) =>
  api.post('/semantic/discover-competitors', { website, business_type: businessType, city })

// ── Pages ────────────────────────────────────────────────────────
export const savePage = (businessType, city, state = 'CA') =>
  api.post('/pages/save', null, { params: { business_type: businessType, city, state } })

export const saveEditedBlock = (block, { businessType = '', applyGlobally = true, siblingSlugs = [], siblingBlocks = [] } = {}) =>
  api.post('/pages/save-block', {
    block,
    business_type: businessType || block?.business_type || '',
    apply_globally: applyGlobally,
    sibling_slugs: siblingSlugs,
    sibling_blocks: siblingBlocks,
  })

export const listPages = (skip = 0, limit = 20) =>
  api.get('/pages/', { params: { skip, limit } })

/** Public blog feed: published /p/{slug} pages + tracked live WordPress URLs */
export const listBlogPosts = (skip = 0, limit = 24) =>
  api.get('/pages/blog', { params: { skip, limit } })

/** Admin: blogs already published on zeorbit.com */
export const listPostedBlogs = (skip = 0, limit = 500) =>
  api.get('/pages/posted-blogs', { params: { skip, limit } })

export const getWriteStats = () => api.get('/pages/write-stats')

export async function downloadMyUrls() {
  const res = await api.get('/pages/export-urls', { responseType: 'blob' })
  const blob = new Blob([res.data], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'zeorbit-urls.txt'
  a.click()
  URL.revokeObjectURL(url)
}

/** Shopify mode: counts for the active workspace store blog (not ZeOrbit GSC). */
export const getShopifyWriteStats = () => api.get('/shopify/write-stats')

export const getShopifyWriteCalendar = (month) =>
  api.get('/shopify/write-calendar', { params: { month }, timeout: 60000 })

export const getWriteCalendar = (month) => api.get('/pages/write-calendar', { params: { month }, timeout: 60000 })
export const getSrinithiTracking = (date, month, member = 'srinithi') =>
  api.get('/tracking/srinithi', { params: { date_value: date || '', month: month || '', member }, timeout: 60000 })

export const bulkUpdatePublishedContent = (data) =>
  api.post('/pages/bulk-content', data, { timeout: 120000 })

export const getPage = (slug) =>
  api.get(`/pages/${encodeURIComponent(slug)}`)

/** Published SEO/WordPress URLs for Google Ads final URL picker */
export const listLandingPagesForAds = (skip = 0, limit = 50) =>
  api.get('/pages/landing-pages', { params: { skip, limit } })

export const deletePage = (slug) =>
  api.delete(`/pages/${slug}`)

// ── WordPress ────────────────────────────────────────────────────
export const publishToWordPress = (seoBlock, wpConfig) =>
  api.post('/wordpress/publish', { seo_block: seoBlock, wp_config: wpConfig })

export const publishBulkToWordPress = (pages, wpConfig) =>
  api.post('/wordpress/publish/bulk', { pages, wp_config: wpConfig })

export const getGbpStatus = () => api.get('/gbp/status')
export const getGbpConfig = () => api.get('/gbp/config')
export const saveGbpConfig = (body) => api.put('/gbp/config', body)
export const testGbpConnection = () => api.post('/gbp/test', {})
export const suggestGbpPost = (body) => api.post('/gbp/suggest', body)
export const publishGbpPost = (body) => api.post('/gbp/post', body)

export const listWorkspaces = () => api.get('/workspaces')
export const getWorkspace = (id) => api.get(`/workspaces/${id}`)
export const updateWorkspace = (id, body) => api.patch(`/workspaces/${id}`, body)
export const beginShopifyOAuth = (workspaceId) => api.post('/shopify/oauth/begin', null, { params: { workspace_id: workspaceId } })
export const shopifyOAuthRedirectHelp = () => api.get('/shopify/oauth/redirect-setup')

export const publishToShopify = (seoBlock) =>
  api.post('/shopify/publish', seoBlock, { timeout: 60000 })

export const publishBulkToShopify = (pages) =>
  api.post('/shopify/publish/bulk', pages, { timeout: 120000 })

export const getPublishServers = () => api.get('/publish-config')
export const savePublishServers = (body) => api.put('/publish-config', body, { timeout: 30000 })
export const testPublishServers = () => api.post('/publish-config/test', {}, { timeout: 30000 })

export const listNewsFeeds = () => api.get('/news/admin/feeds')
export const addNewsFeed = (body) => api.post('/news/admin/feeds', body)
export const updateNewsFeed = (id, body) => api.put(`/news/admin/feeds/${id}`, body)
export const syncNews = () => api.post('/news/admin/sync', {}, { timeout: 120000 })
export const syncNewsFeed = (id) => api.post(`/news/admin/feeds/${id}/sync`, {}, { timeout: 60000 })
export const listNewsArticles = () => api.get('/news/admin/articles')
export const hideNewsArticle = (id) => api.post(`/news/admin/articles/${id}/hide`)

// ── Publish to ZeOrbit (public page → appears on ZeOrbit blog) ───
export const ZEORBIT_SITE_URL =
  import.meta.env.VITE_ZEORBIT_SITE_URL || 'https://zeorbit.com'

export const zeorbitBlogUrl = () => `${ZEORBIT_SITE_URL.replace(/\/$/, '')}/blog`

/** Live article URL on zeorbit.com — keyword-city path, never /p/ or the SEO-tool host. */
export function zeorbitArticleUrl(slugOrUrl) {
  const base = ZEORBIT_SITE_URL.replace(/\/$/, '')
  if (!slugOrUrl) return zeorbitBlogUrl()
  let path = ''
  if (/^https?:\/\//i.test(slugOrUrl)) {
    try { path = new URL(slugOrUrl).pathname } catch { return zeorbitBlogUrl() }
  } else {
    path = slugOrUrl.startsWith('/') ? slugOrUrl : `/${slugOrUrl}`
  }
  path = path.replace(/\/$/, '')
  if (path.startsWith('/p/')) path = `/${path.slice(3)}`
  if (path && path !== '/' && path !== '/blog') return `${base}${path}`
  return zeorbitBlogUrl()
}

export const publishToWeb = (seoBlock, extra = {}, { bulk = false, approve = true } = {}) =>
  api.post('/pages/publish-web', { ...seoBlock, ...extra }, { params: { ...(bulk ? { bulk: 1 } : {}), ...(approve ? { approve: 1 } : {}) } })

export const publishAllToWeb = (pages) =>
  api.post('/pages/publish-web/bulk', pages, { params: { approve: 1 } })

export const refreshPublishedSitemaps = () =>
  api.post('/pages/refresh-sitemaps')

// ── Jobs (async bulk operations) ─────────────────────────────────
export const startBulkGenerateJob = (data) =>
  api.post('/jobs/generate', data)

export const getJob = (jobId) =>
  api.get(`/jobs/${jobId}`)

export const startBulkPublishJob = (pages, wpConfig) =>
  api.post('/jobs/publish', { pages, wp_config: wpConfig })

export const getJobStatus = (jobId) =>
  api.get(`/jobs/${jobId}`)

// ── Social Media ─────────────────────────────────────────────────
export const shareToSocial = (data) =>
  api.post('/social/share', data)

export const getSocialPlatforms = () =>
  api.get('/social/platforms')

// ── Google Ads ───────────────────────────────────────────────────
export const getGoogleAdsStatus = () =>
  api.get('/google-ads/status')

export const getGoogleLiveStatus = () =>
  api.get('/google/live-status')

export const createGoogleAdsCampaign = (data) =>
  api.post('/google-ads/create-campaign', data)

export const launchGoogleAdsCampaign = (data) =>
  api.post('/google-ads/launch', data)

export const listGoogleAdsCampaigns = (limit = 50) =>
  api.get('/google-ads/campaigns', { params: { limit } })

export const setGoogleAdsCampaignStatus = (campaign_id, enable = true) =>
  api.post('/google-ads/campaigns/status', { campaign_id, enable })

export const suggestGoogleAdsCopy = (data) =>
  api.post('/google-ads/suggest', data)

// ── Google Search Automation (sitemap + Search Console) ───────────
export const getSeoIndexingStatus = () =>
  api.get('/seo-indexing/status')

export const getIndexAutomation = () =>
  api.get('/seo-indexing/automation')

export const runIndexAutomation = () =>
  api.post('/seo-indexing/automation/run', null, { timeout: 180000 })

export const getHumanTen = () =>
  api.get('/seo-indexing/human-10')

export const markHumanRequested = (url) =>
  api.post('/seo-indexing/human-10/requested', { url })

export const markHumanBing = (done = true) =>
  api.post('/seo-indexing/human-10/bing', { done })

export const getGscConnection = () =>
  api.get('/seo-indexing/gsc')

export const getGscPerformance = (daysOrParams = 28) => {
  const params = typeof daysOrParams === 'number' ? { days: daysOrParams } : (daysOrParams || {})
  return api.get('/seo-indexing/performance', { params, timeout: 60000 })
}

export const getSeoIndexingSetup = () =>
  api.get('/seo-indexing/setup')

export const pushAllSeoIndexing = () =>
  api.post('/seo-indexing/push-all', null, { timeout: 120000 })

export const refreshSeoIndexing = (id) =>
  api.post('/seo-indexing/refresh', null, { params: id ? { id } : {}, timeout: 90000 })

export const inspectSeoIndexingUrl = (data) =>
  api.post('/seo-indexing/inspect', data)

export const requestSeoIndex = (data) =>
  api.post('/seo-indexing/request-index', data)

export const notifyBingIndexing = () =>
  api.post('/seo-indexing/notify-bing', null, { timeout: 60000 })

export const getSeoSitemaps = () =>
  api.get('/seo-indexing/sitemaps')

export const submitSeoSitemaps = () =>
  api.post('/seo-indexing/submit-sitemaps', null, { timeout: 60000 })

// ── Leads ────────────────────────────────────────────────────────
export const getLeads = (params = {}) =>
  api.get('/leads/', { params })

export const createLead = (data) =>
  api.post('/leads/', data)

export const updateLeadStatus = (leadId, status) =>
  api.patch(`/leads/${leadId}/status`, null, { params: { status } })

export const deleteLead = (leadId) =>
  api.delete(`/leads/${leadId}`)

export const getLeadStats = () =>
  api.get('/leads/stats')

export const getLeadVisitors = (params = {}) =>
  api.get('/leads/visitors', { params })

export const sendLeadMessage = (leadId, data) =>
  api.post(`/leads/${leadId}/message`, data)

export const prospectLeads = (data) =>
  api.post('/leads/prospect', data)

export const searchProspects = (data) =>
  api.post('/prospects/search', data, { timeout: 90000 })

export const getProspects = (params = {}) =>
  api.get('/prospects/', { params })

export const deleteProspect = (id) =>
  api.delete(`/prospects/${id}`)

// ── Marketplace ───────────────────────────────────────────────────────────────
const mpHeaders = () => {
  const token = localStorage.getItem('mp_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Auth
export const mpRegister = (data) =>
  api.post('/users/register', data)

export const mpLogin = (data) =>
  api.post('/users/login', data)

export const mpGetMe = () =>
  api.get('/users/me', { headers: mpHeaders() })

export const mpUpdateMe = (data) =>
  api.patch('/users/me', data, { headers: mpHeaders() })

export const mpGetProfessionals = (params = {}) =>
  api.get('/users/professionals', { params })

// Service Requests
export const mpCreateRequest = (data) =>
  api.post('/marketplace/requests', data, { headers: mpHeaders() })

export const mpListRequests = (params = {}) =>
  api.get('/marketplace/requests', { params })

export const mpMyRequests = () =>
  api.get('/marketplace/requests/my', { headers: mpHeaders() })

export const mpGetRequest = (id) =>
  api.get(`/marketplace/requests/${id}`)

export const mpUpdateRequestStatus = (id, status) =>
  api.patch(`/marketplace/requests/${id}/status`, null, { params: { new_status: status }, headers: mpHeaders() })

// Quotes
export const mpSubmitQuote = (data) =>
  api.post('/marketplace/quotes', data, { headers: mpHeaders() })

export const mpGetQuotes = (requestId) =>
  api.get(`/marketplace/quotes/request/${requestId}`, { headers: mpHeaders() })

export const mpAcceptQuote = (quoteId) =>
  api.patch(`/marketplace/quotes/${quoteId}/accept`, {}, { headers: mpHeaders() })

// Messages
export const mpSendMessage = (data) =>
  api.post('/marketplace/messages', data, { headers: mpHeaders() })

export const mpGetInbox = () =>
  api.get('/marketplace/messages/inbox', { headers: mpHeaders() })

export const mpMarkRead = (msgId) =>
  api.patch(`/marketplace/messages/${msgId}/read`, {}, { headers: mpHeaders() })

// Reviews
export const mpCreateReview = (data) =>
  api.post('/marketplace/reviews', data, { headers: mpHeaders() })

export const mpGetReviews = (professionalId) =>
  api.get(`/marketplace/reviews/professional/${professionalId}`)

// Credits
export const mpGetPackages = () =>
  api.get('/marketplace/credits/packages')

export const mpPurchaseCredits = (packageId) =>
  api.post('/marketplace/credits/purchase', { package_id: packageId }, { headers: mpHeaders() })

export const mpGetBalance = () =>
  api.get('/marketplace/credits/balance', { headers: mpHeaders() })

export const mpCreditHistory = () =>
  api.get('/marketplace/credits/history', { headers: mpHeaders() })

// Admin
export const mpAdminStats = () =>
  api.get('/marketplace/admin/stats', { headers: mpHeaders() })

export const mpAdminUsers = (params = {}) =>
  api.get('/marketplace/admin/users', { params, headers: mpHeaders() })

export const mpVerifyUser = (userId) =>
  api.patch(`/marketplace/admin/users/${userId}/verify`, {}, { headers: mpHeaders() })

export const analyzeTop3 = (website, keyword) =>
  api.post('/top3/analyze', { website, keyword }, { timeout: 90000 })

export const inspectTop3Gsc = (url) =>
  api.post('/top3/gsc-inspect', { url }, { timeout: 45000 })
