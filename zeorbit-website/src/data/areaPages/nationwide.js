/** Statewide & national market pages. */

export const NATIONWIDE_SLUGS = [
  'california',
  'texas',
  'florida',
  'new-york',
  'arizona',
  'nationwide',
]

export const nationwidePages = {
  california: {
    slug: 'california',
    name: 'California',
    label: 'California',
    region: 'West Coast',
    eyebrow: 'California',
    title: 'California digital agency — from SD and LA to the Bay',
    lead:
      'California is three economies in one. We help brands ship websites, apps, and growth systems tuned to their metro — not a single statewide boilerplate.',
    whyTitle: 'Statewide brands still need metro-specific proof',
    servicesTitle: 'California-wide capabilities',
    faqTitle: 'California agency FAQ',
    contactTitle: 'California project inquiry',
    localSpotlight:
      'Our HQ is San Diego; we actively serve LA/OC, the Bay Area, Central Valley operators, and remote teams elsewhere in CA.',
    why: [
      'We maintain distinct location pages for San Diego, Los Angeles, San Francisco, and surrounding cities — each with original copy.',
      'Multi-city brands get shared design systems with unique local modules, not doorway pages.',
      'California privacy and accessibility expectations are baked into our build checklist.',
    ],
    services: [
      { label: 'Website design', to: '/website-designing' },
      { label: 'SEO & ads', to: '/seo-ppc' },
      { label: 'Mobile apps', to: '/mobile-apps' },
      { label: 'Custom AI Systems', to: '/custom-ai-systems' },
    ],
    faqs: [
      {
        q: 'Do you only work in Southern California?',
        a: 'No. Southern California is home base; we serve Northern California and statewide clients remotely with metro-specific SEO.',
      },
      {
        q: 'Where are your California office pages?',
        a: 'Browse our Areas hub for San Diego, LA, Orange County, San Francisco, Oakland, San Jose, and surrounding city pages.',
      },
    ],
    metaTitle: 'California Web Design & Digital Agency — ZeOrbit',
    metaDescription:
      'ZeOrbit serves California brands with websites, apps, SEO, and custom AI systems. San Diego HQ.',
    tier: 'b',
  },
  texas: {
    slug: 'texas',
    name: 'Texas',
    label: 'Texas',
    region: 'South Central',
    eyebrow: 'Texas',
    title: 'Texas web design & SEO for high-growth markets',
    lead:
      'Austin startups, Dallas enterprise, and Houston industrial brands all move fast. We deliver remote-first websites and campaigns that match Texas scale without losing craft.',
    whyTitle: 'Texas growth needs accountable delivery',
    servicesTitle: 'Texas client services',
    faqTitle: 'Texas FAQ',
    contactTitle: 'Texas inquiry',
    localSpotlight:
      'We align meeting windows with Central and Mountain time zones and scope projects for multi-metro Texas brands expanding beyond one city.',
    why: [
      'Energy, health, SaaS, and trades dominate Texas search — we write vertical-aware pages, not “Texas web design” filler.',
      'Async delivery keeps projects moving across CST/CDT without endless onsite meetings.',
      'Paid and organic search programs launch together when Texas competitiveness demands both.',
    ],
    services: [
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Local SEO', to: '/seo-ppc#local' },
      { label: 'Google Ads', to: '/seo-ppc#ads' },
      { label: 'Landing pages', to: '/website-designing#landing' },
    ],
    faqs: [
      {
        q: 'Do you have a Texas office?',
        a: 'We are San Diego–based and serve Texas remotely; kickoffs and reviews on video.',
      },
      {
        q: 'What Texas cities do you work with?',
        a: 'Austin, Dallas–Fort Worth, Houston, San Antonio, and statewide operators.',
      },
    ],
    metaTitle: 'Texas Web Design & SEO — ZeOrbit',
    metaDescription:
      'ZeOrbit builds websites, SEO, and digital products for Texas businesses.',
    tier: 'b',
  },
  florida: {
    slug: 'florida',
    name: 'Florida',
    label: 'Florida',
    region: 'Southeast',
    eyebrow: 'Florida',
    title: 'Florida websites for tourism, healthcare, and services',
    lead:
      'Florida markets swing with seasons. We build hospitality, healthcare, and home-service sites that convert in peak months and stay credible year-round.',
    whyTitle: 'Florida competition rewards fast, trustworthy UX',
    servicesTitle: 'Florida engagements',
    faqTitle: 'Florida FAQ',
    contactTitle: 'Florida project',
    localSpotlight:
      'Miami finance tone differs from Tampa healthcare and Orlando tourism — we research your corridor before copywriting.',
    why: [
      'Hurricane-season reliability and hosting hygiene matter; we plan uptime and caching seriously.',
      'Multilingual considerations for South Florida when your market demands it.',
      'Review and map pack strategy integrated with redesign — not bolted on later.',
    ],
    services: [
      { label: 'Website redesign', to: '/website-designing#redesign' },
      { label: 'SEO & content', to: '/seo-ppc#content' },
      { label: 'Ecommerce', to: '/website-designing#ecommerce' },
      { label: 'Care & maintenance', to: '/master-care' },
    ],
    faqs: [
      {
        q: 'Can you work with hospitality and tourism brands in Florida?',
        a: 'Yes — booking UX, packages, and event landing pages with seasonal PPC options.',
      },
    ],
    metaTitle: 'Florida Web Design & Digital Agency — ZeOrbit',
    metaDescription:
      'ZeOrbit serves Florida businesses with website design, SEO, apps, and software.',
    tier: 'b',
  },
  'new-york': {
    slug: 'new-york',
    name: 'New York',
    label: 'New York',
    region: 'Northeast',
    eyebrow: 'New York',
    title: 'New York digital craft without NYC agency overhead',
    lead:
      'New York brands need sharp storytelling and reliable engineering. We deliver both from a West Coast HQ with Eastern-friendly review slots.',
    whyTitle: 'NYC pace, sane scopes',
    servicesTitle: 'New York services',
    faqTitle: 'New York FAQ',
    contactTitle: 'New York inquiry',
    localSpotlight:
      'Manhattan finance, Brooklyn creative, and upstate B2B each receive distinct messaging — never a single “NY” paragraph with find-replace.',
    why: [
      'We meet Eastern business hours for reviews when deals move on NY time.',
      'Finance, media, and DTC brands get compliance-aware layout patterns where needed.',
      'Post-launch SEO and ads activate when the new experience is ready — same team.',
    ],
    services: [
      { label: 'UI / UX design', to: '/website-designing#ux' },
      { label: 'Custom websites', to: '/website-designing#business' },
      { label: 'Mobile apps', to: '/mobile-apps' },
      { label: 'Technical SEO', to: '/seo-ppc#seo' },
    ],
    faqs: [
      {
        q: 'Do you work with NYC startups and established brands?',
        a: 'Both — lean launches for early teams; governance-friendly builds for mature marketing orgs.',
      },
    ],
    metaTitle: 'New York Web Design & Apps — ZeOrbit',
    metaDescription:
      'ZeOrbit builds websites, apps, and SEO for New York brands.',
    tier: 'b',
  },
  arizona: {
    slug: 'arizona',
    name: 'Arizona',
    label: 'Arizona',
    region: 'Southwest',
    eyebrow: 'Arizona',
    title: 'Arizona websites for desert metro growth',
    lead:
      'Phoenix and Tucson businesses fight heat, sprawl, and fierce local SERPs. We build sites and local SEO that make your service area obvious on mobile.',
    whyTitle: 'Arizona local search is mobile-first',
    servicesTitle: 'Arizona services',
    faqTitle: 'Arizona FAQ',
    contactTitle: 'Arizona inquiry',
    localSpotlight:
      'Scottsdale luxury service tone differs from West Valley trades — we align copy to your neighborhood economics.',
    why: [
      'Map pack and “near me” queries dominate Arizona home services; architecture reflects that.',
      'Straightforward scopes for owner-operators who cannot manage a six-vendor RFP.',
      'Mountain time collaboration without San Diego confusion on call times.',
    ],
    services: [
      { label: 'Local SEO', to: '/seo-ppc#local' },
      { label: 'Landing pages', to: '/website-designing#landing' },
      { label: 'Website design', to: '/website-designing' },
      { label: 'Google Ads', to: '/seo-ppc#ads' },
    ],
    faqs: [
      {
        q: 'Do you serve Phoenix and Tucson?',
        a: 'Yes — remote discovery, video reviews, and local landing pages for each metro.',
      },
    ],
    metaTitle: 'Arizona Web Design & Local SEO — ZeOrbit',
    metaDescription:
      'ZeOrbit helps Arizona businesses with website design and local SEO.',
    tier: 'b',
  },
  nationwide: {
    slug: 'nationwide',
    name: 'Nationwide U.S.',
    label: 'Nationwide U.S.',
    region: 'United States',
    eyebrow: 'Nationwide',
    title: 'U.S. digital partner for distributed teams',
    lead:
      'ZeOrbit is San Diego–based and serves clients across the United States with one accountable team for websites, apps, SEO, and software.',
    whyTitle: 'Nationwide does not mean generic',
    servicesTitle: 'What we deliver nationwide',
    faqTitle: 'Nationwide FAQ',
    contactTitle: 'U.S. project inquiry',
    localSpotlight:
      'When geo matters, we pair nationwide delivery with city-specific location pages — each written from research, not templates.',
    why: [
      'Remote-first workflow with documented milestones and demoable increments.',
      'Local SEO and ads programs when you need geo focus alongside national brand sites.',
      'Single stack for design, engineering, and growth reduces vendor gaps.',
    ],
    services: [
      { label: 'Website design', to: '/website-designing' },
      { label: 'Mobile apps', to: '/mobile-apps' },
      { label: 'SEO & ads', to: '/seo-ppc' },
      { label: 'Custom AI Systems', to: '/custom-ai-systems' },
    ],
    faqs: [
      {
        q: 'Do you only work with California clients?',
        a: 'No. California is home base; we regularly serve teams across the U.S.',
      },
      {
        q: 'How do we start?',
        a: 'Use our contact form with your city and goals — we reply with fit, next steps, and timeline.',
      },
    ],
    metaTitle: 'Nationwide U.S. Digital Agency — ZeOrbit',
    metaDescription:
      'ZeOrbit — U.S. digital agency for websites, apps, SEO, and software nationwide.',
    tier: 'b',
  },
}