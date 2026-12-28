/** Custom AI Systems — hub and subcategory landing content. */

export const AI_HUB_SLUG = 'custom-ai-systems'

export const AI_SERVICES = [
  {
    slug: 'ai-agents',
    label: 'AI Agents & Autonomous Agents',
    kicker: 'Agents',
    title: 'AI agents that finish work inside your existing tools.',
    summary:
      'Autonomous and semi-autonomous agents that qualify leads, route requests, update records, and hand off to a person when judgment is required.',
    copy:
      'ZeOrbit designs agents around a real workflow — inbox, CRM, calendar, or operations queue — so the system acts on the work instead of asking your team to live in another dashboard. We define permissions, escalation rules, and audit logs before the agent is allowed to take action.',
    points: [
      'Lead qualification and follow-up agents',
      'Internal ops agents with human approval gates',
      'Tool use across CRM, email, calendar, and ticketing',
      'Monitoring, rollback, and usage reporting',
    ],
    outcomes: ['Faster first response', 'Fewer missed handoffs', 'Clear human override'],
  },
  {
    slug: 'custom-ai-development',
    label: 'Custom AI Development',
    kicker: 'Build',
    title: 'Custom AI systems built for the way your business already runs.',
    summary:
      'Purpose-built models, prompts, workflows, and interfaces — not a generic chatbot pasted onto a website.',
    copy:
      'We start with the outcome: a finished proposal, a qualified appointment, a classified document, a answered policy question. Then we design the data, the model path, and the operator experience around that outcome. Traditional software still matters; AI is added where it removes real work.',
    points: [
      'Discovery of workflows, data, and risk',
      'Prototype with real samples before a full build',
      'Production deployment with logging and access control',
      'Handoff documentation your team can operate',
    ],
    outcomes: ['Scoped to one job first', 'Measured against a baseline', 'Owned by your business'],
  },
  {
    slug: 'ai-chatbots',
    label: 'AI Chatbots & Virtual Assistants',
    kicker: 'Assistants',
    title: 'Assistants that answer accurately and know when to escalate.',
    summary:
      'Website, SMS, and internal assistants grounded in your services, policies, and inventory — with a clean path to a person.',
    copy:
      'A useful assistant knows your offers, hours, service area, and what it must never invent. We connect it to approved content, capture the lead, and route exceptions to your team. English and Spanish conversations are supported when your customers need both.',
    points: [
      'Website and internal knowledge assistants',
      'Lead capture into your existing inbox or CRM',
      'Guardrails for pricing, legal, and medical claims',
      'Conversation review and content updates',
    ],
    outcomes: ['Answers from approved sources', 'Leads captured with context', 'Human takeover on request'],
  },
  {
    slug: 'ai-automation',
    label: 'AI Automation & Workflow Automation',
    kicker: 'Automation',
    title: 'Automations that move work from intake to a finished result.',
    summary:
      'Repeatable back-office flows — intake, classification, drafting, approval, and delivery — with AI handling the repetitive middle.',
    copy:
      'The video brief for this redesign is the same pattern we build for clients: businesses pay for finished outcomes, not another unused app. We map the current steps, automate the stable ones, and keep a person on exceptions, pricing, and final approval.',
    points: [
      'Intake-to-proposal and intake-to-ticket flows',
      'Document classification and data extraction',
      'Approval queues in email or Slack',
      'Error handling and retry rules',
    ],
    outcomes: ['Less copy-paste', 'Faster cycle time', 'Operators stay in control'],
  },
  {
    slug: 'generative-ai',
    label: 'Generative AI Solutions',
    kicker: 'Generative',
    title: 'Generative systems that draft, summarize, and produce on-brand work.',
    summary:
      'Controlled generation for proposals, product copy, support replies, and internal briefs — reviewed before anything customer-facing goes out.',
    copy:
      'We connect generation to your templates, tone, and source documents so drafts start closer to finished. Teams edit, approve, and send. We do not ship unsupervised public content for regulated claims.',
    points: [
      'Brand-constrained drafting',
      'Summaries of calls, tickets, and documents',
      'Template libraries and approval steps',
      'Usage tracking by team',
    ],
    outcomes: ['Drafts in minutes', 'Consistent voice', 'Human approval before send'],
  },
  {
    slug: 'llm-solutions',
    label: 'Large Language Models (LLM)',
    kicker: 'LLM',
    title: 'LLM applications with the right model, cost, and controls.',
    summary:
      'Model selection, prompting, evaluation, and hosting choices for production LLM features inside websites, apps, and internal tools.',
    copy:
      'Not every task needs the largest model. We match the model to latency, cost, privacy, and accuracy, then wrap it with evaluation sets, fallbacks, and logging. Your team gets a system they can run, not a demo that fails on real inputs.',
    points: [
      'Model and vendor selection',
      'Prompt and evaluation design',
      'Cost, latency, and privacy tradeoffs',
      'Fallback paths when the model is unsure',
    ],
    outcomes: ['Predictable cost', 'Measured quality', 'Clear failure behavior'],
  },
  {
    slug: 'rag',
    label: 'Retrieval-Augmented Generation (RAG)',
    kicker: 'RAG',
    title: 'Answers grounded in your documents, not the open internet.',
    summary:
      'Retrieval pipelines that search your manuals, policies, catalogs, and tickets, then generate answers with citations.',
    copy:
      'RAG is how an assistant stays current when your PDFs and knowledge base change. We design chunking, metadata, access control, and citation so staff can verify the source. Private documents stay in your environment according to the hosting plan we agree.',
    points: [
      'Document ingestion and refresh',
      'Access-aware retrieval',
      'Citations back to the source file',
      'Evaluation on real employee questions',
    ],
    outcomes: ['Fewer hallucinated answers', 'Faster internal lookup', 'Traceable sources'],
  },
  {
    slug: 'ai-business-apps',
    label: 'AI-Powered Business Applications',
    kicker: 'Applications',
    title: 'Business apps with AI inside the screens your team already uses.',
    summary:
      'Portals, dashboards, and operational apps where AI assists the next action — scoring, drafting, matching, or summarizing — without a separate AI product.',
    copy:
      'We keep the software useful even when the model is unavailable. AI is a capability inside the application: suggested replies, ranked matches, extracted fields. Role-based access and audit history stay part of the core product.',
    points: [
      'AI features inside existing or new apps',
      'Role-based views for staff and customers',
      'Structured data plus unstructured documents',
      'Admin controls for prompts and sources',
    ],
    outcomes: ['One place to work', 'Assistance at the point of action', 'Software that still runs if AI is paused'],
  },
  {
    slug: 'ai-integration',
    label: 'AI Integration & API Development',
    kicker: 'Integration',
    title: 'Connect models to the systems you already pay for.',
    summary:
      'APIs, webhooks, and middleware that put AI into your website, CRM, phone stack, and internal databases.',
    copy:
      'Most companies do not need a new platform. They need a reliable connection between a form, a model, and the record of truth. We build authenticated APIs, retries, and idempotent writes so automation does not create duplicate customers or lost leads.',
    points: [
      'CRM, payments, and helpdesk integrations',
      'Secure API design and key handling',
      'Webhooks and queue-based processing',
      'Monitoring for failed jobs',
    ],
    outcomes: ['Systems stay in sync', 'Failures are visible', 'No duplicate records'],
  },
  {
    slug: 'ai-analytics',
    label: 'AI Data Analytics & Intelligence',
    kicker: 'Intelligence',
    title: 'Turn operating data into decisions your managers can use.',
    summary:
      'Dashboards and narrative insights over sales, operations, and marketing data — with AI used to explain movement, not to decorate charts.',
    copy:
      'We start with the questions leadership actually asks. Then we clean the sources, define metrics, and add language summaries that point back to the numbers. Access follows the same rules as the underlying data.',
    points: [
      'Metric definitions and source cleanup',
      'Executive and operator dashboards',
      'Anomaly notes tied to source rows',
      'Scheduled reports',
    ],
    outcomes: ['Shared definitions', 'Faster weekly reviews', 'Less spreadsheet archaeology'],
  },
  {
    slug: 'enterprise-ai',
    label: 'Enterprise AI Solutions',
    kicker: 'Enterprise',
    title: 'AI programs that survive security review and daily operations.',
    summary:
      'Multi-team deployments with identity, data boundaries, evaluation, and support — for organizations that cannot treat AI as a side experiment.',
    copy:
      'Enterprise work is mostly governance: who can see which documents, which actions an agent may take, how quality is measured, and who is on call. We design that operating model with the technical build, then roll out by department.',
    points: [
      'Identity, SSO, and data boundaries',
      'Environment separation and logging',
      'Phased rollout by team',
      'Runbooks and support ownership',
    ],
    outcomes: ['Reviewable architecture', 'Controlled rollout', 'Operational ownership'],
  },
  {
    slug: 'ai-consulting',
    label: 'AI Consulting & Strategy',
    kicker: 'Strategy',
    title: 'A practical AI plan before you fund a build.',
    summary:
      'Workflow audits, opportunity ranking, vendor choices, and a sequenced roadmap — including what not to automate.',
    copy:
      'We audit the work, not the hype. The deliverable is a short list of systems worth building, the data they need, the risks, and a first project that can prove value. If a packaged tool already solves the problem, we will say so.',
    points: [
      'Workflow and data audit',
      'Build vs buy recommendations',
      'Risk, privacy, and staffing notes',
      '90-day implementation plan',
    ],
    outcomes: ['Prioritized opportunities', 'Honest no-build calls', 'A first project with a baseline'],
  },
]

export function aiServiceBySlug(slug) {
  return AI_SERVICES.find((item) => item.slug === slug) || null
}

export const AI_HUB = {
  slug: AI_HUB_SLUG,
  navLabel: 'Custom AI Systems',
  eyebrow: 'Custom AI Systems · Software that finishes the work',
  title: 'Custom AI systems that deliver a finished result.',
  lead:
    'ZeOrbit still designs websites, mobile apps, and SEO. We also build custom AI systems — agents, assistants, RAG, and workflow automation — around the tools your team already uses, so customers get an outcome instead of another unused dashboard.',
  image: '/showcase/ai-ops-dark.png',
  proof: ['AI agents', 'RAG', 'LLM apps', 'Automation', 'Integrations', 'San Diego HQ'],
}
