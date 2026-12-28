/** Original Industry Insights for ZeOrbit — strategy, not a directory dump. */

export const INSIGHT_CATEGORIES = [
  { id: 'all', label: 'All insights' },
  { id: 'local-discovery', label: 'Local discovery & reviews' },
  { id: 'communities', label: 'Professional communities' },
  { id: 'agency-reviews', label: 'Agency review platforms' },
  { id: 'portfolios', label: 'Creative portfolios' },
  { id: 'ai-presence', label: 'AI & digital presence' },
]

export const INDUSTRY_INSIGHTS = [
  {
    slug: 'google-business-profile-for-service-firms',
    category: 'local-discovery',
    date: '2026-12-08',
    title: 'Treat Google Business Profile as a service desk, not a listing',
    excerpt:
      'For a San Diego technology firm, Maps visibility comes from accurate categories, real project photos, and replies that sound like the people who do the work.',
    body: [
      'Google Business Profile is usually the first proof a local buyer checks after a referral. The profile should match the website: same name, address, phone, and service list. Categories should describe websites, apps, SEO, and custom AI systems without stuffing unrelated keywords.',
      'Ask for reviews only on platforms that allow it. Google permits a direct request after a completed job. Reply to every review, including critical ones, with facts and a next step. Do not offer discounts for reviews.',
      'Publish short updates when a service page changes — for example a new Custom AI Systems offering — and link to the matching page on zeorbit.com. Insights articles should support that profile, not replace it.',
    ],
  },
  {
    slug: 'yelp-without-review-gating',
    category: 'local-discovery',
    date: '2026-12-04',
    title: 'Yelp rewards completed work, not review campaigns',
    excerpt:
      'Yelp prohibits asking anyone for a review. The useful work is a complete profile, current photos, and service descriptions that match what you actually sell.',
    body: [
      'Yelp’s guidelines say businesses should not ask customers, friends, or mailing lists for reviews, and should not offer incentives. Solicited reviews may be filtered and will not help the rating. ZeOrbit’s Yelp presence should stay accurate and quiet: hours, services, photos of real work, and responses to reviews that arrive on their own.',
      'Use Yelp for discovery in markets where buyers still search there, especially local service categories. Do not paste the same promotional paragraph used on Clutch or LinkedIn. Write for a person comparing nearby firms.',
      'Track Yelp inquiries in the internal lead log with the profile URL and the date of first reply. That record stays private to authorized staff.',
    ],
  },
  {
    slug: 'directories-that-still-matter',
    category: 'local-discovery',
    date: '2026-11-26',
    title: 'Which directories still help a U.S. web and AI firm',
    excerpt:
      'Alignable, Manta, Bark, Thumbtack, the Chamber, BBB, and Expertise.com each play a different role. Claim only the profiles you will keep current.',
    body: [
      'A directory is useful when a buyer or a procurement checklist actually looks there. BBB and the local Chamber support trust for U.S. companies. Expertise.com and similar editorial lists matter when they already rank for a city query. Alignable can produce referral conversations if someone on the team participates, not if the profile sits idle.',
      'Bark and Thumbtack are lead marketplaces. They can produce inquiries, and they also produce price shopping. Treat them as a measured channel: respond quickly, qualify hard, and record the source. Do not build the brand around rented leads.',
      'Manta and similar citation sites help most when name, address, and phone match Google and the website. Duplicate or conflicting listings waste crawl attention. One owner should update the core facts everywhere in the same week.',
    ],
  },
  {
    slug: 'linkedin-medium-and-long-form',
    category: 'communities',
    date: '2026-12-12',
    title: 'Publish once, then adapt — LinkedIn, Medium, and Substack',
    excerpt:
      'Original ZeOrbit articles belong on the website first. LinkedIn, Medium, and Substack get a native version with a different opening, not a pasted duplicate.',
    body: [
      'Search and AI answer engines cite pages that stay stable. The canonical Industry Insights article should live on zeorbit.com. LinkedIn is for the operator audience: a shorter post, a specific lesson, and a comment thread. Medium and Substack work when the piece is written for readers who will never visit a service page that day.',
      'Do not syndicate identical text across every network on the same morning. Rewrite the introduction, keep the facts, and link back to the canonical page. That avoids duplicate-content clutter and gives each platform a reason to exist.',
      'A monthly cadence beats a burst of thin posts. One field note from a website, app, SEO, or AI engagement is enough if it teaches something a buyer can use.',
    ],
  },
  {
    slug: 'reddit-and-quora-as-practitioners',
    category: 'communities',
    date: '2026-11-18',
    title: 'Reddit and Quora only work if you answer the question asked',
    excerpt:
      'These communities punish promotion. Show up with a specific answer, disclose the affiliation, and leave the sales pitch off the first reply.',
    body: [
      'Reddit and Quora can send qualified readers when the reply is the best answer in the thread. They will also ban accounts that drop links into every comment. The policy-safe pattern is simple: answer the question in full, mention ZeOrbit only when it is relevant, and never automate posting.',
      'Good topics are the ones clients already ask: WordPress versus Shopify, when a mobile app is worth building, how RAG differs from a chatbot, and what a local SEO month actually includes. Vague “we are a full-service agency” comments do not belong there.',
      'Save useful questions as future Insights drafts. The website article can go deeper; the community reply stays native to the thread.',
    ],
  },
  {
    slug: 'clutch-g2-and-agency-reviews',
    category: 'agency-reviews',
    date: '2026-12-01',
    title: 'Clutch, G2, DesignRush, and the rest of the agency shortlist',
    excerpt:
      'B2B buyers use review platforms to compare firms. Complete profiles, real project write-ups, and reviews from actual clients beat a badge pasted on the homepage.',
    body: [
      'Clutch, GoodFirms, DesignRush, The Manifest, UpCity, and Top Design Firms are shortlist tools. A buyer who already trusts a referral may still open one of these pages before a call. The profile should list websites, mobile apps, SEO, and custom AI systems with the same names used on the site.',
      'Capterra and G2 fit better when ZeOrbit is describing a productized software offer. Do not invent a SaaS listing for a services firm. Trustpilot is a consumer review site; use it only if customers already look there, and follow its rules on invitations.',
      'Ask for a review only after delivery, and only where the platform allows outreach. Never write a review for yourself or trade reviews with partners. Record inbound leads from these platforms privately, including the profile URL and follow-up date.',
    ],
  },
  {
    slug: 'behance-dribbble-proof-of-craft',
    category: 'portfolios',
    date: '2026-11-10',
    title: 'Behance and Dribbble are proof of craft, not a second homepage',
    excerpt:
      'Portfolio platforms help designers and product buyers see taste. Publish finished work with context, and send serious inquiries back to the website.',
    body: [
      'Behance supports case-study depth: problem, constraints, screens, and outcome. Dribbble is faster and more visual. Both are weak as lead databases unless someone replies to messages. Keep the ZeOrbit website portfolio as the canonical set of projects.',
      'Show work you have the right to publish. Redact customer data. If a project includes an AI workflow, explain the business result — time saved, error reduced — rather than a generic “AI-powered” caption.',
      'Link each case study to the matching service page: website design, mobile apps, SEO, or a Custom AI Systems subcategory. That is how a portfolio view becomes a qualified conversation.',
    ],
  },
  {
    slug: 'custom-ai-systems-over-generic-apps',
    category: 'ai-presence',
    date: '2026-12-20',
    title: 'Why buyers now ask for custom AI systems, not another app',
    excerpt:
      'Generic apps are easy to clone. Companies still pay for finished work: a qualified lead, a drafted proposal, a support answer grounded in their own documents.',
    body: [
      'App stores are crowded, and many downloaded apps are deleted within a day. Business owners feel the same fatigue with internal tools: another login, another dashboard, another training session. The valuable offer is a system that sits inside the workflow they already run and returns a finished result.',
      'That is the positioning behind ZeOrbit Custom AI Systems. Agents can qualify a lead and book a visit. A retrieval assistant can answer from approved documents. An automation can turn an intake form into a draft proposal for a person to approve. Websites, apps, and SEO remain core services; AI is how those products keep working after launch.',
      'The honest constraint is margin and accountability. If every “AI” project is secretly a large human team, the economics collapse. Repeatable automation with a person on the last 20 percent — judgment, pricing, exceptions — is the durable model. Strategy work should say no when a packaged tool already fits.',
    ],
  },
  {
    slug: 'digital-presence-checklist-2027',
    category: 'ai-presence',
    date: '2026-12-16',
    title: 'A digital presence checklist for websites, apps, SEO, and AI',
    excerpt:
      'Visibility is a system: a fast site, a complete Google profile, consistent listings, a few trusted review platforms, and content that answers real questions.',
    body: [
      'Start with the owned properties. The website needs clear service pages for websites, mobile apps, SEO, and custom AI systems, plus contact paths that work on a phone. Google Business Profile, Yelp, and BBB should repeat the same facts. Industry Insights should publish original guidance, not scraped news.',
      'Then pick a short list of off-site platforms and staff them. One professional network, one agency review site, and one portfolio is enough until those are complete. Adding ten empty profiles creates more inconsistency than authority.',
      'Measure qualified inquiries, not vanity traffic. Every inbound lead from a platform should land in a private log with source, service interest, status, and follow-up date. That operating habit is what turns visibility into revenue.',
    ],
  },
]

export function insightBySlug(slug) {
  return INDUSTRY_INSIGHTS.find((item) => item.slug === slug) || null
}
