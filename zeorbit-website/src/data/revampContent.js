export const SITE_CONTACT = {
  email: 'info@zeorbit.com',
  phone: '(619) 724-9517',
  phoneTel: '+16197249517',
  address: {
    line1: '4231 Balboa Avenue, Suite 1340',
    line2: 'San Diego, CA 92117',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=4231+Balboa+Avenue+Suite+1340+San+Diego+CA+92117',
    streetEmbed:
      'https://maps.google.com/maps?q=4231+Balboa+Avenue+Suite+1340,+San+Diego,+CA+92117&z=16&output=embed',
  },
  /** Additional studios (must differ from `address` — contact page dedupes by maps URL). */
  offices: [],
  social: [
    { label: 'Facebook', href: 'https://www.facebook.com/zeorbit.web.designers.mobileapp.developers' },
    { label: 'Instagram', href: 'https://www.instagram.com/zeorbit/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/zeorbit/' },
    { label: 'YouTube', href: 'https://www.youtube.com/@ZeOrbit-Firm' },
    { label: 'X', href: 'https://x.com/orbit_ze' },
    { label: 'Pinterest', href: 'https://www.pinterest.com/zeorbitsd/' },
    { label: 'Behance', href: 'https://www.behance.net/zeorbitappdev' },
    { label: 'Apple Maps', href: 'https://maps.apple/p/VA-_LREgJ5PzDV' },
    { label: 'Google Maps', href: 'https://maps.app.goo.gl/teVefHUc3yycwkcA7' },
    { label: 'Yelp', href: 'https://www.yelp.com/biz/zeorbit-san-diego-2' },
  ],
  google: {
    placeId: 'ChIJpd4HFaVZ2YARFUApQxHkD30',
    reviewsUrl: 'https://maps.app.goo.gl/teVefHUc3yycwkcA7',
    writeReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJpd4HFaVZ2YARFUApQxHkD30',
    rating: '5.0',
    reviewCount: 41,
    businessName: 'ZeOrbit - Website Designer & Mobile App Development',
  },
}

/** Primary nav — unique destinations only (no duplicate child links). */
export const PRIMARY_NAV = [
  { label: 'Home', href: '/' },
  {
    label: 'Websites',
    href: '/website-designing',
    children: [
      { label: 'Custom Websites', href: '/website-designing#business' },
      { label: 'Shopify & Ecommerce', href: '/website-designing#ecommerce' },
      { label: 'Landing Pages', href: '/website-designing#landing' },
      { label: 'Website Redesign', href: '/website-designing#redesign' },
      { label: 'WordPress', href: '/website-designing#wordpress' },
      { label: 'UI / UX Design', href: '/website-designing#ux' },
      { label: 'Care & Maintenance', href: '/master-care' },
    ],
  },
  {
    label: 'Mobile Apps',
    href: '/mobile-apps',
    children: [
      { label: 'iOS & Android', href: '/mobile-apps#native' },
      { label: 'Cross-Platform', href: '/mobile-apps#cross' },
      { label: 'App Timeline', href: '/mobile-apps#timeline' },
      { label: 'Mobile UX / UI', href: '/mobile-apps#ux' },
    ],
  },
  {
    label: 'SEO & Ads',
    href: '/seo-ppc',
    children: [
      { label: 'Technical SEO', href: '/seo-ppc#seo' },
      { label: 'Local SEO', href: '/seo-ppc#local' },
      { label: 'Content SEO', href: '/seo-ppc#content' },
      { label: 'Google Ads', href: '/seo-ppc#ads' },
      { label: 'Social Ads', href: '/seo-ppc#social-ads' },
      { label: 'Blog & Insights', href: '/seo-ppc#blog' },
      { label: 'Pricing', href: '/seo-ppc#pricing' },
    ],
  },
  {
    label: 'Custom AI Systems',
    href: '/custom-ai-systems',
    children: [
      { label: 'AI Agents & Autonomous Agents', href: '/custom-ai-systems/ai-agents' },
      { label: 'Custom AI Development', href: '/custom-ai-systems/custom-ai-development' },
      { label: 'AI Chatbots & Virtual Assistants', href: '/custom-ai-systems/ai-chatbots' },
      { label: 'AI Automation & Workflow Automation', href: '/custom-ai-systems/ai-automation' },
      { label: 'Generative AI Solutions', href: '/custom-ai-systems/generative-ai' },
      { label: 'Large Language Models (LLM)', href: '/custom-ai-systems/llm-solutions' },
      { label: 'Retrieval-Augmented Generation (RAG)', href: '/custom-ai-systems/rag' },
      { label: 'AI-Powered Business Applications', href: '/custom-ai-systems/ai-business-apps' },
      { label: 'AI Integration & API Development', href: '/custom-ai-systems/ai-integration' },
      { label: 'AI Data Analytics & Intelligence', href: '/custom-ai-systems/ai-analytics' },
      { label: 'Enterprise AI Solutions', href: '/custom-ai-systems/enterprise-ai' },
      { label: 'AI Consulting & Strategy', href: '/custom-ai-systems/ai-consulting' },
    ],
  },
  { label: 'Industry Insights', href: '/insights' },
  { label: 'Industries', href: '/industries' },
  { label: 'Portfolio', href: '/portfolio' },
  { label: 'Contact', href: '/contact' },
]

export const TRUST_ITEMS = [
  {
    title: 'Website platforms that fit',
    copy: 'WordPress, Shopify, Wix, and Squarespace — built clean, fast, and ready to convert.',
  },
  {
    title: 'Apps for iOS and Android',
    copy: 'Store-ready mobile products with clear UX and solid backends.',
  },
  {
    title: 'Design that converts',
    copy: 'UX and UI focused on one job: get the visitor to take the next step.',
  },
  {
    title: 'Growth after launch',
    copy: 'SEO, GEO, PPC, and Google Ads when you are ready to scale traffic.',
  },
]

export const STATS = [
  { value: 'Websites', label: 'WordPress · Shopify · Wix · Squarespace' },
  { value: 'Mobile', label: 'iOS · Android' },
  { value: 'Global', label: 'Serving clients worldwide' },
  { value: 'Growth', label: 'SEO · GEO · PPC · Ads' },
]

/** Homepage pillars — website + mobile first, growth later */
export const SERVICES = [
  {
    title: 'Website Development',
    description:
      'Custom sites on WordPress, Shopify, Wix, and Squarespace — designed to look sharp and turn visitors into leads.',
    tags: ['WordPress', 'Shopify', 'Wix', 'Squarespace'],
    art: 'website',
    image: '/service-website.jpg',
    href: '/website-designing',
  },
  {
    title: 'Mobile App Development',
    description:
      'iOS and Android apps built for real users — from first screen to App Store and Google Play.',
    tags: ['iOS', 'Android'],
    art: 'app',
    image: '/service-app.jpg',
    href: '/mobile-apps',
  },
  {
    title: 'UX & UI Design',
    description:
      'Clear layouts, strong hierarchy, and interfaces that make the next action obvious.',
    tags: ['UX', 'UI', 'Prototyping'],
    art: 'website',
    image: '/path-website.jpg',
    href: '/website-designing',
  },
  {
    title: 'SEO, GEO & PPC',
    description:
      'Get found on Google and grow with search, local visibility, and paid campaigns.',
    tags: ['SEO', 'GEO', 'PPC', 'Google Ads'],
    art: 'seo',
    image: '/service-seo.jpg',
    href: '/seo-ppc',
  },
  {
    title: 'Ecommerce Stores',
    description:
      'Shopify and WooCommerce storefronts tuned for speed, catalog clarity, and checkout.',
    tags: ['Shopify', 'WooCommerce'],
    art: 'ecommerce',
    image: '/service-ecommerce.jpg',
    href: '/website-designing',
  },
  {
    title: 'Custom AI Systems',
    description:
      'Agents, assistants, RAG, and workflow automation built around the tools your team already uses.',
    tags: ['Agents', 'RAG', 'Automation', 'LLM'],
    art: 'software',
    image: '/service-software.jpg',
    href: '/custom-ai-systems',
  },
]

export const PLATFORM_ITEMS = [
  { name: 'WordPress', note: 'Flexible sites and blogs' },
  { name: 'Shopify', note: 'Ecommerce that sells' },
  { name: 'Wix', note: 'Fast, polished launches' },
  { name: 'Squarespace', note: 'Design-led brands' },
]

export const AI_SOLUTIONS = [
  'AI Agents',
  'Generative AI',
  'Workflow Automation',
  'RAG',
  'AI Search',
  'ChatGPT Integrations',
  'Claude Integrations',
  'Gemini Integrations',
  'Custom AI Applications',
]

export const PROCESS_STEPS = [
  { id: '01', title: 'Discover', copy: 'Goals, audience, and platform — before a single page is built.' },
  { id: '02', title: 'Design', copy: 'UX and UI that put your offer and next step front and center.' },
  { id: '03', title: 'Build', copy: 'Website or app on the right stack: WordPress, Shopify, Wix, Squarespace, iOS, or Android.' },
  { id: '04', title: 'Launch', copy: 'QA, analytics, and a clean handoff your team can run.' },
  { id: '05', title: 'Grow', copy: 'SEO, GEO, PPC, and Google Ads when you are ready for more traffic.' },
]

export const INDUSTRIES = [
  'Healthcare',
  'Legal',
  'Home Services',
  'Real Estate',
  'Ecommerce',
  'Professional Services',
]

export const INSIGHTS = [
  {
    category: 'Websites',
    title: 'Choosing WordPress, Shopify, Wix, or Squarespace',
    excerpt: 'A plain-English guide to picking the platform that fits your business — not the trend.',
  },
  {
    category: 'Mobile',
    title: 'What makes an iOS and Android app worth launching',
    excerpt: 'Scope, UX, and store readiness — without overbuilding on day one.',
  },
  {
    category: 'Growth',
    title: 'SEO, GEO, and Google Ads after your site launches',
    excerpt: 'How to get found once the website or app is live.',
  },
]

/** Interactive paths — website + mobile first */
export const BUILD_PATHS = [
  {
    key: 'website',
    label: 'Build a Website',
    eyebrow: 'Web platforms',
    revealTitle: 'A site on WordPress, Shopify, Wix, or Squarespace.',
    revealBody:
      'We design and build conversion-ready websites on the platform that fits your business — fast, clear, and ready for SEO.',
    cardImage: '/path-website.jpg',
    revealImage: '/path-reveal-website.jpg',
    items: ['WordPress', 'Shopify', 'Wix', 'Squarespace', 'UX/UI'],
  },
  {
    key: 'app',
    label: 'Create an App',
    eyebrow: 'Mobile',
    revealTitle: 'iOS and Android apps ready for real users.',
    revealBody:
      'From first screen to store listing — native or cross-platform apps with secure backends and clean UX.',
    cardImage: '/path-app.jpg',
    revealImage: '/path-reveal-app.jpg',
    items: ['iOS', 'Android', 'UX', 'APIs', 'Store launch'],
  },
  {
    key: 'grow',
    label: 'Grow Traffic',
    eyebrow: 'SEO + Ads',
    revealTitle: 'Get found with SEO, GEO, PPC, and Google Ads.',
    revealBody:
      'Once your site or app is live, we help buyers find you — organic search, local visibility, and paid campaigns.',
    cardImage: '/path-grow.jpg',
    revealImage: '/path-reveal-grow.jpg',
    items: ['SEO', 'GEO', 'PPC', 'Google Ads'],
  },
  {
    key: 'automate',
    label: 'Add Custom AI Systems',
    eyebrow: 'AI + software',
    revealTitle: 'Custom AI systems on top of your stack.',
    revealBody:
      'Agents, assistants, RAG, and automation that plug into the website or app you already run.',
    cardImage: '/path-automate.jpg',
    revealImage: '/path-reveal-automate.jpg',
    items: ['Custom AI Systems', 'Automation', 'AI'],
  },
]
