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
  primaryKeyword: string;
  longTailKeywords: string[];
  socialShareText: string;
  faq: FaqItem[];
  formPatch: Partial<GeneratorFormState>;
  suggestions: {
    label: string;
    keyword: string;
    industry: string;
  }[];
}

export const DEFAULT_SEO = {
  title: 'AI Domain Name Generator & Appraisal Tool | Alfa Name',
  description:
    "Generate brandable domain names with Alfa Name's free AI generator. Check live availability, run bulk TLD scans, and get instant domain appraisals.",
  eyebrow: 'Free naming & brandability workspace',
  h1: 'Free AI Domain Name Generator',
  lead: 'Generate short, brandable domain names scored for memorability, radio-test clarity, and SEO fit. Verify real-time availability directly at live registrars.',
  path: '/',
};

export const NICHE_PRESETS: NicheSeoPreset[] = [
  {
    slug: 'saas',
    path: '/niche/saas',
    navLabel: 'SaaS & Startups',
    title: 'SaaS & Startup AI Domain Name Generator | Alfa Name',
    description:
      'Generate crisp, brandable .com, .ai, .io, and .si domain names for SaaS products and startups with live RDAP/DNS checks and brandability scores.',
    eyebrow: 'SaaS & startup naming preset',
    h1: 'AI Domain Name Generator for SaaS & Startups',
    lead: 'Craft memorable software names built for landing pages, CLI tools, and fundraising decks across .com, .ai, .io, and .si extensions.',
    primaryKeyword: 'SaaS domain name generator',
    longTailKeywords: [
      'brandable .com and .ai domain ideas for B2B SaaS startups',
      'short developer tool and CLI startup domain generator',
      'available two word software domain names with live RDAP check',
      'how to pick a tech startup domain across .com .ai and .io',
      'AI SaaS company name and domain availability finder free',
    ],
    socialShareText:
      'Need a clean .com, .ai, or .io domain for your SaaS launch? Generate brandable software names pre-screened via live RDAP & DNS on Alfa Name:',
    faq: [
      {
        question: 'Which extensions work best for a B2B SaaS startup?',
        answer:
          '.com remains the highest-trust default for broad SaaS buyers, while .ai and .io are widely trusted by developers, CTOs, and AI-native teams.',
      },
      {
        question: 'How short should a SaaS domain name be?',
        answer:
          'Target 5 to 12 characters before the dot using coined CVCV blends or clean two-word compounds that pass the radio test cleanly.',
      },
    ],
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
    path: '/niche/restaurant',
    navLabel: 'Restaurants & Cafes',
    title: 'Restaurant & Cafe Domain Name Generator | Alfa Name',
    description:
      'Find warm, memorable domain names for restaurants, bakeries, and cafes with instant availability checks and effortless radio-test spelling.',
    eyebrow: 'Hospitality & food preset',
    h1: 'Domain Name Generator for Restaurants & Cafes',
    lead: 'Discover inviting, easy-to-remember restaurant, bakery, and cafe domains customers can spell effortlessly after hearing your name.',
    primaryKeyword: 'restaurant domain name generator',
    longTailKeywords: [
      'memorable .com domain ideas for local restaurants and cafes',
      'available bakery bistro and coffee shop domain name finder',
      'easy to spell hospitality domain names for menu websites',
      'two word neighborhood restaurant and kitchen domain generator',
      'free restaurant brand name generator with DNS availability check',
    ],
    socialShareText:
      'Opening a cafe, bakery, or neighborhood kitchen? Brainstorm warm, easy-to-spell .com domains with instant availability checking on Alfa Name:',
    faq: [
      {
        question: 'What makes a great restaurant or cafe domain name?',
        answer:
          'Choose a warm, appetizing name that diners can spell after hearing it once from a friend—avoiding hyphens, forced spellings, or overly long street names.',
      },
      {
        question: 'Should restaurants use .com or .shop?',
        answer:
          'Prioritize .com for reservations and Google Maps listings, and consider pairing a clean .shop domain if you ship coffee beans, merchandise, or packaged foods.',
      },
    ],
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
    path: '/niche/ecommerce',
    navLabel: 'E-Commerce Stores',
    title: 'E-Commerce & Store Domain Name Generator | Alfa Name',
    description:
      'Create catchy, high-converting .com and .shop domain names for DTC brands, Shopify stores, and online shops with live availability checks.',
    eyebrow: 'DTC & retail preset',
    h1: 'Domain Name Generator for E-Commerce Stores',
    lead: 'Build distinctive retail store names designed for repeat direct traffic, packaging design, and clean social handles.',
    primaryKeyword: 'ecommerce domain name generator',
    longTailKeywords: [
      'catchy .com and .shop domain ideas for Shopify DTC stores',
      'brandable online boutique and retail store name generator',
      'available two word ecommerce domain names checked via RDAP',
      'short memorable domain names for skincare home goods and pets',
      'how to pick a scalable ecommerce brand domain without hyphens',
    ],
    socialShareText:
      'Launching a Shopify or DTC retail store? Generate catchy, brandable .com and .shop store names screened live for availability on Alfa Name:',
    faq: [
      {
        question: 'Is .com or .shop better for an online store?',
        answer:
          '.com delivers the strongest consumer checkout confidence and email reliability, while short .shop names offer accessible branding when exact .coms are taken.',
      },
      {
        question: 'Why avoid narrow product names for an ecommerce domain?',
        answer:
          'A flexible brandable store name lets you expand from one hero SKU into an entire product line without ever migrating URLs or losing backlinks.',
      },
    ],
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
    path: '/niche/local-business',
    navLabel: 'Local & Geo Domains',
    title: 'Local Business & Geo Domain Generator | Alfa Name',
    description:
      'Generate high-intent geo domains combining major cities across the US, UK, Canada, Australia, Europe, and UAE with local services and live DNS.',
    eyebrow: 'Local SEO & geo preset',
    h1: 'Local Business & Geo Domain Generator',
    lead: 'Pair high-value cities across the US, UK, Australia, Canada, Spain, Portugal, Italy, France, and UAE with in-demand local services and niches for strong buyer intent.',
    primaryKeyword: 'local business geo domain generator',
    longTailKeywords: [
      'city plus service domain generator for plumbers dentists roofers',
      'available local SEO geo domains in US UK Canada Australia UAE',
      'high converting local service exact match .com domain finder',
      'geo domain ideas for lead generation and Google Business Profile',
      'free city and trade domain combination generator with DNS check',
    ],
    socialShareText:
      'Build high-intent local SEO assets: pair top cities across the US, UK, Canada, Australia & UAE with high-demand trades using Alfa Name’s Geo preset:',
    faq: [
      {
        question: 'Which local industries perform best with City + Service geo domains?',
        answer:
          'Urgent residential and B2B trades—such as plumbing, roofing, HVAC, dental clinics, solar installers, and local legal practices—see strong CTR and ad relevance.',
      },
      {
        question: 'Does City + Service order matter for local SEO?',
        answer:
          'City + Service (e.g., AustinPlumber.com) matches how most searchers phrase queries naturally, though Service + City works well when the trade leads cleanly.',
      },
    ],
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

export function getNichePresetFromHash(hashOrPath: string): NicheSeoPreset | null {
  const match = hashOrPath.match(/^#?\/niche\/([a-z0-9-]+)\/?$/i);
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
      'Yes. Alfa Name is free to use for generating domain ideas, two-word blends, geo domains, brandability scores, and CSV exports with no account required.',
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
