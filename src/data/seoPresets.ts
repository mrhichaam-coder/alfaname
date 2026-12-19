import type { GeneratorFormState } from '../components/ControlSidebar.tsx';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface GuideTip {
  number: string;
  title: string;
  description: string;
}

export interface NicheSeoPreset {
  slug: string;
  path: string;
  navLabel: string;
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lead: string;
  formPatch: Partial<GeneratorFormState>;
  suggestions: {
    label: string;
    keyword: string;
    industry: string;
  }[];
}

export const DEFAULT_SEO = {
  title: 'Free AI Domain Name Generator — Brandable Ideas | Alfa Name',
  description:
    "Generate brandable, SEO-ready domain names with Alfa Name's free AI domain name generator. Check live availability, score clarity, and shortlist ideas fast.",
  eyebrow: 'Free naming & brandability workspace',
  h1: 'Free AI Domain Name Generator',
  lead: 'Generate short, brandable domain names scored for memorability, radio-test clarity, and SEO fit. Verify real-time availability directly at live registrars.',
  path: '/',
};

export const NICHE_PRESETS: NicheSeoPreset[] = [
  {
    slug: 'saas',
    path: '/#/niche/saas',
    navLabel: 'SaaS & Startups',
    title: 'AI Domain Name Generator for SaaS & Startups | Alfa Name',
    description:
      'Generate crisp, investor-ready .com, .ai, .io, and .si domain names for SaaS products and tech startups with instant brandability scoring.',
    eyebrow: 'SaaS & startup naming preset',
    h1: 'AI Domain Name Generator for SaaS & Startups',
    lead: 'Craft memorable software names built for landing pages, CLI tools, and fundraising decks across .com, .ai, .io, and .si extensions.',
    formPatch: {
      mode: 'description',
      industry: 'SaaS / Tech',
      styles: ['Brandable/Abstract', 'Short & Punchy', 'Two-Word Compound'],
      tlds: ['.com', '.ai', '.io', '.si'],
      maxLength: 12,
      keyword: 'B2B workflow automation platform for fast-moving product teams',
    },
    suggestions: [
      {
        label: 'Developer observability CLI',
        keyword: 'Fast terminal-first observability and log tracing tool for backend engineers',
        industry: 'SaaS / Tech',
      },
      {
        label: 'AI billing automation',
        keyword: 'Automated usage-based billing and revenue ops platform for SaaS teams',
        industry: 'Finance / Fintech',
      },
      {
        label: 'Remote async standups',
        keyword: 'Async video standup and sprint tracking workspace for distributed teams',
        industry: 'SaaS / Tech',
      },
      {
        label: 'Customer onboarding hub',
        keyword: 'Interactive product tours and customer onboarding analytics for B2B apps',
        industry: 'SaaS / Tech',
      },
    ],
  },
  {
    slug: 'restaurant',
    path: '/#/niche/restaurant',
    navLabel: 'Restaurants & Cafes',
    title: 'Domain Name Generator for Restaurants & Cafes | Alfa Name',
    description:
      'Find warm, unforgettable domain names for restaurants, bakeries, coffee roasters, and neighborhood bistros with instant brandability checks.',
    eyebrow: 'Hospitality & food preset',
    h1: 'Domain Name Generator for Restaurants & Cafes',
    lead: 'Discover inviting, easy-to-remember restaurant, bakery, and cafe domains customers can spell effortlessly after hearing your name.',
    formPatch: {
      mode: 'description',
      industry: 'Local Business / Restaurants',
      styles: ['Two-Word Compound', 'Brandable/Abstract', 'Short & Punchy'],
      tlds: ['.com', '.co', '.shop'],
      maxLength: 14,
      keyword: 'Neighborhood wood-fired kitchen and artisanal bakery',
    },
    suggestions: [
      {
        label: 'Artisanal coffee roaster',
        keyword: 'Small-batch artisanal coffee roaster with direct-trade single origins',
        industry: 'Local Business / Restaurants',
      },
      {
        label: 'Wood-fired pizza bistro',
        keyword: 'Modern neighborhood wood-fired sourdough pizza and natural wine bar',
        industry: 'Local Business / Restaurants',
      },
      {
        label: 'Coastal seafood grill',
        keyword: 'Fresh farm-to-table coastal seafood restaurant and oyster bar',
        industry: 'Local Business / Restaurants',
      },
      {
        label: 'Craft matcha cafe',
        keyword: 'Minimalist Japanese matcha, pastry, and ceremonial tea house',
        industry: 'Local Business / Restaurants',
      },
    ],
  },
  {
    slug: 'ecommerce',
    path: '/#/niche/ecommerce',
    navLabel: 'E-Commerce Stores',
    title: 'Domain Name Generator for E-Commerce Stores | Alfa Name',
    description:
      'Create catchy, high-converting .com and .shop domain names for DTC brands, Shopify stores, and niche online marketplaces.',
    eyebrow: 'DTC & retail preset',
    h1: 'Domain Name Generator for E-Commerce Stores',
    lead: 'Build distinctive retail store names designed for repeat direct traffic, packaging design, and clean social handles.',
    formPatch: {
      mode: 'description',
      industry: 'E-Commerce',
      styles: ['Brandable/Abstract', 'Two-Word Compound', 'Invented/Portmanteau'],
      tlds: ['.com', '.shop', '.co'],
      maxLength: 14,
      keyword: 'Direct-to-consumer minimalist home goods and everyday essentials store',
    },
    suggestions: [
      {
        label: 'Minimalist skincare DTC',
        keyword: 'Clean botanical skincare brand sold direct-to-consumer online',
        industry: 'Health & Wellness',
      },
      {
        label: 'Everyday carry gear',
        keyword: 'Durable waxed-canvas backpacks and everyday carry travel goods',
        industry: 'E-Commerce',
      },
      {
        label: 'Modern home ceramics',
        keyword: 'Curated stoneware tableware and modern home decor online boutique',
        industry: 'E-Commerce',
      },
      {
        label: 'Specialty pet nutrition',
        keyword: 'Fresh freeze-dried dog treats and veterinarian-backed pet supplements',
        industry: 'E-Commerce',
      },
    ],
  },
  {
    slug: 'local-business',
    path: '/#/niche/local-business',
    navLabel: 'Local & Geo Domains',
    title: 'Local Business & Geo Domain Generator | Alfa Name',
    description:
      'Generate exact-match geo domains combining US, UK, Australian, Canadian, Spain, Portugal, Italy, France, and UAE cities with local jobs, trades, and service niches.',
    eyebrow: 'Local SEO & geo preset',
    h1: 'Local Business & Geo Domain Generator',
    lead: 'Pair high-value cities across the US, UK, Australia, Canada, Spain, Portugal, Italy, France, and UAE with in-demand local services and niches for strong buyer intent.',
    formPatch: {
      mode: 'geo',
      geoCities: ['Austin', 'London', 'Sydney', 'Toronto'],
      geoJobs: ['Plumber', 'Dentist', 'Roofer'],
      geoNiches: [],
      geoOrder: 'City + Service',
      tlds: ['.com', '.co', '.net', '.si'],
      maxLength: 18,
    },
    suggestions: [
      {
        label: 'Austin plumbing & HVAC',
        keyword: 'Fast emergency plumber and HVAC service serving Austin Texas',
        industry: 'Real Estate',
      },
      {
        label: 'London legal services',
        keyword: 'Boutique residential conveyancing and property law firm in London',
        industry: 'Finance / Fintech',
      },
      {
        label: 'Sydney solar installers',
        keyword: 'Residential rooftop solar and battery installation specialists in Sydney',
        industry: 'Real Estate',
      },
      {
        label: 'Toronto dental studio',
        keyword: 'Modern cosmetic and family dentistry practice in downtown Toronto',
        industry: 'Health & Wellness',
      },
    ],
  },
];

export function getNichePresetFromHash(hash: string): NicheSeoPreset | null {
  const match = hash.match(/^#\/niche\/([a-z0-9-]+)\/?$/i);
  if (!match) return null;
  const slug = match[1].toLowerCase();
  return NICHE_PRESETS.find((preset) => preset.slug === slug) ?? null;
}

export const BRANDABLE_GUIDE_TIPS: GuideTip[] = [
  {
    number: '01',
    title: 'Pass the Radio Test',
    description:
      'Say the domain out loud once. If a listener can spell it accurately on the first try without hyphens, numbers, or creative typos, it will convert better in word-of-mouth referrals.',
  },
  {
    number: '02',
    title: 'Keep It Short & Flexible',
    description:
      'Aim for 6 to 14 characters before the extension. Avoid boxing your company into a single narrow product feature so your name still fits as you expand.',
  },
  {
    number: '03',
    title: 'Verify Live Status & Handles Early',
    description:
      'Always confirm real-time registration directly with a registrar before investing in branding, and check matching social handles so customers find you consistently across channels.',
  },
];

export const SEO_FAQ_ITEMS: FaqItem[] = [
  {
    question: 'Is this AI domain generator free?',
    answer:
      'Yes. Alfa Name is free to use for generating domain ideas, two-word blends, geo domains, brandability scores, and CSV shortlists with no account required.',
  },
  {
    question: 'How do I find an available .com domain?',
    answer:
      'Select .com in the Preferred TLDs panel, keep your max name length under 12 to 14 characters, and generate a batch of 20 to 30 names. Alfa Name checks RDAP and DNS records automatically to show only available domains, with direct links to Namecheap, GoDaddy, or Whois to register.',
  },
  {
    question: 'What makes a good brandable domain name?',
    answer:
      'A strong brandable domain is short, easy to spell after hearing it spoken once (the radio test), free of hyphens or awkward numbers, and flexible enough to grow with your business over time.',
  },
  {
    question: 'Does Alfa Name show live DNS availability?',
    answer:
      'Yes. Alfa Name checks authoritative RDAP and DNS records on the server and filters out taken domains so only available candidates are shown. Always confirm final registration pricing and availability at your chosen registrar before buying.',
  },
  {
    question: 'How do geo domains help local businesses and investors?',
    answer:
      'Geo domains pair a target city (such as Austin, London, Sydney, or Toronto) with a high-intent service or niche keyword. They communicate immediate local relevance to searchers and make strong lead-generation or local brand assets.',
  },
];
