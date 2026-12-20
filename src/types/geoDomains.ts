import {
  COMBINATION_LANGUAGES,
  GEO_CITIES,
  GEO_COUNTRIES,
  GEO_JOB_CATEGORIES,
  GEO_JOBS,
  GEO_JOBS_BY_CATEGORY,
  INDUSTRIES,
  NICHE_RELATED_WORDS,
  TLDS,
  type CombinationLanguage,
  type DomainIdea,
  type GeoCountry,
  type GeoJobCategory,
} from '../../shared/domainTypes.ts';
import type { CompoundGeneratorMode } from './compoundWords.ts';

export type GeoLocationSourceType = 'country' | 'cities' | 'custom' | 'none';
export type GeoServiceSourceType = 'category' | 'jobs' | 'niche' | 'custom' | 'none';

export interface GeoSourceOption<T extends string> {
  id: T;
  label: string;
  description: string;
}

export const GEO_LOCATION_SOURCE_OPTIONS: readonly GeoSourceOption<GeoLocationSourceType>[] = [
  {
    id: 'country',
    label: 'Country Market',
    description: 'Select cities across a target country or region',
  },
  {
    id: 'cities',
    label: 'Specific Cities',
    description: 'Handpick exact metro areas and towns',
  },
  {
    id: 'custom',
    label: 'Custom Locations',
    description: 'Enter your own cities, states, or neighborhoods',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Skip location and generate pure service names',
  },
];

export const GEO_SERVICE_SOURCE_OPTIONS: readonly GeoSourceOption<GeoServiceSourceType>[] = [
  {
    id: 'category',
    label: 'Service Category',
    description: 'Draw from curated local trades & professions',
  },
  {
    id: 'jobs',
    label: 'Specific Jobs',
    description: 'Target exact local jobs or service keywords',
  },
  {
    id: 'niche',
    label: 'Industry Niche',
    description: 'Pair locations with commercial business verticals',
  },
  {
    id: 'custom',
    label: 'Custom Services',
    description: 'Enter your own custom service keywords',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Generate geo-only regional brand names',
  },
];

export interface GeoPresetItem {
  id: string;
  label: string;
  count: number;
  items: readonly string[];
}

export const GEO_COUNTRY_PRESETS: readonly GeoPresetItem[] = [
  {
    id: 'All',
    label: 'All Markets',
    items: GEO_COUNTRIES.flatMap((c) => [...GEO_CITIES[c]]),
    count: GEO_COUNTRIES.reduce((acc, c) => acc + GEO_CITIES[c].length, 0),
  },
  ...GEO_COUNTRIES.map((country) => ({
    id: country,
    label: `${country} Cities`,
    items: GEO_CITIES[country],
    count: GEO_CITIES[country].length,
  })),
];

export const GEO_CATEGORY_PRESETS: readonly GeoPresetItem[] = [
  {
    id: 'All',
    label: 'All Local Services',
    items: GEO_JOBS,
    count: GEO_JOBS.length,
  },
  ...GEO_JOB_CATEGORIES.map((category) => ({
    id: category,
    label: category,
    items: GEO_JOBS_BY_CATEGORY[category],
    count: GEO_JOBS_BY_CATEGORY[category].length,
  })),
];

export const GEO_NICHE_PRESETS: readonly GeoPresetItem[] = INDUSTRIES.filter(
  (ind) => ind !== 'Custom',
).map((ind) => ({
  id: ind,
  label: ind,
  items: NICHE_RELATED_WORDS[ind] ?? [],
  count: (NICHE_RELATED_WORDS[ind] ?? []).length,
}));

export const GEO_QUICK_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  countryPresetId?: 'All' | GeoCountry;
  categoryPresetId?: 'All' | GeoJobCategory;
  defaultCities?: string[];
  defaultJobs?: string[];
}> = [
  {
    id: 'home-trades',
    label: 'Home Trades',
    categoryPresetId: 'Home Services & Trades',
    defaultJobs: ['Plumber', 'Roofing', 'HVAC', 'Electrician'],
  },
  {
    id: 'legal-tax',
    label: 'Legal & Tax',
    categoryPresetId: 'Legal, Financial & Business Services',
    defaultJobs: ['Lawyer', 'CPA', 'Insurance', 'Mortgage'],
  },
  {
    id: 'real-estate',
    label: 'Real Estate',
    categoryPresetId: 'Real Estate & Housing',
    defaultJobs: ['Realtor', 'Homes', 'Property Management'],
  },
  {
    id: 'medical-dental',
    label: 'Medical & Dental',
    categoryPresetId: 'Healthcare, Medical & Wellness',
    defaultJobs: ['Dentist', 'Med Spa', 'Chiropractor'],
  },
  {
    id: 'auto-services',
    label: 'Auto Services',
    categoryPresetId: 'Automotive & Transport',
    defaultJobs: ['Auto Repair', 'Car Detailing', 'Towing'],
  },
  {
    id: 'hospitality',
    label: 'Hospitality',
    categoryPresetId: 'Travel, Hospitality & Food',
    defaultJobs: ['Restaurant', 'Hotels', 'Catering', 'Tours'],
  },
  {
    id: 'us-metros',
    label: 'Top US Metros',
    countryPresetId: 'US',
    defaultCities: ['Austin', 'Miami', 'Denver', 'Seattle', 'Dallas'],
  },
];

export type GeoWordOrderOption = 'city-first' | 'service-first' | 'mixed';
export type GeoLengthOption = 'any' | 'short' | 'medium' | 'long';
export type GeoShortenOption = 'off' | 'city-abbr' | 'drop-vowels' | 'trim-endings';

export const GEO_LENGTH_OPTIONS: ReadonlyArray<{
  id: GeoLengthOption;
  label: string;
  maxLength: number;
  hint: string;
}> = [
  { id: 'any', label: 'Any', maxLength: 18, hint: 'Up to 18 chars' },
  { id: 'short', label: 'Short', maxLength: 12, hint: '≤ 12 chars' },
  { id: 'medium', label: 'Medium', maxLength: 16, hint: '≤ 16 chars' },
  { id: 'long', label: 'Long', maxLength: 22, hint: '≤ 22 chars' },
];

export const GEO_SHORTEN_OPTIONS: ReadonlyArray<{
  id: GeoShortenOption;
  label: string;
  description: string;
}> = [
  { id: 'off', label: 'Off', description: 'Use full city & service names' },
  { id: 'city-abbr', label: 'City Abbr', description: 'Include metro codes (ATX, NYC, LDN, DXB)' },
  { id: 'drop-vowels', label: 'Drop vowels', description: 'Compact stylized vowel trimming' },
  { id: 'trim-endings', label: 'Trim endings', description: 'Shorter service word roots' },
];

export const GEO_LANGUAGE_OPTIONS: readonly CombinationLanguage[] = COMBINATION_LANGUAGES;
export const GEO_EXTENSION_OPTIONS: readonly string[] = TLDS;

export interface GeoLocationPartState {
  sourceType: GeoLocationSourceType;
  presetId: string;
  selectedItems: string[];
  customText: string;
}

export interface GeoServicePartState {
  sourceType: GeoServiceSourceType;
  presetId: string;
  selectedItems: string[];
  customText: string;
}

export interface GeoFilterState {
  order: GeoWordOrderOption;
  length: GeoLengthOption;
  languages: CombinationLanguage[];
  shorten: GeoShortenOption;
  extensions: string[];
  availableOnly: boolean;
}

export interface GeoDomainsGeneratorState {
  location: GeoLocationPartState;
  service: GeoServicePartState;
  filters: GeoFilterState;
}

export type GeoDomainResult = DomainIdea;

export interface GeoGenerateResponse {
  domains: GeoDomainResult[];
  relatedWords?: string[];
  checkedCount?: number;
  takenCount?: number;
}

export interface GeoDomainsGeneratorProps {
  initialState?: Partial<GeoDomainsGeneratorState>;
  mode?: CompoundGeneratorMode;
  onModeChange?: (mode: CompoundGeneratorMode) => void;
  onGenerate?: (
    state: GeoDomainsGeneratorState,
    signal: AbortSignal,
  ) => Promise<GeoGenerateResponse>;
  onAnalyzeDomain?: (domain: GeoDomainResult) => void;
  onSaveDomain?: (domain: GeoDomainResult, saved: boolean) => void;
  savedDomains?: readonly string[];
  apiEndpoint?: string;
  count?: number;
  className?: string;
}

export const DEFAULT_GEO_STATE: GeoDomainsGeneratorState = {
  location: {
    sourceType: 'country',
    presetId: 'US',
    selectedItems: ['Austin', 'Miami', 'Denver'],
    customText: '',
  },
  service: {
    sourceType: 'category',
    presetId: 'Home Services & Trades',
    selectedItems: ['Plumber', 'Roofing', 'HVAC'],
    customText: '',
  },
  filters: {
    order: 'city-first',
    length: 'any',
    languages: ['English'],
    shorten: 'off',
    extensions: ['.com', '.co', '.net'],
    availableOnly: true,
  },
};

export function parseDelimitedTokens(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2 && s.length <= 40),
    ),
  ).slice(0, 20);
}

export function mapGeoStateToGeneratePayload(
  state: GeoDomainsGeneratorState,
  count = 20,
) {
  const lengthOpt =
    GEO_LENGTH_OPTIONS.find((l) => l.id === state.filters.length) ?? GEO_LENGTH_OPTIONS[0];

  const orderMap: Record<
    GeoWordOrderOption,
    'City + Service' | 'Service + City' | 'Either Order'
  > = {
    'city-first': 'City + Service',
    'service-first': 'Service + City',
    mixed: 'Either Order',
  };

  let resolvedCities: string[] = [];
  if (state.location.sourceType === 'country') {
    const preset =
      GEO_COUNTRY_PRESETS.find((p) => p.id === state.location.presetId) ??
      GEO_COUNTRY_PRESETS[1];
    resolvedCities =
      state.location.selectedItems.length > 0
        ? state.location.selectedItems
        : preset.items.slice(0, 6);
  } else if (state.location.sourceType === 'cities') {
    resolvedCities =
      state.location.selectedItems.length > 0
        ? state.location.selectedItems
        : ['Austin', 'London'];
  } else if (state.location.sourceType === 'custom') {
    resolvedCities = parseDelimitedTokens(state.location.customText);
  }

  let resolvedJobs: string[] = [];
  let resolvedNiches: string[] = [];
  if (state.service.sourceType === 'category') {
    const preset =
      GEO_CATEGORY_PRESETS.find((p) => p.id === state.service.presetId) ??
      GEO_CATEGORY_PRESETS[1];
    resolvedJobs =
      state.service.selectedItems.length > 0
        ? state.service.selectedItems
        : preset.items.slice(0, 6);
  } else if (state.service.sourceType === 'jobs') {
    resolvedJobs =
      state.service.selectedItems.length > 0
        ? state.service.selectedItems
        : ['Plumber', 'Dentist'];
  } else if (state.service.sourceType === 'niche') {
    resolvedNiches =
      state.service.selectedItems.length > 0
        ? state.service.selectedItems
        : [state.service.presetId || 'SaaS / Tech'];
  } else if (state.service.sourceType === 'custom') {
    resolvedJobs = parseDelimitedTokens(state.service.customText);
  }

  // Backend Geo validation expects at least one city & service unless one side is None
  if (state.location.sourceType === 'none') {
    resolvedCities = ['Local'];
  }
  if (state.service.sourceType === 'none') {
    resolvedNiches = ['Local Brand'];
  }

  return {
    mode: 'geo' as const,
    keyword: '',
    industry: 'Local Business / Restaurants',
    geoCities: resolvedCities.slice(0, 20),
    geoJobs: resolvedJobs.slice(0, 20),
    geoNiches: resolvedNiches.slice(0, 12),
    geoOrder: orderMap[state.filters.order],
    styles: ['Exact-Match SEO', 'Two-Word Compound'],
    tlds: state.filters.extensions.length > 0 ? state.filters.extensions : ['.com'],
    maxLength: lengthOpt.maxLength,
    count,
    availableOnly: state.filters.availableOnly,
    shortenMode: state.filters.shorten,
    languages:
      state.filters.languages.length > 0 ? state.filters.languages : ['English'],
  };
}
