/** Los Angeles metro, Orange County, and surrounding cities. */

export const LOS_ANGELES_METRO_SLUGS = [
  'los-angeles',
  'orange-county',
  'santa-monica',
  'long-beach',
  'pasadena',
  'anaheim',
  'irvine',
]

export const losAngelesMetroPages = {
  'los-angeles': {
    slug: 'los-angeles',
    name: 'Los Angeles',
    label: 'Los Angeles, CA',
    region: 'Los Angeles County',
    eyebrow: 'Los Angeles',
    title: 'LA web design & apps without the Century City price tag',
    lead:
      'Los Angeles spans dozens of micro-markets — DTLA startups, Mid-Wilshire clinics, San Fernando Valley contractors, and ecommerce brands shipping nationwide. We map your site to how Angelenos actually search.',
    whyTitle: 'Los Angeles is not one audience — your site should not act like it',
    servicesTitle: 'Digital programs built for LA pace',
    faqTitle: 'Los Angeles agency FAQ',
    contactTitle: 'Start your Los Angeles engagement',
    localSpotlight:
      'We serve LA remotely from San Diego HQ with scheduled Pacific-time workshops. Optional onsite sessions for kickoffs in Downtown, Westside, or Valley offices when volume warrants.',
    why: [
      'LA competitive SERPs punish thin “{city} web design” pages — we write sector-specific proof and service lines that match your corridor, not generic SoCal copy.',
      'Entertainment, healthcare, cannabis-adjacent, logistics, and creator-led brands need different funnels; we do not ship one LA template.',
      'One accountable team owns design, build, and growth so your rebrand does not stall between a studio and a dev shop.',
    ],
    services: [
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Shopify & ecommerce', to: '/website-designing#ecommerce' },
      { label: 'iOS & Android apps', to: '/mobile-apps#native' },
      { label: 'Google Ads', to: '/seo-ppc#ads' },
    ],
    faqs: [
      {
        q: 'Are you an LA-based agency?',
        a: 'We are San Diego–headquartered and LA-native in process: fast async reviews, milestone demos, and zero dependency on a fancy lobby to ship work.',
      },
      {
        q: 'Can you support multi-location LA brands?',
        a: 'Yes — design systems, location pages with unique copy per neighborhood, and local SEO that avoids doorway-page penalties.',
      },
      {
        q: 'Do you work with entertainment or media-adjacent startups?',
        a: 'Yes — launch sites, press kits, and performance pages that handle traffic spikes when campaigns go live.',
      },
    ],
    metaTitle: 'Los Angeles Web Design, Apps & SEO — ZeOrbit',
    metaDescription:
      'ZeOrbit builds websites, apps, and growth campaigns for Los Angeles brands. San Diego HQ, LA market expertise. Free quote.',
  },
  'orange-county': {
    slug: 'orange-county',
    name: 'Orange County',
    label: 'Orange County, CA',
    region: 'Orange County',
    eyebrow: 'Orange County',
    title: 'OC website design for premium service brands',
    lead:
      'Orange County buyers—from Irvine SaaS teams to Newport professional services—reward polish and proof. We design sites that justify premium pricing before the first sales call.',
    whyTitle: 'Orange County conversion starts with credibility',
    servicesTitle: 'Popular OC deliverables',
    faqTitle: 'Orange County FAQ',
    contactTitle: 'OC project inquiry',
    localSpotlight:
      'We tailor messaging for Irvine tech, Anaheim hospitality, Costa Mesa creative, and coastal Newport expectations without cloning a single paragraph across cities.',
    why: [
      'OC markets blend B2B SaaS urgency and white-glove services; layout hierarchy must match that mix.',
      'We align technical SEO with content that references real OC business context (not “Southern California” filler).',
      'Founders and marketing directors get direct access to builders — no account-manager telephone game.',
    ],
    services: [
      { label: 'UI / UX design', to: '/website-designing#ux' },
      { label: 'Technical SEO', to: '/seo-ppc#seo' },
      { label: 'Content SEO', to: '/seo-ppc#content' },
      { label: 'Custom AI Systems', to: '/custom-ai-systems' },
    ],
    faqs: [
      {
        q: 'Do you serve all of Orange County?',
        a: 'Yes — Irvine, Anaheim, Santa Ana, Huntington Beach, Newport, and surrounding OC cities via remote delivery and quarterly on-site reviews when needed.',
      },
      {
        q: 'What industries do you work with in OC?',
        a: 'SaaS, medical groups, finance-adjacent services, ecommerce, and franchise operators expanding across South OC.',
      },
    ],
    metaTitle: 'Orange County Web Design & SEO — ZeOrbit',
    metaDescription:
      'ZeOrbit helps Orange County businesses with website design, SEO, apps, and custom AI systems.',
    tier: 'a',
  },
  'santa-monica': {
    slug: 'santa-monica',
    name: 'Santa Monica',
    label: 'Santa Monica, CA',
    region: 'Westside LA',
    eyebrow: 'Santa Monica',
    title: 'Santa Monica digital design for Westside brands',
    lead:
      'Santa Monica mixes tech offices on Colorado, beach tourism, and health brands. Your site must feel premium on mobile and load instantly on pier Wi‑Fi.',
    whyTitle: 'Westside LA users bounce if the first screen feels generic',
    servicesTitle: 'Santa Monica project types',
    faqTitle: 'Santa Monica FAQ',
    contactTitle: 'Santa Monica consultation',
    localSpotlight:
      'Third Street Promenade traffic, silicon beach startups, and wellness studios each need different hero messaging — we write separately.',
    why: [
      'Westside clients benchmark against SF and NYC digital quality; we deliver that standard without Manhattan retainers.',
      'We engineer Core Web Vitals for mobile-heavy Santa Monica search behavior.',
      'Hybrid teams appreciate async Figma reviews between meetings on the Expo Line corridor.',
    ],
    services: [
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Mobile apps', to: '/mobile-apps' },
      { label: 'UI / UX design', to: '/website-designing#ux' },
      { label: 'Content SEO', to: '/seo-ppc#content' },
    ],
    faqs: [
      {
        q: 'Do you work with Santa Monica startups?',
        a: 'Yes — MVP marketing sites through full design systems as product teams scale headcount.',
      },
    ],
    metaTitle: 'Santa Monica Web Design — ZeOrbit',
    metaDescription:
      'Web design, apps, and SEO for Santa Monica and Westside LA. ZeOrbit digital agency.',
  },
  'long-beach': {
    slug: 'long-beach',
    name: 'Long Beach',
    label: 'Long Beach, CA',
    region: 'Los Angeles County',
    eyebrow: 'Long Beach',
    title: 'Long Beach web design for port city & downtown growth',
    lead:
      'Long Beach connects logistics, education, aerospace suppliers, and a vibrant downtown. We build sites that speak to industrial buyers and neighborhood consumers alike.',
    whyTitle: 'Long Beach needs two tones: B2B trust and local warmth',
    servicesTitle: 'Services Long Beach clients request',
    faqTitle: 'Long Beach FAQ',
    contactTitle: 'Long Beach inquiry',
    localSpotlight:
      'From the Port of Long Beach ecosystem to Retro Row and Belmont Shore retail, we research your buyer before writing a headline.',
    why: [
      'Dual-audience sites (commercial + consumer) need clear IA — we separate paths without duplicating boilerplate.',
      'Long Beach competes with LA city SEO noise; localized copy and GBP alignment matter.',
      'We ship on deadlines aligned with trade show, grant, or lease milestones common in LB.',
    ],
    services: [
      { label: 'Website design', to: '/website-designing' },
      { label: 'Custom AI Systems', to: '/custom-ai-systems' },
      { label: 'Local SEO', to: '/seo-ppc#local' },
      { label: 'Landing pages', to: '/website-designing#landing' },
    ],
    faqs: [
      {
        q: 'Can you help manufacturing or logistics firms in Long Beach?',
        a: 'Yes — capability pages, RFQ funnels, and technical credibility blocks for industrial buyers.',
      },
    ],
    metaTitle: 'Long Beach Web Design & Software — ZeOrbit',
    metaDescription:
      'Websites, software, and SEO for Long Beach, CA businesses. ZeOrbit.',
  },
  pasadena: {
    slug: 'pasadena',
    name: 'Pasadena',
    label: 'Pasadena, CA',
    region: 'San Gabriel Valley',
    eyebrow: 'Pasadena',
    title: 'Pasadena & Foothill digital experiences',
    lead:
      'Pasadena institutions—Caltech adjacent labs, legacy retailers on Colorado, and professional offices—expect scholarly polish and approachable UX.',
    whyTitle: 'Pasadena trusts expertise when the copy proves it',
    servicesTitle: 'Pasadena offerings',
    faqTitle: 'Pasadena FAQ',
    contactTitle: 'Pasadena project',
    localSpotlight:
      'Old Pasadena foot traffic and research-driven B2B leads need different CTAs; we design both without cloning pages.',
    why: [
      'Education and research-linked brands need accessible, citation-friendly layouts.',
      'Foothill SEO spans Pasadena, Altadena, and Glendale intent — unique pages beat one valley blurb.',
      'We respect brand heritage on redesigns instead of wiping color and typography history.',
    ],
    services: [
      { label: 'Website redesign', to: '/website-designing#redesign' },
      { label: 'Technical SEO', to: '/seo-ppc#seo' },
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Care & maintenance', to: '/master-care' },
    ],
    faqs: [
      {
        q: 'Do you work with Pasadena nonprofits or associations?',
        a: 'Yes — donation flows, event calendars, and board-friendly content architecture.',
      },
    ],
    metaTitle: 'Pasadena Web Design — ZeOrbit',
    metaDescription:
      'Pasadena website design, SEO, and redesign from ZeOrbit. Foothill Los Angeles.',
  },
  anaheim: {
    slug: 'anaheim',
    name: 'Anaheim',
    label: 'Anaheim, CA',
    region: 'Orange County',
    eyebrow: 'Anaheim',
    title: 'Anaheim websites for hospitality & local enterprise',
    lead:
      'Anaheim swings between convention traffic, resort district hospitality, and Anaheim Hills residential services. Digital strategy has to flex with seasonality.',
    whyTitle: 'Anaheim traffic spikes deserve evergreen funnels',
    servicesTitle: 'Anaheim services',
    faqTitle: 'Anaheim FAQ',
    contactTitle: 'Anaheim brief',
    localSpotlight:
      'Convention center adjacency, ARTIC transit visitors, and neighborhood service calls use different keywords — we separate them cleanly.',
    why: [
      'Hospitality sites need event-schema, fast booking links, and photo discipline.',
      'Home services in Anaheim Hills compete county-wide; localized proof wins.',
      'We plan content around convention calendars when relevant.',
    ],
    services: [
      { label: 'Landing pages', to: '/website-designing#landing' },
      { label: 'Google Ads', to: '/seo-ppc#ads' },
      { label: 'Website design', to: '/website-designing' },
      { label: 'Local SEO', to: '/seo-ppc#local' },
    ],
    faqs: [
      {
        q: 'Can you help hotels or venues near the Anaheim Resort?',
        a: 'Yes — mobile booking paths, multilingual considerations, and PPC for high-intent travel dates.',
      },
    ],
    metaTitle: 'Anaheim Web Design & Hotels SEO — ZeOrbit',
    metaDescription:
      'Website design and marketing for Anaheim, CA. Hospitality and local services.',
  },
  irvine: {
    slug: 'irvine',
    name: 'Irvine',
    label: 'Irvine, CA',
    region: 'Orange County',
    eyebrow: 'Irvine',
    title: 'Irvine SaaS & corporate website design',
    lead:
      'Irvine hosts enterprise HQs, health tech, and venture-backed SaaS. We build product-story sites, demo request flows, and SEO that speaks to technical buyers.',
    whyTitle: 'Irvine buyers vet vendors on clarity, not flash',
    servicesTitle: 'Irvine engagement types',
    faqTitle: 'Irvine FAQ',
    contactTitle: 'Irvine consultation',
    localSpotlight:
      'Spectrum, Great Park, and Irvine Business Complex tenants need SOC-aware messaging and crisp product diagrams — we design for that reader.',
    why: [
      'B2B SaaS pages need structured proof: integrations, security, ROI — not lifestyle stock imagery.',
      'We integrate CRM and marketing automation handoffs your Irvine sales team already uses.',
      'Technical SEO for SaaS balances educational content and conversion pages.',
    ],
    services: [
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Custom AI Systems', to: '/custom-ai-systems' },
      { label: 'Technical SEO', to: '/seo-ppc#seo' },
      { label: 'UI / UX design', to: '/website-designing#ux' },
    ],
    faqs: [
      {
        q: 'Do you build for Irvine startups post-Series A?',
        a: 'Often — information architecture that scales with new product lines and locales.',
      },
    ],
    metaTitle: 'Irvine Web Design & SaaS Sites — ZeOrbit',
    metaDescription:
      'Corporate and SaaS website design for Irvine, CA. ZeOrbit digital agency.',
  },
}