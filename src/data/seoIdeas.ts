import type { GeneratorFormState } from '../components/ControlSidebar.tsx';
import type { FaqItem } from './seoPresets.ts';
import type { CompoundWordsGeneratorState } from '../types/compoundWords.ts';
import type { GeoDomainsGeneratorState } from '../types/geoDomains.ts';

export const SEO_IDEA_CATEGORIES = [
  'Business & Startups',
  'Tech & AI',
  'Local Services',
  'E-Commerce & Retail',
  'Creative & Media',
  'Health & Wellness',
  'Lifestyle & Food',
  'Education & Consulting',
] as const;

export type SeoIdeaCategory = (typeof SEO_IDEA_CATEGORIES)[number];

export type IdeaStyleGroup =
  | 'Short & Brandable'
  | 'Two-Word / Compound'
  | 'Keyword / Descriptive';

export const IDEA_STYLE_GROUPS: readonly IdeaStyleGroup[] = [
  'Short & Brandable',
  'Two-Word / Compound',
  'Keyword / Descriptive',
] as const;

export interface SeoIdeaItem {
  domain: string;
  tld: string;
  styleGroup: IdeaStyleGroup;
  note: string;
}

export interface SeoIdeaGeneratorLaunch {
  targetTab: 'description' | 'two-words' | 'geo';
  ctaLabel: string;
  presetSummary: string;
  descriptionFormPatch?: Partial<GeneratorFormState>;
  compoundInitialState?: Partial<CompoundWordsGeneratorState>;
  geoInitialState?: Partial<GeoDomainsGeneratorState>;
}

export interface SeoIdeaPage {
  slug: string;
  category: SeoIdeaCategory;
  title: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  primaryKeyword: string;
  longTailKeywords: string[];
  socialShareText: string;
  lastModified: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: string;
  generatorLaunch: SeoIdeaGeneratorLaunch;
  ideas: SeoIdeaItem[];
  namingTips: Array<{
    title: string;
    description: string;
  }>;
  faq: FaqItem[];
  relatedSlugs: string[];
}

export const SEO_IDEAS_HUB_META = {
  path: '/ideas',
  title: 'Domain Name Ideas Hub — Browse by Category | Alfa Name',
  description:
    'Browse curated domain name ideas organized by industry category, including startups, AI tools, real estate, consulting, cafes, podcasts, and local services.',
  h1: 'Domain Name Ideas by Category',
  intro:
    'Explore browseable topic hubs modeled for founders, small businesses, and domain investors. Every guide pairs 24 deduplicated naming concepts with practical tips, FAQs, and a pre-filled generator launch.',
  primaryKeyword: 'domain name ideas by category',
  longTailKeywords: [
    'browseable business domain name ideas directory',
    'curated .com .ai and .io naming guides by niche',
    'short brandable two-word and descriptive domain examples',
    'startup local service and creator domain name hub',
    'pre-filled domain generator landing pages free',
  ],
  socialShareText:
    'Browse curated domain name ideas grouped across Business, Tech & AI, Local Services, E-Commerce, Creative, Health, Food, and Consulting on Alfa Name:',
  lastModified: '2026-12-27',
};

/**
 * Single source of truth for all /ideas/[slug] programmatic SEO landing pages.
 * Adding a new landing page only requires appending one typed object to this array.
 */
export const SEO_IDEA_PAGES: SeoIdeaPage[] = [
  // 1. Tech & AI — tech-startup-names
  {
    slug: 'tech-startup-names',
    category: 'Tech & AI',
    title: 'Tech Startup Names',
    h1: 'Tech Startup Domain Name Ideas',
    metaTitle: 'Tech Startup Domain Name Ideas (24 Examples) | Alfa Name',
    metaDescription:
      'Explore 24 clean tech startup domain name ideas grouped by brandable, compound, and descriptive styles. Copy, shortlist, or launch a pre-filled generator.',
    intro:
      'A strong tech startup domain feels crisp in a navigation bar, memorable in a pitch deck, and easy to type after a single podcast mention. The best names avoid cluttered hyphens and rigid feature words so your company can evolve cleanly from MVP to multi-product platform.',
    primaryKeyword: 'tech startup domain name ideas',
    longTailKeywords: [
      'short brandable .com and .io tech startup names',
      'two-word compound SaaS and software company domains',
      'how to name a B2B tech startup with trademark safety',
      'radio-test friendly technology startup domain examples',
      'available startup naming patterns without generic suffixes',
    ],
    socialShareText:
      'Naming a tech startup? Browse 24 brandable, two-word, and descriptive domain examples plus naming formulas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Open Pre-Filled Generator',
      presetSummary: 'SaaS / Tech · Brandable + Two-Word · .com / .io / .ai',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'SaaS / Tech',
        keyword: 'Fast-growing B2B software and developer productivity platform built for modern engineering and product teams',
        styles: ['Brandable/Abstract', 'Two-Word Compound', 'Short & Punchy'],
        tlds: ['.com', '.io', '.ai'],
        maxLength: 12,
      },
    },
    ideas: [
      { domain: 'Kovix.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Five letters with crisp consonant symmetry for hardware or fintech.' },
      { domain: 'Velora.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Smooth vowel rhythm evoking speed and dependable cloud uptime.' },
      { domain: 'Zelva.io', tld: '.io', styleGroup: 'Short & Brandable', note: 'Minimal five-letter identity ideal for developer tooling or APIs.' },
      { domain: 'Cendro.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Subtle core/center root suited for workflow orchestration.' },
      { domain: 'Plivio.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Friendly syllable flow built for messaging, docs, or collaboration.' },
      { domain: 'Tovaro.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Easy to pronounce globally across English and European markets.' },
      { domain: 'Corvix.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Authoritative tone tailored to security, data, or compliance tech.' },
      { domain: 'Dextro.io', tld: '.io', styleGroup: 'Short & Brandable', note: 'Clean engineering cue highlighting precision and automation.' },
      { domain: 'LedgerLoop.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clear recurring billing and reconciliation metaphor in ten letters.' },
      { domain: 'SyncDock.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Tactile integration imagery for data connectors and ETL tools.' },
      { domain: 'StackRelay.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Strong message-passing and webhook reliability framing.' },
      { domain: 'SignalBench.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Credible product name for testing, QA, and performance profiling.' },
      { domain: 'BriefBeam.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Light, punchy pair for async status digests and team notes.' },
      { domain: 'CoreRelay.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Nine letters, sharp enterprise positioning for cloud routing.' },
      { domain: 'TrackSlate.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clean visual image suited for sprint planning and issue tracking.' },
      { domain: 'NodeTrellis.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Architectural metaphor for distributed cloud services.' },
      { domain: 'CloudOpsHub.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Straightforward promise for infrastructure monitoring teams.' },
      { domain: 'ApiMonitor.io', tld: '.io', styleGroup: 'Keyword / Descriptive', note: 'Immediately tells technical buyers the exact core capability.' },
      { domain: 'TeamRoadmap.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'High-clarity keyword domain for product planning SaaS.' },
      { domain: 'ChurnShield.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Strong ROI framing for retention and failed-payment recovery.' },
      { domain: 'DeployFast.io', tld: '.io', styleGroup: 'Keyword / Descriptive', note: 'Action-first developer promise ideal for CI/CD platforms.' },
      { domain: 'DataPipeline.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'Clean category anchor for B2B analytics and warehouse tooling.' },
      { domain: 'StatusBoard.io', tld: '.io', styleGroup: 'Keyword / Descriptive', note: 'Descriptive reliability tool fit for DevOps and SRE buyers.' },
      { domain: 'QuotaTrack.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct value signal for sales ops and revenue forecasting.' },
    ],
    namingTips: [
      { title: 'Aim for 5–12 characters before the dot', description: 'Short names fit cleanly in GitHub orgs, browser tabs, mobile headers, and `name@company.com` addresses.' },
      { title: 'Pass the spoken radio test', description: 'Read the name aloud on a call and confirm listeners spell it correctly without asking for hyphens or double letters.' },
      { title: 'Avoid locking into a single feature', description: 'Abstract roots or flexible noun pairs leave room to launch new modules without paying for a rebrand later.' },
      { title: 'Screen trademarks before building', description: 'Check USPTO/EUIPO databases and package registries early so you do not invest in a conflicting mark.' },
    ],
    faq: [
      { question: 'Should a tech startup choose .com, .io, or .ai?', answer: '.com delivers the strongest default trust for broad enterprise buyers, while .io and .ai remain widely accepted for developer tools and AI-native software.' },
      { question: 'Are invented names better than two-word compounds?', answer: 'Invented names are easier to trademark and keep ultra-short, while two-word compounds explain your product value faster in cold outreach and search ads.' },
      { question: 'How do I check if matching handles are free?', answer: 'Verify domain registration, GitHub org names, and social handles together before ordering brand assets or printing conference merch.' },
    ],
    relatedSlugs: ['ai-tool-names', 'agency-names', 'consulting-business-names', 'ecommerce-store-names', 'podcast-names', 'online-course-names'],
  },

  // 2. Tech & AI — ai-tool-names
  {
    slug: 'ai-tool-names',
    category: 'Tech & AI',
    title: 'AI Tool Names',
    h1: 'AI Tool Domain Name Ideas',
    metaTitle: 'AI Tool Domain Name Ideas (.ai & .com) | Alfa Name',
    metaDescription:
      'Browse 24 modern AI tool domain name ideas for agents, evals, RAG, and workflow copilots. Grouped by naming style with tips, FAQs, and pre-filled generator.',
    intro:
      'AI buyers scroll past endless clones prefixed with "Auto" or "GPT". Strong AI tool domains pair grounded engineering metaphors (drift, vector, ledger, beacon, anvil) with short .ai or .com extensions that stay credible long after hype cycles move on.',
    primaryKeyword: 'AI tool domain name ideas',
    longTailKeywords: [
      'modern .ai domain names for agents and evaluation tools',
      'short brandable AI SaaS tool name examples',
      'two-word AI copilot and RAG domain formulas',
      'avoiding generic GPT prefixes when naming AI software',
      'best extensions for B2B artificial intelligence tools',
    ],
    socialShareText:
      'Launching an AI tool? Skip generic prefixes and explore 24 crisp .ai and .com domain ideas across agents, evals, and RAG:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Open AI Name Generator',
      presetSummary: 'AI / Crypto · Short & Compound · .ai / .com / .io',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'AI / Crypto',
        keyword: 'Focused AI tool for agent automation, prompt evaluation, structured retrieval, and developer workflows',
        styles: ['Brandable/Abstract', 'Two-Word Compound', 'Short & Punchy'],
        tlds: ['.ai', '.com', '.io'],
        maxLength: 13,
      },
    },
    ideas: [
      { domain: 'Nuvio.ai', tld: '.ai', styleGroup: 'Short & Brandable', note: 'Clean five-letter "new vision" cue tailored for modern AI tools.' },
      { domain: 'Solariq.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Pairs bright clarity with a subtle intelligence suffix.' },
      { domain: 'Verbio.ai', tld: '.ai', styleGroup: 'Short & Brandable', note: 'Natural fit for voice, writing, translation, or chat tools.' },
      { domain: 'Kairo.ai', tld: '.ai', styleGroup: 'Short & Brandable', note: 'Timeless short root evocative of right-moment automation.' },
      { domain: 'Prysmic.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Distinctive twist on prism suited for multimodal or vision AI.' },
      { domain: 'Vexlo.io', tld: '.io', styleGroup: 'Short & Brandable', note: 'Punchy technical cadence ideal for fast inference SDKs.' },
      { domain: 'Lumaq.ai', tld: '.ai', styleGroup: 'Short & Brandable', note: 'Light-inspired root paired with a crisp tech ending.' },
      { domain: 'NexoLab.ai', tld: '.ai', styleGroup: 'Short & Brandable', note: 'Signals connection and applied machine learning experimentation.' },
      { domain: 'EvalDrift.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Speaks directly to prompt regression and model drift tracking.' },
      { domain: 'VectorMint.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Strong identity for embedding stores and semantic indexing.' },
      { domain: 'OpsKernel.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Low-level engineering authority for agent runtimes.' },
      { domain: 'GraphQuill.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Smart pairing for citation engines and knowledge graphs.' },
      { domain: 'SynthLedger.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Enterprise positioning for automated audit and finance AI.' },
      { domain: 'AgentVerve.ai', tld: '.ai', styleGroup: 'Two-Word / Compound', note: 'Energetic two-word name built for autonomous workflow agents.' },
      { domain: 'TokenAnvil.io', tld: '.io', styleGroup: 'Two-Word / Compound', note: 'Tactile developer metaphor for forging prompts and fine-tunes.' },
      { domain: 'SignalCairn.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Calm, grounded metaphor for decision intelligence software.' },
      { domain: 'PromptBench.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Clear benchmark positioning for LLM QA and comparisons.' },
      { domain: 'VoiceNotes.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Self-explanatory domain for audio transcription and summaries.' },
      { domain: 'DocsSearch.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Direct category match for internal RAG knowledge search.' },
      { domain: 'CodeReview.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Clear developer promise for automated pull-request feedback.' },
      { domain: 'SlideDraft.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Instant benefit cue for deck generation and presentation AI.' },
      { domain: 'QueryStudio.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Focused workspace fit for natural-language SQL and analytics.' },
      { domain: 'AudioClean.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Exact-intent utility name for noise removal and mastering.' },
      { domain: 'EvalHarbor.ai', tld: '.ai', styleGroup: 'Keyword / Descriptive', note: 'Protective framing for safety guardrails and compliance testing.' },
    ],
    namingTips: [
      { title: 'Skip trendy model acronyms', description: 'Avoid tying your brand to a specific model version or buzzword so your name stays fresh over the next five years.' },
      { title: 'Balance .ai budget with renewal planning', description: '.ai renewals are higher and billed in two-year increments. Confirm your budget and keep an eye on the matching .com.' },
      { title: 'Anchor around the human outcome', description: 'Descriptive names highlighting clarity, speed, safety, or review help non-technical buyers trust your tool faster.' },
      { title: 'Verify uniqueness in GitHub and Product Hunt', description: 'AI tools launch daily — quick duplicate searches prevent confusion on launch day and in trademark filings.' },
    ],
    faq: [
      { question: 'Is .ai worth the higher renewal fee?', answer: 'For B2B developer tools, research products, and agent startups, .ai provides instant category clarity and strong buyer trust despite higher renewal pricing.' },
      { question: 'When should an AI tool pick .com instead?', answer: 'Consumer apps, traditional SMB software, and education products often convert more cold visitors on .com because everyday users still type .com by habit.' },
      { question: 'How many words should an AI domain contain?', answer: 'One coined word or two crisp short words (6–13 characters total) outperform longer descriptive phrases on dashboards and browser extensions.' },
    ],
    relatedSlugs: ['tech-startup-names', 'agency-names', 'consulting-business-names', 'online-course-names', 'ecommerce-store-names', 'podcast-names'],
  },

  // 3. Business & Startups — real-estate-names
  {
    slug: 'real-estate-names',
    category: 'Business & Startups',
    title: 'Real Estate Names',
    h1: 'Real Estate Domain Name Ideas',
    metaTitle: 'Real Estate Domain Name Ideas & .com Examples | Alfa Name',
    metaDescription:
      'Discover 24 high-trust real estate domain name ideas for brokerages, teams, and property investors. Grouped by naming style with tips and pre-filled generator.',
    intro:
      'Drivers passing a listing sign only have two seconds to read and recall a web address. Great real estate domains communicate local authority, architectural taste, and long-term trust — while allowing your team to scale beyond a single founding surname.',
    primaryKeyword: 'real estate domain name ideas',
    longTailKeywords: [
      'modern real estate team and brokerage name examples',
      'short .com domain ideas for property management and investors',
      'yard-sign friendly real estate naming formulas',
      'luxury and residential realty group domain ideas',
      'how to pick a scalable real estate brand name',
    ],
    socialShareText:
      'Building a real estate team or brokerage? Browse 24 yard-sign-ready domain name ideas across brandable, compound, and descriptive styles:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Real Estate Names',
      presetSummary: 'Real Estate · Compound + Brandable · .com / .co / .org',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Real Estate',
        keyword: 'Modern residential and luxury real estate brokerage helping buyers, sellers, and property investors',
        styles: ['Two-Word Compound', 'Brandable/Abstract', 'Short & Punchy'],
        tlds: ['.com', '.co', '.org'],
        maxLength: 16,
      },
    },
    ideas: [
      { domain: 'Homeward.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Warm eight-letter brand built for modern buyer-first experiences.' },
      { domain: 'Keyline.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Sharp minimalist name suited for sleek yard signs and mobile apps.' },
      { domain: 'Parcelly.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Playful land, lot, and off-market investor positioning.' },
      { domain: 'Hearthio.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Evokes home warmth with a contemporary digital platform feel.' },
      { domain: 'Domusly.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Classic Latin "home" root tailored to upscale residential care.' },
      { domain: 'Acrea.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Short rural, ranch, and acreage sales identity.' },
      { domain: 'Livenza.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Elevated European cadence suited for luxury condo developments.' },
      { domain: 'Plotra.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Crisp six-letter brand for commercial land analytics.' },
      { domain: 'PorchAndKey.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Approachable first-time homebuyer imagery with easy recall.' },
      { domain: 'BeaconBlock.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Punchy commercial and mixed-use investment identity.' },
      { domain: 'IronwoodRealty.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Solid luxury tone that pairs cleanly with dark signage.' },
      { domain: 'BrickAndBeam.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Strong appeal for buyers of historic and renovated properties.' },
      { domain: 'CornerLotGroup.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Authentic real estate idiom with warm neighborhood appeal.' },
      { domain: 'ParcelWise.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Smart analytical positioning for rental and flip portfolios.' },
      { domain: 'NextKeyGroup.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Energetic identity suited to growing millennial buyer teams.' },
      { domain: 'OakStreetHomes.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Timeless suburban charm easy to scale across adjacent ZIP codes.' },
      { domain: 'ClearTitleTeam.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Directly reassures sellers seeking smooth, reliable closings.' },
      { domain: 'MetroHomeListings.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clean IDX portal anchor built for local buyer search intent.' },
      { domain: 'PrimeCondoGroup.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Focused urban positioning for downtown high-rise specialists.' },
      { domain: 'CoastalEstates.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Elevated waterfront and vacation-home brokerage clarity.' },
      { domain: 'FairOfferHomes.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'High-trust phrasing for direct-buy and off-market acquisitions.' },
      { domain: 'RentalYieldPro.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Targeted keyword signal for investor advisory and management.' },
      { domain: 'NorthstarRealty.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Classic advisory guidance imagery suited for regional growth.' },
      { domain: 'HarborPropertyCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Balanced commercial and residential management credibility.' },
    ],
    namingTips: [
      { title: 'Build beyond a single surname', description: 'Top-producing agents prefer joining a strong shared brand over working solely under a founder’s last name.' },
      { title: 'Check state advertising compliance', description: 'Verify local real estate commission rules on words like "Realty", "Group", and "Team" before printing signs.' },
      { title: 'Optimize for fast drive-by legibility', description: 'Drop hyphens and keep total length concise so drivers can recall your URL at the next traffic light.' },
      { title: 'Pair with neighborhood landing pages', description: 'A clean main .com lets you create dedicated guides and listings for every subdivision you serve.' },
    ],
    faq: [
      { question: 'Should a real estate team include its city in the domain?', answer: 'If you exclusively target one metro, adding your city reinforces local authority immediately. Multi-region brokerages usually choose a flexible brandable name.' },
      { question: 'Why is .com so important for real estate?', answer: 'Homebuyers overwhelmingly expect .com on yard signs, postcards, and billboards — alternative extensions risk losing direct traffic.' },
      { question: 'Should I check trademark conflicts outside real estate?', answer: 'Focus primarily on brokerage, property management, and lending classes in your country, while avoiding well-known national marks.' },
    ],
    relatedSlugs: ['consulting-business-names', 'agency-names', 'plumbing-business-names', 'dallas-roofer-names', 'tech-startup-names', 'coffee-shop-names'],
  },

  // 4. Business & Startups — agency-names
  {
    slug: 'agency-names',
    category: 'Business & Startups',
    title: 'Agency Names',
    h1: 'Agency Domain Name Ideas',
    metaTitle: 'Agency Domain Name Ideas for Studios & Firms | Alfa Name',
    metaDescription:
      'Browse 24 refined digital, design, SEO, and marketing agency domain name ideas. Includes copy/shortlist actions, tips, FAQs, and pre-filled generator.',
    intro:
      'Prospective clients treat your agency domain as your first design sample. Clean, grounded words like Studio, Form, Measure, Craft, and Line signal calm competence on proposals and email signatures without aging like hype buzzwords.',
    primaryKeyword: 'agency domain name ideas',
    longTailKeywords: [
      'creative digital agency and branding studio name ideas',
      'short .com names for performance marketing agencies',
      'modern SEO and web development firm domain examples',
      'scalable boutique agency naming tips without niche lock-in',
      'executive-friendly agency email domain formats',
    ],
    socialShareText:
      'Pitching ambitious clients? Explore 24 refined digital, creative, and marketing agency domain ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'two-words',
      ctaLabel: 'Open Two-Word Blender',
      presetSummary: 'Two-Word Mode · Short Compounds · .com / .co / .io',
      compoundInitialState: {
        part1: {
          sourceType: 'wordlist',
          presetId: 'power-words',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        part2: {
          sourceType: 'wordlist',
          presetId: 'consulting',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        filters: {
          wordOrder: 'natural',
          length: 'short',
          popularity: 'any',
          shorten: 'off',
          extensions: ['.com', '.co', '.io'],
          availableOnly: true,
        },
      },
    },
    ideas: [
      { domain: 'Gridline.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Swiss-grid nod that immediately speaks to design directors.' },
      { domain: 'Draftly.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Clean creative identity taking concepts from sketch to launch.' },
      { domain: 'FormaCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Short architectural elegance suited for brand identity work.' },
      { domain: 'Avento.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Forward momentum feel for campaigns, launches, and events.' },
      { domain: 'Kandor.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Honest, direct tone that stands out against agency jargon.' },
      { domain: 'VectorHaus.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Classic European studio energy in ten crisp letters.' },
      { domain: 'CairnCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Minimalist guiding-landmark brand for advisory retainers.' },
      { domain: 'CrispLab.io', tld: '.io', styleGroup: 'Short & Brandable', note: 'Focused experimentation vibe for CRO and product design teams.' },
      { domain: 'SignalAndForm.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Pairs analytical strategy with visual craft cleanly.' },
      { domain: 'BrightMargin.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clever double meaning for paid media and revenue growth.' },
      { domain: 'LaunchBench.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Hands-on builder vibe for MVP sprints and startup sites.' },
      { domain: 'DraftAndBuild.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clear end-to-end promise from Figma systems to live code.' },
      { domain: 'FormatAndFlow.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Natural cadence suited for UX and design-system specialists.' },
      { domain: 'AnchorAndInk.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Editorial character crafted for messaging and copywriting firms.' },
      { domain: 'GoodMeasureLab.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Signals rigorous attribution, analytics, and conversion proof.' },
      { domain: 'CrispCanvas.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Visual promise suited for web design and brand refresh shops.' },
      { domain: 'PlainSightSEO.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct visibility hook for organic search consultancies.' },
      { domain: 'NorthlineStudio.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Balanced direction and craft for multidisciplinary retainers.' },
      { domain: 'PeakFunnelCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Outcome-driven B2B demand-gen and lifecycle marketing focus.' },
      { domain: 'ClearCraftMedia.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Transparent video, podcast, and social production identity.' },
      { domain: 'SteadyGrowthCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Calm counter-position to hype-heavy growth-hacking firms.' },
      { domain: 'TrueScaleMedia.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Confident media-buying identity for e-commerce brands.' },
      { domain: 'CraftedClicks.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Friendly PPC and landing-page optimization positioning.' },
      { domain: 'HarborCreative.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Safe, trusted partner energy for regional and DTC accounts.' },
    ],
    namingTips: [
      { title: 'Retire dated buzzwords', description: 'Avoid words like "Ninja", "Guru", or "Rockstar" that lower credibility during enterprise procurement reviews.' },
      { title: 'Keep client email addresses short', description: 'Your team sends hundreds of proposals and follow-ups weekly; concise domains read sharper on mobile screens.' },
      { title: 'Allow room to expand services', description: 'Many SEO shops grow into paid media, design, or CRO — choose an umbrella name that accommodates future retainers.' },
      { title: 'Check existing agency trademarks', description: 'Search design and marketing service classes to ensure another agency is not operating under the exact same name.' },
    ],
    faq: [
      { question: 'Should an agency use .com or .co?', answer: '.com remains the gold standard for cold email trust and executive referrals, while .co works well for modern boutique studios if the .com is priced out of reach.' },
      { question: 'Should I put "Digital" or "Agency" inside the name?', answer: 'Only when the shorter root is taken. Using "Studio", "Co", "Lab", or "Media" often sounds more refined while preserving clarity.' },
      { question: 'Abstract vs descriptive: which wins clients faster?', answer: 'Descriptive names earn quicker clarity in cold outbound; visual compounds differentiate better once referrals and case studies drive growth.' },
    ],
    relatedSlugs: ['consulting-business-names', 'tech-startup-names', 'ai-tool-names', 'podcast-names', 'ecommerce-store-names', 'real-estate-names'],
  },

  // 5. Education & Consulting — consulting-business-names
  {
    slug: 'consulting-business-names',
    category: 'Education & Consulting',
    title: 'Consulting Business Names',
    h1: 'Consulting Business Domain Name Ideas',
    metaTitle: 'Consulting Business Domain Name Ideas | Alfa Name',
    metaDescription:
      'Explore 24 authoritative consulting firm domain name ideas across strategy, operations, finance, and advisory. Copy, shortlist, or open the generator.',
    intro:
      'Executive buyers hire consultants for judgment, calm authority, and measurable outcomes. The most credible consulting domains favor understated nouns — Advisory, Meridian, Ledger, Compass, Bridge — over flashy adjectives or personal nicknames.',
    primaryKeyword: 'consulting business domain name ideas',
    longTailKeywords: [
      'professional strategy and management consulting firm names',
      'authoritative .com domain ideas for independent consultants',
      'B2B operations finance and HR advisory company names',
      'how to name a consulting practice beyond your own name',
      'short clean advisory brand names with trademark clarity',
    ],
    socialShareText:
      'Launching an advisory or consulting firm? Explore 24 executive-ready domain name ideas across brandable, compound, and descriptive styles:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'two-words',
      ctaLabel: 'Open Consulting Blender',
      presetSummary: 'Two-Word Mode · Consulting Wordlist · .com / .co / .org',
      compoundInitialState: {
        part1: {
          sourceType: 'wordlist',
          presetId: 'trust-luxury',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        part2: {
          sourceType: 'wordlist',
          presetId: 'consulting',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        filters: {
          wordOrder: 'natural',
          length: 'any',
          popularity: 'any',
          shorten: 'off',
          extensions: ['.com', '.co', '.org'],
          availableOnly: true,
        },
      },
    },
    ideas: [
      { domain: 'Vantora.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Subtle "vantage" root suited for executive strategy counsel.' },
      { domain: 'AldenCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Understated heritage tone that ages gracefully over decades.' },
      { domain: 'Brampton.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Classic partnership polish without feeling stiff or dated.' },
      { domain: 'KestrelHQ.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Sharp bird-of-prey clarity ideal for risk and analytics firms.' },
      { domain: 'VeritasCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Timeless truth-and-integrity anchor for board advisory.' },
      { domain: 'Sovere.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Elevated boutique feel for founder and family-office counsel.' },
      { domain: 'CorvusHQ.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Memorable, distinctive root suited to security or turnaround work.' },
      { domain: 'Meridian.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Crisp global benchmark feel for cross-border operations.' },
      { domain: 'ClearMargin.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Speaks directly to EBITDA, pricing, and financial discipline.' },
      { domain: 'BridgePoint.co', tld: '.co', styleGroup: 'Two-Word / Compound', note: 'Visual connector metaphor for M&A and change management.' },
      { domain: 'CompassRule.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Balanced strategic direction with operational rigor.' },
      { domain: 'StonebridgeCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Established institutional confidence for mid-market clients.' },
      { domain: 'NorthstarOps.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Modern fractional-COO and supply-chain positioning.' },
      { domain: 'SummitLedger.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Strong fractional-CFO and financial modeling authority.' },
      { domain: 'PlainSightOps.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clear promise to uncover hidden operational bottlenecks.' },
      { domain: 'HarborLogic.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Calm analytical posture for regulated industry advisors.' },
      { domain: 'ClarityAdvisory.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct executive benefit with effortless spoken clarity.' },
      { domain: 'ApexStrategyCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Classic C-suite boardroom positioning ready for RFPs.' },
      { domain: 'RevOpsPartners.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Explicit category match for B2B sales and HubSpot systems.' },
      { domain: 'ScaleAdvisory.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'Crisp focus on growth-stage startups from Series A onward.' },
      { domain: 'TalentBridgeCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clean fit for organizational design and executive coaching.' },
      { domain: 'RiskGuardGroup.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct enterprise fit for compliance and governance audits.' },
      { domain: 'PricingCounsel.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'High-ROI niche positioning for SaaS and B2B monetization.' },
      { domain: 'GrowthLedgerCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Bridges go-to-market strategy with unit-economics rigor.' },
    ],
    namingTips: [
      { title: 'Favor calm, timeless nouns', description: 'Understated names win more trust with CFOs and boards than superlatives like "Ultimate" or "Unstoppable".' },
      { title: 'Plan for hiring partners later', description: 'A firm name beyond your personal surname keeps the business sellable and welcoming for senior hires.' },
      { title: 'Keep domain length clean for decks', description: 'Short .com domains fit cleanly in slide footers, NDA headers, and email signatures across enterprise clients.' },
      { title: 'Verify domain and LinkedIn parity', description: 'Check LinkedIn company page availability and trademark classes so prospects find your exact practice on first search.' },
    ],
    faq: [
      { question: 'Should independent consultants use their own name or a firm name?', answer: 'Using your own name works for solo thought leadership; a firm name is stronger when you plan to add associates, sell retainers, or exit later.' },
      { question: 'Which extension fits consulting best?', answer: '.com is strongly preferred for corporate email trust, firewall deliverability, and formal vendor onboarding.' },
      { question: 'How descriptive should a consulting domain be?', answer: 'Pairing one distinctive anchor word with "Advisory", "Partners", or "Ops" strikes the best balance between memorability and immediate clarity.' },
    ],
    relatedSlugs: ['agency-names', 'online-course-names', 'real-estate-names', 'tech-startup-names', 'ai-tool-names', 'podcast-names'],
  },

  // 6. Education & Consulting — online-course-names
  {
    slug: 'online-course-names',
    category: 'Education & Consulting',
    title: 'Online Course Names',
    h1: 'Online Course & EdTech Domain Name Ideas',
    metaTitle: 'Online Course & EdTech Domain Name Ideas | Alfa Name',
    metaDescription:
      'Discover 24 engaging online course, academy, and cohort learning domain name ideas. Includes naming tips, FAQs, and a pre-filled domain generator.',
    intro:
      'Students choose courses that feel structured, welcoming, and practical. Clean learning domains pair approachable academic roots (Academy, Camp, Craft, Path, Study) with short .com or .org extensions that inspire confidence on checkout pages.',
    primaryKeyword: 'online course domain name ideas',
    longTailKeywords: [
      'creative academy and cohort program name ideas',
      'short EdTech and tutoring platform domain examples',
      'memorable names for skill bootcamps and workshops',
      'how to pick a .com domain for online learning brands',
      'naming tips for creator-led education businesses',
    ],
    socialShareText:
      'Building a course, cohort, or tutoring brand? Explore 24 clear, memorable online course domain name ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.8',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Course Names',
      presetSummary: 'Education · Brandable + Compound · .com / .org / .co',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Education',
        keyword: 'Practical online learning academy and hands-on cohort courses teaching modern career and creative skills',
        styles: ['Two-Word Compound', 'Brandable/Abstract', 'Short & Punchy'],
        tlds: ['.com', '.org', '.co'],
        maxLength: 16,
      },
    },
    ideas: [
      { domain: 'LuminaHQ.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Warm light metaphor representing insight and mastery.' },
      { domain: 'Learnlo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Friendly seven-letter brand built for micro-learning apps.' },
      { domain: 'Skillra.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Crisp, modern career-upskilling tone easy to remember.' },
      { domain: 'Mentorly.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Human-centered coaching and office-hours positioning.' },
      { domain: 'Clevra.org', tld: '.org', styleGroup: 'Short & Brandable', note: 'Playful smart root ideal for nonprofit or K–12 initiatives.' },
      { domain: 'Studia.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Clean European academic feel for design and language hubs.' },
      { domain: 'Coursio.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Approachable platform name suited to creator marketplaces.' },
      { domain: 'Edvanta.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Blends education with advantage for professional training.' },
      { domain: 'SkillForge.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Hands-on mastery imagery ideal for technical bootcamps.' },
      { domain: 'BrightPath.org', tld: '.org', styleGroup: 'Two-Word / Compound', note: 'Warm guidance metaphor suited for career transitions.' },
      { domain: 'StudyHearth.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Cozy peer-community tone for async study groups.' },
      { domain: 'CraftCohort.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Sharp live-workshop framing with high-accountability energy.' },
      { domain: 'ChalkAndCode.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Memorable pairing for math, computer science, or educators.' },
      { domain: 'LessonCraft.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Direct appeal for curriculum builders and teaching templates.' },
      { domain: 'FieldGuideEd.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Evergreen practical reference energy over dry lectures.' },
      { domain: 'FirstStepLab.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Encouraging starting point for complete beginners.' },
      { domain: 'DesignAcademy.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'Clear creative curriculum focus for UX and UI students.' },
      { domain: 'CodeBootcamp.org', tld: '.org', styleGroup: 'Keyword / Descriptive', note: 'Straightforward trust cue for career-ready engineering tracks.' },
      { domain: 'FluencySchool.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Immediate promise for language tutors and speaking clubs.' },
      { domain: 'WritingWorkshop.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'Welcoming space for essayists, marketers, and authors.' },
      { domain: 'FinanceCourses.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'High-intent keyword home for modeling and investing lessons.' },
      { domain: 'TutorMatchPro.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear directory signal for 1-on-1 student instruction.' },
      { domain: 'ExamPrepHub.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct search match for certification and licensing tests.' },
      { domain: 'CreatorClasses.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clean umbrella for video, podcast, and newsletter workshops.' },
    ],
    namingTips: [
      { title: 'Sell the transformation, not the syllabus', description: 'Names implying progress, fluency, or craft motivate learners faster than dry software jargon.' },
      { title: 'Keep student login URLs effortless', description: 'Returning students type your portal URL weekly; short letter-only domains cut login friction.' },
      { title: 'Match .org vs .com to your audience', description: 'Nonprofits, open curricula, and community initiatives shine on .org; commercial academies convert strongest on .com.' },
      { title: 'Leave room for future courses', description: 'Pick an umbrella academy name if you plan to launch multiple topics rather than locking into a single course title.' },
    ],
    faq: [
      { question: 'Should I register a separate domain for each course?', answer: 'Usually no. Hosting courses under one main academy domain builds stronger SEO authority and makes cross-selling repeat students effortless.' },
      { question: 'Is .com or .academy better for online courses?', answer: '.com still wins higher checkout trust across global learners, though .academy works well as a concise branded redirect.' },
      { question: 'How long should an EdTech domain be?', answer: 'Keep it between 7 and 15 characters before the dot so certificates, share links, and slide headers look crisp.' },
    ],
    relatedSlugs: ['consulting-business-names', 'podcast-names', 'ai-tool-names', 'tech-startup-names', 'fitness-studio-names', 'agency-names'],
  },

  // 7. Local Services — plumbing-business-names
  {
    slug: 'plumbing-business-names',
    category: 'Local Services',
    title: 'Plumbing Business Names',
    h1: 'Plumbing Business Domain Name Ideas',
    metaTitle: 'Plumbing Business Domain Name Ideas | Alfa Name',
    metaDescription:
      'Browse 24 trustworthy plumbing business domain name ideas built for trucks, local SEO, and urgent homeowner calls. Launch the pre-filled generator now.',
    intro:
      'Homeowners facing a burst pipe choose fast and trust clarity. A great plumbing domain reads cleanly on a service van at 40 mph, sounds dependable on a voicemail, and lands directly on a hyphen-free .com address.',
    primaryKeyword: 'plumbing business domain name ideas',
    longTailKeywords: [
      'trustworthy plumbing company names with .com ideas',
      'short emergency plumber names for service vans',
      'drain cleaning and water heater domain formulas',
      'local SEO plumbing business names without hyphens',
      'modern residential home service naming tips',
    ],
    socialShareText:
      'Starting or rebranding a plumbing business? Browse 24 van-ready, trustworthy plumbing domain name ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Plumbing Names',
      presetSummary: 'Local Services · Two-Word + Exact SEO · .com / .co / .net',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Local Business / Restaurants',
        keyword: 'Reliable residential and emergency plumbing, drain cleaning, and water heater repair company',
        styles: ['Two-Word Compound', 'Exact-Match SEO', 'Short & Punchy'],
        tlds: ['.com', '.co', '.net'],
        maxLength: 18,
      },
    },
    ideas: [
      { domain: 'SteadyTap.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Nine letters, warm homeowner tone easy to remember after one ad.' },
      { domain: 'ValveCraft.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Modern residential-and-commercial craftsmanship identity.' },
      { domain: 'Pipely.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Friendly digital-first booking vibe for urban service calls.' },
      { domain: 'Flowry.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Soft, modern water-service brand adaptable beyond plumbing.' },
      { domain: 'Plumblix.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Memorable short twist built for clean uniform embroidery.' },
      { domain: 'Mainline.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Authoritative eight-letter fit for sewer and trenchless work.' },
      { domain: 'Tapwise.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Crisp efficiency feel suited to filtration and smart valves.' },
      { domain: 'SpigotCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Friendly, unpretentious neighborhood service recall.' },
      { domain: 'CopperLineCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Classic copper piping nod conveying durable workmanship.' },
      { domain: 'BrightBasin.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Fresh kitchen-and-bath remodel framing with radio-test clarity.' },
      { domain: 'BlueWrenchCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Visual emblem pairing effortlessly with uniforms and trucks.' },
      { domain: 'GoodFlowHome.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Broad umbrella if you expand into HVAC or electrical later.' },
      { domain: 'PeakPressureCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Action-first name ideal for hydro-jetting and boiler diagnostics.' },
      { domain: 'QuickShutoff.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Urgent hook crafted for 24-hour burst-pipe dispatch.' },
      { domain: 'OakRidgePipe.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Timeless regional feel suited for suburban family trust.' },
      { domain: 'SolidSealPro.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Reassures callers needing leak detection and waterproof fixes.' },
      { domain: 'ClearFlowPlumbing.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Signals unobstructed lines and transparent local pricing.' },
      { domain: 'SwiftDrainService.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct SEO match for emergency clog and sewer clearing.' },
      { domain: 'TrueMainPlumbing.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Strong authority for repipes and main sewer replacements.' },
      { domain: 'FirstCallPlumbers.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Top-of-mind recall cue for urgent mobile searchers.' },
      { domain: 'PureLinePlumbing.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Ideal fit if you also install softeners and water filtration.' },
      { domain: 'DirectDrainPros.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear keyword signal for camera inspections and jetting.' },
      { domain: 'KeystonePlumbers.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Foundational, traditional tone winning trust with HOAs.' },
      { domain: 'SummitDrainWorks.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Modern contractor polish backed by heavy trade capability.' },
    ],
    namingTips: [
      { title: 'Design for quick reads on vans and magnets', description: 'Skip clever puns or creative spellings — stressed callers need to type your exact .com on the first try.' },
      { title: 'Avoid hyphens and "247" ambiguity', description: 'Numbers create spoken confusion ("247" vs "24-7") while dashes break verbal referrals.' },
      { title: 'Leave room for adjacent home trades', description: 'Pairing a clean visual word with "Home" or "Mechanical" avoids rebranding if you add HVAC later.' },
      { title: 'Consider a City + Trade .com for local SEO', description: 'Single-metro crews can compare exact city domains in our Geo Generator to capture urgent local clicks.' },
    ],
    faq: [
      { question: 'Should my plumbing domain include my city?', answer: 'Single-city operators benefit strongly from city modifiers in local pack trust and ad relevance; regional fleets usually select a broader brandable name.' },
      { question: 'Is .com required for a local plumbing company?', answer: 'Yes, it is strongly recommended. Homeowners trust .com automatically and may accidentally visit a competitor owning the matching .com.' },
      { question: 'Can I expand into water heaters or HVAC under the same domain?', answer: 'Absolutely. Choosing a broader name like GoodFlowHome.com or CopperLineCo.com makes multi-trade expansion seamless.' },
    ],
    relatedSlugs: ['dallas-roofer-names', 'real-estate-names', 'coffee-shop-names', 'fitness-studio-names', 'consulting-business-names', 'agency-names'],
  },

  // 8. Local Services — dallas-roofer-names
  {
    slug: 'dallas-roofer-names',
    category: 'Local Services',
    title: 'Dallas Roofer Names',
    h1: 'Dallas Roofer Domain Name Ideas',
    metaTitle: 'Dallas Roofer Domain Name Ideas & Geo .coms | Alfa Name',
    metaDescription:
      'See 24 Dallas and DFW roofing domain name ideas showing how local contractors pick exact-match .com geo domains. Launch the pre-filled Geo Generator.',
    intro:
      'After North Texas hailstorms, homeowners immediately search for local Dallas roofers they can trust — not transient storm chasers. Exact-match and DFW-anchored .com domains instantly reinforce local presence across search ads, door hangers, and insurance inspections.',
    primaryKeyword: 'Dallas roofer domain name ideas',
    longTailKeywords: [
      'exact-match .com geo domains for Dallas roofing contractors',
      'DFW hail and storm restoration domain name examples',
      'suburb roofing domains for Plano Frisco and McKinney',
      'how local roofers use geo domains for PPC landing pages',
      'North Texas contractor local SEO domain naming tips',
    ],
    socialShareText:
      'Running a roofing crew in DFW? Browse 24 Dallas roofer .com geo domain ideas and launch our pre-filled Geo Generator:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.8',
    generatorLaunch: {
      targetTab: 'geo',
      ctaLabel: 'Open Geo Domain Generator',
      presetSummary: 'Geo Mode · Dallas / DFW + Roofing · .com / .co / .net',
      geoInitialState: {
        location: {
          sourceType: 'custom',
          presetId: 'US',
          selectedItems: ['Dallas', 'DFW', 'Plano', 'Frisco'],
          customText: 'Dallas, DFW, Plano, Frisco, McKinney, Irving',
        },
        service: {
          sourceType: 'custom',
          presetId: 'Home Services & Trades',
          selectedItems: ['Roofing', 'Roofers', 'Roof Repair'],
          customText: 'Roofing, Roofers, Roof Repair, Storm Roof, Metal Roof',
        },
        filters: {
          order: 'mixed',
          length: 'any',
          languages: ['English'],
          shorten: 'off',
          extensions: ['.com', '.co', '.net'],
          availableOnly: true,
        },
      },
    },
    ideas: [
      { domain: 'BigDRoof.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Compact Dallas nickname built for bold yard-sign impact.' },
      { domain: 'CrestDFW.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Clean ridge/crest imagery paired with North Texas shorthand.' },
      { domain: 'TopTileTX.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Punchy upscale feel for architectural tile and slate jobs.' },
      { domain: 'RidgeTX.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Seven letters, sharp roof-ridge anchor ready for truck fleets.' },
      { domain: 'HailShield.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Memorable storm-protection cue tailored to Texas hail.' },
      { domain: 'OakCliffCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Local South Dallas pride suited to neighborhood referrals.' },
      { domain: 'TrinityRoof.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Subtle landmark reference with clean eleven-letter symmetry.' },
      { domain: 'LoneRoofTX.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Distinctive Texas nod with effortless phone-call spelling.' },
      { domain: 'DallasRoofPros.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Trustworthy flagship pattern for residential replacements.' },
      { domain: 'DallasStormRoof.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Direct fit for hail inspection and claim-support leads.' },
      { domain: 'PlanoRoofersCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Focused suburban trust signal in Collin County.' },
      { domain: 'FriscoRoofCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Crisp suburban domain targeting booming North DFW homes.' },
      { domain: 'DallasRoofCheck.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Natural conversion hook for free drone hail inspections.' },
      { domain: 'DallasFlatRoof.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Commercial TPO and warehouse maintenance positioning.' },
      { domain: 'DallasMetalRoof.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'High-ticket standing-seam architectural upgrade focus.' },
      { domain: 'DallasRoofQuote.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'High-intent PPC landing asset built for quick estimates.' },
      { domain: 'DFWRoofRepair.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Covers both Dallas and Fort Worth emergency repair search.' },
      { domain: 'NorthTexasRoofing.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Wide regional footprint suited to multi-crew operators.' },
      { domain: 'McKinneyRoofRepair.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Exact suburb match lowering competition on local ads.' },
      { domain: 'IrvingRoofingCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Balances residential neighborhoods and Las Colinas commercial.' },
      { domain: 'ArlingtonRoofPros.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Mid-cities bridge capturing high-volume homeowner inquiries.' },
      { domain: 'RoofingInDallas.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Natural phrase match ideal for search ads and yard signs.' },
      { domain: 'RoofRepairDFW.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Reverse word order unlocking crisp available .com variants.' },
      { domain: 'HighlandParkRoof.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Luxury suburb domain for estate slate and copper work.' },
    ],
    namingTips: [
      { title: 'Signal real local roots immediately', description: 'Pair your Dallas/DFW domain with a real Texas office address, local license details, and regional project photos.' },
      { title: 'Test both City + Service and Service + City', description: 'Switching word order (`RoofRepairDFW` vs `DFWRoofRepair`) often unlocks cleaner available .com domains.' },
      { title: 'Use suburb pages for high-margin pockets', description: 'Plano, Frisco, and Highland Park searches convert higher when mirrored clearly in your landing URLs.' },
      { title: 'Keep emergency domains under 20 chars', description: 'When rain leaks indoors, concise letter-only .coms win more direct visits from magnets and door hangers.' },
    ],
    faq: [
      { question: 'Should a Dallas roofer choose "Dallas" or "DFW"?', answer: '"Dallas" targets higher exact-city query clarity, while "DFW" scales smoothly across Fort Worth and mid-cities service routes.' },
      { question: 'Are geo domains effective for storm-season PPC?', answer: 'Yes. Matching the exact city and service in the display URL boosts homeowner confidence and click-through rates during peak storm demand.' },
      { question: 'Should contractors buy hyphens in geo domains?', answer: 'Avoid hyphens whenever possible — they look spammy to homeowners and reduce referral accuracy.' },
    ],
    relatedSlugs: ['plumbing-business-names', 'real-estate-names', 'fitness-studio-names', 'coffee-shop-names', 'agency-names', 'consulting-business-names'],
  },

  // 9. Lifestyle & Food — coffee-shop-names
  {
    slug: 'coffee-shop-names',
    category: 'Lifestyle & Food',
    title: 'Coffee Shop Names',
    h1: 'Coffee Shop Domain Name Ideas',
    metaTitle: 'Coffee Shop Domain Name Ideas & Cafe .coms | Alfa Name',
    metaDescription:
      'Explore 24 warm coffee shop, espresso bar, and specialty roaster domain name ideas. Grouped by naming style with copy, shortlist, and generator launch.',
    intro:
      'Great coffee shop names evoke warmth, aroma, and neighborhood ritual before the first sip. Short, tactile words look effortless stamped onto cup sleeves, window lettering, and direct-to-consumer coffee bags.',
    primaryKeyword: 'coffee shop domain name ideas',
    longTailKeywords: [
      'modern cafe and specialty coffee roaster name examples',
      'minimalist neighborhood espresso bar domain ideas',
      'warm coffee brand names for bean subscriptions',
      'short cup-sleeve friendly cafe names on .com',
      'how to pick a coffee shop name that scales online',
    ],
    socialShareText:
      'Opening a cafe or specialty roastery? Browse 24 warm, cup-ready coffee shop domain name ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Coffee Shop Names',
      presetSummary: 'Local Business · Compound + Brandable · .com / .co / .shop',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Local Business / Restaurants',
        keyword: 'Warm specialty coffee shop, neighborhood espresso bar, and small-batch roaster selling beans online',
        styles: ['Two-Word Compound', 'Brandable/Abstract', 'Short & Punchy'],
        tlds: ['.com', '.co', '.shop'],
        maxLength: 16,
      },
    },
    ideas: [
      { domain: 'Crema.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Sensory Italian espresso cue in five crisp letters.' },
      { domain: 'Roastio.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Playful modern roastery brand built for online bean clubs.' },
      { domain: 'Koffera.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Distinctive invented name easy to stamp on minimalist bags.' },
      { domain: 'Brevia.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Breezy café rhythm suited for sunlit morning patios.' },
      { domain: 'Tampro.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Insider nod to espresso tamping with sleek punchy length.' },
      { domain: 'Lattis.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Smooth café pronunciation ideal for takeaway windows.' },
      { domain: 'Cuppery.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Inviting hospitality word hinting at specialty tastings.' },
      { domain: 'Sipsy.shop', tld: '.shop', styleGroup: 'Short & Brandable', note: 'Cheerful DTC option for iced cans and cold-brew kits.' },
      { domain: 'QuietPour.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Serene two-word mood ideal for pour-over bars and book cafes.' },
      { domain: 'VelvetCrema.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Rich sensory pairing tailored to specialty espresso menus.' },
      { domain: 'GoldenTamp.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Short barista-craft identity that earns coffee-lover respect.' },
      { domain: 'CedarAndSteam.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Architectural wood-and-espresso aesthetic for interiors.' },
      { domain: 'LanternRoast.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Cozy mood spanning early mornings and late study hours.' },
      { domain: 'KilnAndKettle.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Handmade maker rhythm suited for ceramic mugs and tea.' },
      { domain: 'MeadowPour.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Soft botanical cue great for matcha and seasonal cold brews.' },
      { domain: 'GrainAndGround.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Natural pairing of sourdough bakery and fresh-ground espresso.' },
      { domain: 'CopperMugCafe.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Classic neighborhood comfort immediately recognizable outdoors.' },
      { domain: 'DaybreakRoasters.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Bright morning appeal built for commuters and subscriptions.' },
      { domain: 'StoneMillCoffee.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Grounded artisan credibility with strong packaging appeal.' },
      { domain: 'AmberBeanCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Balanced warmth scaling cleanly to grocery wholesale shelves.' },
      { domain: 'HearthRoasters.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Gathering-place atmosphere anchored in small-batch craft.' },
      { domain: 'SunlitEspresso.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Uplifting daylight identity built for brunch and courtyard cafes.' },
      { domain: 'AlderCoffeeBar.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Crisp timber-inspired signage name with clear café intent.' },
      { domain: 'PorchLightCafe.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Welcoming suburban tone turning first visits into daily habits.' },
    ],
    namingTips: [
      { title: 'Picture it stamped on a 12 oz sleeve', description: 'Short one- or two-word names look cleaner on circular stamps, embossed bags, and awning lettering.' },
      { title: 'Plan for retail bags beyond the counter', description: 'Leaving room for "Roasters" or an open visual word makes selling whole beans online easier later.' },
      { title: 'Align domain and social handles early', description: 'Cafe foot traffic leans heavily on Instagram and TikTok discovery — confirm handle parity before printing menus.' },
      { title: 'Avoid spelling tricks customers mishear', description: 'Swapping "C" for "K" or dropping vowels hurts word-of-mouth referrals and map searches.' },
    ],
    faq: [
      { question: 'Should my cafe name include "Coffee" or "Cafe"?', answer: 'It makes storefront discovery and Google Maps listings instantly clear. Abstract names like QuietPour work best when paired with "Coffee Bar" in your signage subtitle.' },
      { question: 'Is .com or .shop better for selling beans online?', answer: '.com is best for everyday customer recall and wholesale inquiries, while .shop works cleanly as a focused online store fallback.' },
      { question: 'How can I check if a local cafe already uses the name?', answer: 'Search Google Maps, Instagram, and your national trademark registry before signing a lease or paying for signage.' },
    ],
    relatedSlugs: ['ecommerce-store-names', 'podcast-names', 'fitness-studio-names', 'plumbing-business-names', 'dallas-roofer-names', 'real-estate-names'],
  },

  // 10. Creative & Media — podcast-names
  {
    slug: 'podcast-names',
    category: 'Creative & Media',
    title: 'Podcast Names',
    h1: 'Podcast Domain Name Ideas',
    metaTitle: 'Podcast Domain Name Ideas & Show Names | Alfa Name',
    metaDescription:
      'Browse 24 audio-friendly podcast domain name ideas across business, tech, culture, and storytelling. Includes tips, FAQs, and pre-filled generator.',
    intro:
      'Podcast titles face the strictest verbal test in branding: hosts read them out loud on every episode. Crisp, rhythmic names stick in commuters’ heads, look bold inside tiny square app thumbnails, and pair naturally with clean .com hubs for show notes and sponsors.',
    primaryKeyword: 'podcast domain name ideas',
    longTailKeywords: [
      'catchy business and tech podcast name examples',
      'spoken-word friendly podcast title and domain ideas',
      'short storytelling and interview show name formulas',
      'how to pick a podcast domain for newsletters and sponsors',
      'memorable podcast names that stand out in Apple Podcasts',
    ],
    socialShareText:
      'Launching a show? Explore 24 audio-friendly podcast domain name ideas built to pass the spoken outro test:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Podcast Names',
      presetSummary: 'Creative / Media · Brandable + Compound · .com / .co / .io',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Creative / Agency',
        keyword: 'Engaging weekly interview and storytelling podcast for curious builders, founders, and creative listeners',
        styles: ['Two-Word Compound', 'Brandable/Abstract', 'Short & Punchy'],
        tlds: ['.com', '.co', '.io'],
        maxLength: 16,
      },
    },
    ideas: [
      { domain: 'Resonata.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Warm acoustic root suited to essays, music, or deep interviews.' },
      { domain: 'Echoist.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Memorable short title built for culture and media commentary.' },
      { domain: 'Audiora.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Smooth broadcast feel ready to expand into a podcast network.' },
      { domain: 'MicDrop.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Energetic, punchy identity for debate or comedy conversations.' },
      { domain: 'SpokenHQ.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Modern umbrella name for transcripts, clips, and live shows.' },
      { domain: 'Soundly.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Calm seven-letter cadence ideal for wellness or finance audio.' },
      { domain: 'Podline.io', tld: '.io', styleGroup: 'Short & Brandable', note: 'Crisp tech-and-creator news brief identity.' },
      { domain: 'Vocalist.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Clean creator-first framing for founder or author profiles.' },
      { domain: 'QuietAmbition.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Refreshing counter-angle for career and leadership shows.' },
      { domain: 'FounderLedger.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Strong transparent-metrics focus for bootstrapped startups.' },
      { domain: 'ZeroToSteady.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Calm indie business promise standing apart from hype culture.' },
      { domain: 'HonestMetrics.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Direct appeal for marketers tired of inflated case studies.' },
      { domain: 'SideStreetTales.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Vivid documentary imagery for narrative storytelling arcs.' },
      { domain: 'BehindTheBooth.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Classic insider access vibe for media, music, or sports.' },
      { domain: 'ClearCutDaily.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Snappy daily-briefing rhythm designed for morning commutes.' },
      { domain: 'AudioAlmanac.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Rich alliteration tailored to seasonal history or essays.' },
      { domain: 'SecondDraftPod.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Inviting show home for writers, designers, and filmmakers.' },
      { domain: 'NightShiftAudio.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Moody, bingeable late-night documentary positioning.' },
      { domain: 'FieldGuideAudio.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Actionable evergreen framing for tutorials and deep dives.' },
      { domain: 'OpenMicTheory.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Playful format signal for commentary and guest discussions.' },
      { domain: 'MarginNotesShow.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Warm bookish appeal for research and nonfiction reviews.' },
      { domain: 'TableForTwoPod.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Friendly co-hosted banter vibe built for weekly habits.' },
      { domain: 'FreshAnglesPod.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Versatile umbrella letting your topics evolve across seasons.' },
      { domain: 'LongViewAudio.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Measured, authoritative tone for macroeconomics and strategy.' },
    ],
    namingTips: [
      { title: 'Pass the driving outro test', description: 'Say "Find show notes at [Name].com" aloud once. Cut homophones, unusual spellings, and clunky consonant clusters.' },
      { title: 'Design for tiny square cover art', description: 'On mobile podcast apps, two to three bold words stay far more legible than lengthy subtitles.' },
      { title: 'Own your audience beyond directories', description: 'A clean .com gives you a permanent home for email signups, sponsor kits, and searchable transcripts.' },
      { title: 'Search podcast directories for duplicates', description: 'Check Apple Podcasts and Spotify first so new listeners do not accidentally subscribe to an inactive namesake.' },
    ],
    faq: [
      { question: 'Should I put "Pod" or "Show" in my podcast domain?', answer: 'Only when the exact title is taken. Appending "Pod" or "Show" is a clean, pronounceable way to secure an affordable .com without hyphens.' },
      { question: 'Do podcasts really need a standalone domain?', answer: 'Yes. Directories own the feed discovery, while your own domain captures newsletter subscribers, sponsor inquiries, and SEO traffic from episode transcripts.' },
      { question: 'What is a smart length for a podcast domain?', answer: 'Keep it under 15 characters whenever possible so spoken plugs at the end of episodes are effortless to type later.' },
    ],
    relatedSlugs: ['coffee-shop-names', 'online-course-names', 'agency-names', 'tech-startup-names', 'fitness-studio-names', 'ai-tool-names'],
  },

  // 11. E-Commerce & Retail — ecommerce-store-names
  {
    slug: 'ecommerce-store-names',
    category: 'E-Commerce & Retail',
    title: 'E-Commerce Store Names',
    h1: 'E-Commerce Store Domain Name Ideas',
    metaTitle: 'E-Commerce Store Domain Name Ideas | Alfa Name',
    metaDescription:
      'Browse 24 modern e-commerce and DTC store domain name ideas built for packaging, repeat buyers, and Shopify stores. Copy, shortlist, or generate more.',
    intro:
      'Memorable e-commerce domains feel natural printed on a shipping box, clean in a checkout URL, and flexible enough to support new product drops. Short brandable names and crisp two-word pairings earn far stronger repeat recall than narrow SKU keywords.',
    primaryKeyword: 'ecommerce store domain name ideas',
    longTailKeywords: [
      'brandable DTC and Shopify store domain name examples',
      'short .com and .shop names for online retail brands',
      'two-word product store naming formulas that scale',
      'how to pick a clean e-commerce brand name',
      'trademark-friendly online boutique domain ideas',
    ],
    socialShareText:
      'Launching an online store or DTC brand? Browse 24 packaging-ready e-commerce domain name ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.85',
    generatorLaunch: {
      targetTab: 'two-words',
      ctaLabel: 'Open Store Name Blender',
      presetSummary: 'Two-Word Mode · Shop Wordlist · .com / .shop / .co',
      compoundInitialState: {
        part1: {
          sourceType: 'wordlist',
          presetId: 'nature-elements',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        part2: {
          sourceType: 'wordlist',
          presetId: 'shop',
          seedWord: '',
          customWordsText: '',
          filterHint: '',
        },
        filters: {
          wordOrder: 'natural',
          length: 'short',
          popularity: 'any',
          shorten: 'off',
          extensions: ['.com', '.shop', '.co'],
          availableOnly: true,
        },
      },
    },
    ideas: [
      { domain: 'Kanso.shop', tld: '.shop', styleGroup: 'Short & Brandable', note: 'Clean Japanese-inspired minimalism suited for home goods.' },
      { domain: 'Bramli.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Warm, approachable six-letter name great for pets or family.' },
      { domain: 'Veloce.shop', tld: '.shop', styleGroup: 'Short & Brandable', note: 'Fast-moving athletic vibe for cycling, running, or travel gear.' },
      { domain: 'OndaCo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Smooth coastal wave rhythm ideal for swimwear and skincare.' },
      { domain: 'Pebblo.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Tactile friendly sound suited to stationery or everyday carry.' },
      { domain: 'Tactik.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Sharp outdoor, tool, or functional backpack positioning.' },
      { domain: 'Marrow.shop', tld: '.shop', styleGroup: 'Short & Brandable', note: 'Grounded culinary or kitchenware brand with rich character.' },
      { domain: 'Zendo.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Calm home-organization and desk-setup aesthetic.' },
      { domain: 'SparkCrate.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Energetic packaging fit for curated monthly subscription boxes.' },
      { domain: 'PeakPantry.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Alliterative pairing for healthy snacks and kitchen staples.' },
      { domain: 'LinenHouse.co', tld: '.co', styleGroup: 'Two-Word / Compound', note: 'Airy textile elegance built for bedding and loungewear.' },
      { domain: 'SwiftBrim.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Snappy nine-letter rhythm ideal for hats, bottles, or apparel.' },
      { domain: 'BrassAndOak.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Heirloom material pairing for furniture and desk accessories.' },
      { domain: 'MintSupply.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Crisp, clean utility cue suitable for grooming or essentials.' },
      { domain: 'WarmNestCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Cozy DTC angle for candles, throws, and home fragrance.' },
      { domain: 'FieldAndPack.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Durable adventure pairing suited to hiking and travel bags.' },
      { domain: 'DailyCarryShop.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Direct wallet, keychain, and minimalist gear positioning.' },
      { domain: 'SimpleSkinGoods.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear clean-beauty positioning built for repeat refills.' },
      { domain: 'OutdoorGearLab.shop', tld: '.shop', styleGroup: 'Keyword / Descriptive', note: 'Performance-tested focus for camping and trail equipment.' },
      { domain: 'ModernDeskStore.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'High-intent home-office accessories and ergonomic upgrades.' },
      { domain: 'CraftHomeGoods.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Artisan housewares and thoughtful gifting marketplace.' },
      { domain: 'EcoKitchenShop.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear sustainability hook for reusable kitchen essentials.' },
      { domain: 'PetComfortStore.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Approachable keyword store for orthopedic beds and toys.' },
      { domain: 'TravelEssentials.co', tld: '.co', styleGroup: 'Keyword / Descriptive', note: 'Clean category anchor for packing cubes and carry-on kits.' },
    ],
    namingTips: [
      { title: 'Leave room for product line expansion', description: 'Avoid naming a store after one single item (`BlueMugs`) if you plan to add glassware or apparel later.' },
      { title: 'Keep checkout URLs trustworthy', description: '.com maximizes cold paid-social checkout conversion; .shop works nicely for distinctive DTC brands on a tight budget.' },
      { title: 'Test how it looks on packaging tape', description: 'Concise 1–2 word marks print crisply on shipping boxes, thank-you cards, and woven garment tags.' },
      { title: 'Clear trademarks across retail classes', description: 'Search Class 25 (apparel) or Class 35 (online retail) early to protect ad spend and brand equity.' },
    ],
    faq: [
      { question: 'Is .shop safe for e-commerce conversion?', answer: 'Yes, .shop is growing steadily for retail, though .com still delivers the highest baseline trust for first-time buyers arriving from ads.' },
      { question: 'Should I use a descriptive store name or a brandable one?', answer: 'Brandable names stand out better on social feeds and packaging; descriptive names communicate product category faster in search shopping ads.' },
      { question: 'How short should a Shopify store domain be?', answer: 'Target 6–14 characters before the dot so links look neat in Instagram bios and SMS cart-recovery texts.' },
    ],
    relatedSlugs: ['coffee-shop-names', 'fitness-studio-names', 'agency-names', 'tech-startup-names', 'podcast-names', 'ai-tool-names'],
  },

  // 12. Health & Wellness — fitness-studio-names
  {
    slug: 'fitness-studio-names',
    category: 'Health & Wellness',
    title: 'Fitness Studio Names',
    h1: 'Fitness Studio Domain Name Ideas',
    metaTitle: 'Fitness Studio Domain Name Ideas & Gym .coms | Alfa Name',
    metaDescription:
      'Explore 24 energetic fitness studio, Pilates, recovery, and gym domain name ideas. Copy, shortlist, or launch a pre-filled generator with live checks.',
    intro:
      'Boutique fitness members join for community and momentum just as much as equipment. Strong studio domains feel active, look sharp embroidered on hoodies, and keep class-booking URLs effortless on mobile screens.',
    primaryKeyword: 'fitness studio domain name ideas',
    longTailKeywords: [
      'boutique gym pilates and strength studio name examples',
      'cold plunge sauna and recovery lounge domain ideas',
      'short fitness brand names for merch and class apps',
      'available .com domain inspiration for personal trainers',
      'modern yoga and athletic club naming tips',
    ],
    socialShareText:
      'Opening a gym, Pilates room, or recovery studio? Explore 24 energetic fitness studio domain name ideas on Alfa Name:',
    lastModified: '2026-12-27',
    changeFrequency: 'weekly',
    priority: '0.8',
    generatorLaunch: {
      targetTab: 'description',
      ctaLabel: 'Generate Fitness Names',
      presetSummary: 'Health & Wellness · Short + Compound · .com / .app / .co',
      descriptionFormPatch: {
        mode: 'description',
        industry: 'Health & Wellness',
        keyword: 'Boutique strength training, Pilates, and recovery studio focused on community and sustainable performance',
        styles: ['Two-Word Compound', 'Short & Punchy', 'Brandable/Abstract'],
        tlds: ['.com', '.app', '.co'],
        maxLength: 14,
      },
    },
    ideas: [
      { domain: 'GritYard.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Eight letters, gritty turf-and-sled athletic identity.' },
      { domain: 'Endure.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Crisp rallying cry for runners, cyclists, and triathletes.' },
      { domain: 'VigorHQ.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Refined energy well suited to upscale membership clubs.' },
      { domain: 'Calmero.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Warm breathwork, stretch, and calm-recovery phrasing.' },
      { domain: 'Kinetic.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Sleek urban fit for functional movement and reformer rooms.' },
      { domain: 'Flexora.com', tld: '.com', styleGroup: 'Short & Brandable', note: 'Dynamic mobility and stretching brand ready for mobile apps.' },
      { domain: 'TempoFit.co', tld: '.co', styleGroup: 'Short & Brandable', note: 'Rhythmic cadence built for music-driven group sessions.' },
      { domain: 'Liftly.app', tld: '.app', styleGroup: 'Short & Brandable', note: 'Playful modern coaching brand suited to workout tracking.' },
      { domain: 'BellAndBar.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Clean nod to kettlebells and Olympic barbell programming.' },
      { domain: 'ColdAndCedar.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Luxury sauna and cold-plunge contrast therapy mood.' },
      { domain: 'CoreAndCadence.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Poetic pairing bridging Pilates, spin, and conditioning.' },
      { domain: 'MotionFoundry.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Warehouse-gym authority built to scale across locations.' },
      { domain: 'SteadyBurnCo.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Welcoming energy built around sustainable daily consistency.' },
      { domain: 'PrimeSweat.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Punchy promise for focused 45-minute lunch-hour workouts.' },
      { domain: 'SunroomYoga.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Bright architectural imagery matching warm studio photography.' },
      { domain: 'SolidGroundFit.com', tld: '.com', styleGroup: 'Two-Word / Compound', note: 'Approachable tone for strength longevity and beginners.' },
      { domain: 'IronPulseGym.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'High-energy compound tailored to functional strength clubs.' },
      { domain: 'StillFormPilates.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Balanced, controlled tone for reformer and mobility classes.' },
      { domain: 'StrideLabRun.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Data-minded coaching fit for endurance and gait clinics.' },
      { domain: 'TrueAlignStudio.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear posture, rehab, and mindful movement positioning.' },
      { domain: 'ForgeAthletics.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Classic athletic discipline imagery with wide merch appeal.' },
      { domain: 'ResetRecoveryCo.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Clear wellness angle for stretch, massage, and plunge lounges.' },
      { domain: 'ApexRowClub.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Sharp competitive team feel for indoor rowing rooms.' },
      { domain: 'LiftLogicClub.com', tld: '.com', styleGroup: 'Keyword / Descriptive', note: 'Smart evidence-based programming positioning for coaches.' },
    ],
    namingTips: [
      { title: 'Test it on hoodies and booking links', description: 'Short 1–2 word names look cleaner embroidered on apparel and keep class-booking URLs neat on phones.' },
      { title: 'Avoid trapping yourself in one trend', description: 'Flexible anchors like House, Club, Form, or Athletics let you add recovery or strength classes smoothly.' },
      { title: 'Align tone with membership pricing', description: 'Premium Pilates and sauna clubs respond to calm, architectural words; barbell gyms thrive on crisp tactile nouns.' },
      { title: 'Verify local gym name collisions', description: 'Search maps, class apps, and trademarks in fitness classes before finalizing exterior signage.' },
    ],
    faq: [
      { question: 'Should a fitness studio use .com or .app?', answer: 'Use .com for your primary studio website and walk-in referrals; .app is a strong secondary domain if you launch a member coaching app.' },
      { question: 'Do short gym names really help marketing?', answer: 'Yes. Members tag and share short studio names more often on Instagram stories and wear branded merch more proudly.' },
      { question: 'Can personal trainers transition a solo name into a studio?', answer: 'Choosing a scalable studio name early lets you hire additional coaches and build brand value beyond your own schedule.' },
    ],
    relatedSlugs: ['coffee-shop-names', 'ecommerce-store-names', 'online-course-names', 'podcast-names', 'plumbing-business-names', 'dallas-roofer-names'],
  },
];

export function getSeoIdeaBySlug(slug: string): SeoIdeaPage | null {
  const clean = slug.trim().toLowerCase();
  return SEO_IDEA_PAGES.find((page) => page.slug.toLowerCase() === clean) ?? null;
}

export function getSeoIdeasByCategory(category: SeoIdeaCategory): SeoIdeaPage[] {
  return SEO_IDEA_PAGES.filter((page) => page.category === category);
}

/**
 * Mirrors Next.js generateStaticParams() for build-time static prerendering
 * (consumed by scripts/prerender-seo.ts and shared/seoMetadata.ts).
 */
export function getSeoIdeasStaticParams(): Array<{ slug: string }> {
  return SEO_IDEA_PAGES.map((page) => ({ slug: page.slug }));
}

export function getDeduplicatedIdeas(page: SeoIdeaPage): SeoIdeaItem[] {
  const seen = new Set<string>();
  const out: SeoIdeaItem[] = [];
  for (const item of page.ideas) {
    const key = item.domain.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
