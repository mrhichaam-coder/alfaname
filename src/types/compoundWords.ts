import {
  COMPOUND_CONCEPTS,
  COMPOUND_WORDLISTS,
  INDUSTRIES,
  NICHE_RELATED_WORDS,
  RANDOM_DICTIONARY_WORDS,
  TLDS,
  type CompoundWordSource,
  type DomainIdea,
} from '../../shared/domainTypes.ts';

export type CompoundGeneratorMode = 'two-word' | 'description' | 'geo';

export type CompoundSourceType = CompoundWordSource;

export interface CompoundSourceOption {
  id: CompoundSourceType;
  label: string;
  description: string;
}

export const COMPOUND_SOURCE_OPTIONS: readonly CompoundSourceOption[] = [
  {
    id: 'topic',
    label: 'Topic',
    description: 'Industry themes and commercial niche concepts',
  },
  {
    id: 'keyword',
    label: 'Keyword',
    description: 'Exact seed keyword or comma-separated anchors',
  },
  {
    id: 'wordlist',
    label: 'Wordlist',
    description: 'Curated prefix, suffix, and category wordlists',
  },
  {
    id: 'concept',
    label: 'Concept',
    description: 'Evocative brand mood, emotion, or positioning',
  },
  {
    id: 'custom-wordlist',
    label: 'Custom Wordlists',
    description: 'Your own pasted or saved word collection',
  },
  {
    id: 'dictionary',
    label: 'Dictionary Words',
    description: 'Clean, recognizable real English dictionary words',
  },
  {
    id: 'random-dictionary',
    label: 'Random Dictionary Words',
    description: 'Unexpected dictionary roots for standout contrast',
  },
  {
    id: 'made-up',
    label: 'Made-up Words',
    description: 'Fresh, pronounceable invented brand syllables',
  },
  {
    id: 'none',
    label: 'None',
    description: 'Leave empty to build single-part domains',
  },
] as const;

export interface CompoundPresetItem {
  id: string;
  label: string;
  apiName: string;
  count: number;
  words: readonly string[];
}

function uniqueWords(list: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of list) {
    const trimmed = w.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

export const WORDLIST_PRESETS: readonly CompoundPresetItem[] = [
  {
    id: 'popular-prefixes',
    label: 'Popular Prefixes',
    apiName: 'Prefixes',
    words: uniqueWords(COMPOUND_WORDLISTS.Prefixes),
    count: uniqueWords(COMPOUND_WORDLISTS.Prefixes).length,
  },
  {
    id: 'popular-suffixes',
    label: 'Popular Suffixes',
    apiName: 'Suffixes',
    words: uniqueWords(COMPOUND_WORDLISTS.Suffixes),
    count: uniqueWords(COMPOUND_WORDLISTS.Suffixes).length,
  },
  {
    id: 'power-words',
    label: 'Power Words',
    apiName: 'Power Words',
    words: uniqueWords(COMPOUND_WORDLISTS['Power Words']),
    count: uniqueWords(COMPOUND_WORDLISTS['Power Words']).length,
  },
  {
    id: 'two-word-brands',
    label: 'Two-Word Brands',
    apiName: 'Two-Word Brands',
    words: uniqueWords(COMPOUND_WORDLISTS['Two-Word Brands']),
    count: uniqueWords(COMPOUND_WORDLISTS['Two-Word Brands']).length,
  },
  {
    id: 'corporate-prefixes',
    label: 'Corporate Prefixes',
    apiName: 'Corporate Prefixes',
    words: uniqueWords(COMPOUND_WORDLISTS['Corporate Prefixes']),
    count: uniqueWords(COMPOUND_WORDLISTS['Corporate Prefixes']).length,
  },
  {
    id: 'shop',
    label: 'Shop',
    apiName: 'Shop',
    words: uniqueWords(COMPOUND_WORDLISTS.Shop),
    count: uniqueWords(COMPOUND_WORDLISTS.Shop).length,
  },
  {
    id: 'news-blogging',
    label: 'News & Blogging',
    apiName: 'News & Blogging',
    words: uniqueWords(COMPOUND_WORDLISTS['News & Blogging']),
    count: uniqueWords(COMPOUND_WORDLISTS['News & Blogging']).length,
  },
  {
    id: 'consulting',
    label: 'Consulting',
    apiName: 'Consulting',
    words: uniqueWords(COMPOUND_WORDLISTS.Consulting),
    count: uniqueWords(COMPOUND_WORDLISTS.Consulting).length,
  },
  {
    id: 'social',
    label: 'Social',
    apiName: 'Social',
    words: uniqueWords(COMPOUND_WORDLISTS.Social),
    count: uniqueWords(COMPOUND_WORDLISTS.Social).length,
  },
  {
    id: 'services',
    label: 'Services',
    apiName: 'Services',
    words: uniqueWords(COMPOUND_WORDLISTS.Services),
    count: uniqueWords(COMPOUND_WORDLISTS.Services).length,
  },
  {
    id: 'unique',
    label: 'Unique',
    apiName: 'Unique',
    words: uniqueWords(COMPOUND_WORDLISTS.Unique),
    count: uniqueWords(COMPOUND_WORDLISTS.Unique).length,
  },
  {
    id: 'tech-saas',
    label: 'Tech & SaaS Roots',
    apiName: 'Tech & SaaS Roots',
    words: uniqueWords(COMPOUND_WORDLISTS['Tech & SaaS Roots']),
    count: uniqueWords(COMPOUND_WORDLISTS['Tech & SaaS Roots']).length,
  },
  {
    id: 'action-verbs',
    label: 'Action Verbs',
    apiName: 'Action Verbs',
    words: uniqueWords(COMPOUND_WORDLISTS['Action Verbs']),
    count: uniqueWords(COMPOUND_WORDLISTS['Action Verbs']).length,
  },
  {
    id: 'trust-luxury',
    label: 'Trust & Luxury',
    apiName: 'Trust & Luxury',
    words: uniqueWords(COMPOUND_WORDLISTS['Trust & Luxury']),
    count: uniqueWords(COMPOUND_WORDLISTS['Trust & Luxury']).length,
  },
  {
    id: 'nature-elements',
    label: 'Nature & Elements',
    apiName: 'Nature & Elements',
    words: uniqueWords(COMPOUND_WORDLISTS['Nature & Elements']),
    count: uniqueWords(COMPOUND_WORDLISTS['Nature & Elements']).length,
  },
  {
    id: 'short-roots',
    label: 'Short 3-4 Letter Roots',
    apiName: 'Short 3-4 Letter Roots',
    words: uniqueWords(COMPOUND_WORDLISTS['Short 3-4 Letter Roots']),
    count: uniqueWords(COMPOUND_WORDLISTS['Short 3-4 Letter Roots']).length,
  },
];

export const QUICK_PRESET_TAGS = [
  { id: 'corporate-prefixes', label: 'Corporate Prefixes', defaultSlot: 'part1' as const },
  { id: 'shop', label: 'Shop', defaultSlot: 'part2' as const },
  { id: 'news-blogging', label: 'News & Blogging', defaultSlot: 'part2' as const },
  { id: 'consulting', label: 'Consulting', defaultSlot: 'part2' as const },
  { id: 'social', label: 'Social', defaultSlot: 'part2' as const },
  { id: 'services', label: 'Services', defaultSlot: 'part2' as const },
  { id: 'unique', label: 'Unique', defaultSlot: 'part2' as const },
] as const;

export const TOPIC_PRESETS: readonly CompoundPresetItem[] = INDUSTRIES.filter(
  (ind) => ind !== 'Custom',
).map((ind) => {
  const words = NICHE_RELATED_WORDS[ind] ?? [];
  return {
    id: ind,
    label: ind,
    apiName: ind,
    words,
    count: words.length,
  };
});

export const CONCEPT_PRESETS: readonly CompoundPresetItem[] = COMPOUND_CONCEPTS.filter(
  (c) => c !== 'Custom',
).map((c) => ({
  id: c,
  label: c,
  apiName: c,
  words: [],
  count: 24,
}));

export const DICTIONARY_PRESETS: readonly CompoundPresetItem[] = [
  { id: 'all-dictionary', label: 'All Clean English Nouns', apiName: '', words: [], count: 4800 },
  { id: 'one-syllable', label: 'Crisp 1-Syllable Words', apiName: 'crisp 1-syllable English nouns', words: [], count: 1240 },
  { id: 'action-words', label: 'Dynamic Action Verbs', apiName: 'strong punchy action verbs', words: [], count: 890 },
  { id: 'descriptive-adj', label: 'Vivid Adjectives', apiName: 'positive brandable adjectives', words: [], count: 1120 },
];

export const RANDOM_DICTIONARY_PRESETS: readonly CompoundPresetItem[] = [
  {
    id: 'random-curated',
    label: 'Serendipitous Dictionary Mix',
    apiName: '',
    words: RANDOM_DICTIONARY_WORDS,
    count: RANDOM_DICTIONARY_WORDS.length,
  },
  {
    id: 'random-short',
    label: 'Short Concrete Nouns',
    apiName: 'max 6 letters, concrete nouns',
    words: RANDOM_DICTIONARY_WORDS.filter((w) => w.length <= 6),
    count: RANDOM_DICTIONARY_WORDS.filter((w) => w.length <= 6).length,
  },
];

export const MADE_UP_PRESETS: readonly CompoundPresetItem[] = [
  { id: 'soft-vowels', label: 'Soft Vowels (Luma, Velo)', apiName: 'soft alternating vowels like Luma, Velo', words: ['Luma', 'Velo', 'Kairo', 'Sora', 'Milo', 'Novi', 'Tala', 'Zylo'], count: 320 },
  { id: 'crisp-tech', label: 'Crisp Tech (Vexa, Kora)', apiName: 'crisp punchy tech syllables like Vexa, Kora, Xeno', words: ['Vexa', 'Kora', 'Zeno', 'Rixa', 'Tova', 'Kyra', 'Nexo', 'Juno'], count: 280 },
  { id: 'short-cv', label: 'Ultra-Short 4-Letter', apiName: '4-letter pronounceable CV-CV words', words: ['Zylo', 'Kora', 'Mavi', 'Lumo', 'Vira', 'Nexo', 'Sora', 'Talo'], count: 240 },
];

export type CompoundWordOrder = 'natural' | 'reversed' | 'mixed';
export type CompoundLengthOption = 'any' | 'short' | 'medium' | 'long';
export type CompoundPopularityOption = 'any' | 'popular' | 'balanced' | 'unique';
export type CompoundShortenOption = 'off' | 'drop-vowels' | 'blend-overlap' | 'trim-endings';

export interface CompoundPartConfig {
  sourceType: CompoundSourceType;
  presetId: string;
  seedWord: string;
  customWordsText: string;
  filterHint: string;
}

export interface CompoundFilterState {
  wordOrder: CompoundWordOrder;
  length: CompoundLengthOption;
  popularity: CompoundPopularityOption;
  shorten: CompoundShortenOption;
  extensions: string[];
  availableOnly: boolean;
}

export interface CompoundWordsGeneratorState {
  part1: CompoundPartConfig;
  part2: CompoundPartConfig;
  filters: CompoundFilterState;
}

export type CompoundDomainResult = DomainIdea;

export interface CompoundGenerateResponse {
  domains: CompoundDomainResult[];
  relatedWords?: string[];
  checkedCount?: number;
  takenCount?: number;
}

export interface CompoundWordsGeneratorProps {
  initialState?: Partial<CompoundWordsGeneratorState>;
  mode?: CompoundGeneratorMode;
  onModeChange?: (mode: CompoundGeneratorMode) => void;
  onGenerate?: (
    state: CompoundWordsGeneratorState,
    signal: AbortSignal,
  ) => Promise<CompoundGenerateResponse>;
  onAnalyzeDomain?: (domain: CompoundDomainResult) => void;
  onSaveDomain?: (domain: CompoundDomainResult, saved: boolean) => void;
  savedDomains?: readonly string[];
  apiEndpoint?: string;
  count?: number;
  className?: string;
}

export const LENGTH_OPTIONS: ReadonlyArray<{
  id: CompoundLengthOption;
  label: string;
  maxLength: number;
  hint: string;
}> = [
  { id: 'any', label: 'Any', maxLength: 16, hint: 'Up to 16 chars' },
  { id: 'short', label: 'Short', maxLength: 10, hint: '≤ 10 chars' },
  { id: 'medium', label: 'Medium', maxLength: 14, hint: '≤ 14 chars' },
  { id: 'long', label: 'Long', maxLength: 20, hint: '≤ 20 chars' },
];

export const POPULARITY_OPTIONS: ReadonlyArray<{
  id: CompoundPopularityOption;
  label: string;
  description: string;
}> = [
  { id: 'any', label: 'Any Popularity', description: 'Mix familiar and distinctive terms' },
  { id: 'popular', label: 'High Demand', description: 'Common, widely recognized commercial words' },
  { id: 'balanced', label: 'Balanced', description: 'One familiar anchor + one standout word' },
  { id: 'unique', label: 'Hidden Gems', description: 'Rare, evocative, low-saturation words' },
];

export const SHORTEN_OPTIONS: ReadonlyArray<{
  id: CompoundShortenOption;
  label: string;
  description: string;
}> = [
  { id: 'off', label: 'Off', description: 'Keep full compound spelling intact' },
  { id: 'drop-vowels', label: 'Drop vowels', description: 'Compact consonant-forward style (e.g. Flw)' },
  { id: 'blend-overlap', label: 'Blend overlap', description: 'Merge shared letters between Part 1 & Part 2' },
  { id: 'trim-endings', label: 'Trim endings', description: 'Clip trailing syllables for shorter roots' },
];

export const EXTENSION_OPTIONS: readonly string[] = TLDS;

export const DEFAULT_COMPOUND_STATE: CompoundWordsGeneratorState = {
  part1: {
    sourceType: 'wordlist',
    presetId: 'popular-prefixes',
    seedWord: '',
    customWordsText: '',
    filterHint: '',
  },
  part2: {
    sourceType: 'wordlist',
    presetId: 'popular-suffixes',
    seedWord: '',
    customWordsText: '',
    filterHint: '',
  },
  filters: {
    wordOrder: 'natural',
    length: 'any',
    popularity: 'any',
    shorten: 'off',
    extensions: ['.com', '.ai', '.io'],
    availableOnly: true,
  },
};

export function getPresetsForSource(source: CompoundSourceType): readonly CompoundPresetItem[] {
  switch (source) {
    case 'wordlist':
      return WORDLIST_PRESETS;
    case 'topic':
      return TOPIC_PRESETS;
    case 'concept':
      return CONCEPT_PRESETS;
    case 'dictionary':
      return DICTIONARY_PRESETS;
    case 'random-dictionary':
      return RANDOM_DICTIONARY_PRESETS;
    case 'made-up':
      return MADE_UP_PRESETS;
    case 'keyword':
      return WORDLIST_PRESETS;
    case 'custom-wordlist':
    case 'none':
    default:
      return [];
  }
}

export function getDefaultPresetIdForSource(
  source: CompoundSourceType,
  slot: 'part1' | 'part2',
): string {
  switch (source) {
    case 'wordlist':
      return slot === 'part1' ? 'popular-prefixes' : 'popular-suffixes';
    case 'topic':
      return slot === 'part1' ? 'SaaS / Tech' : 'E-Commerce';
    case 'concept':
      return slot === 'part1' ? 'Trust & Security' : 'Speed & Agility';
    case 'dictionary':
      return 'all-dictionary';
    case 'random-dictionary':
      return 'random-curated';
    case 'made-up':
      return 'soft-vowels';
    case 'keyword':
      return 'power-words';
    default:
      return '';
  }
}

export function resolvePresetItem(
  source: CompoundSourceType,
  presetId: string,
  slot: 'part1' | 'part2',
): CompoundPresetItem | undefined {
  const presets = getPresetsForSource(source);
  if (presets.length === 0) return undefined;
  return (
    presets.find((p) => p.id === presetId) ??
    presets.find((p) => p.id === getDefaultPresetIdForSource(source, slot)) ??
    presets[0]
  );
}

export function mapCompoundStateToGeneratePayload(
  state: CompoundWordsGeneratorState,
  count = 20,
) {
  const p1Preset = resolvePresetItem(state.part1.sourceType, state.part1.presetId, 'part1');
  const p2Preset = resolvePresetItem(state.part2.sourceType, state.part2.presetId, 'part2');

  const lengthOpt =
    LENGTH_OPTIONS.find((l) => l.id === state.filters.length) ?? LENGTH_OPTIONS[0];

  const wordOrderMap: Record<
    CompoundWordOrder,
    'Word 1 + Word 2' | 'Word 2 + Word 1' | 'Either Order'
  > = {
    natural: 'Word 1 + Word 2',
    reversed: 'Word 2 + Word 1',
    mixed: 'Either Order',
  };

  return {
    mode: 'two-word' as const,
    keyword: '',
    industry: 'SaaS / Tech',
    wordOne: state.part1.seedWord.trim() || undefined,
    wordOneSource: state.part1.sourceType,
    wordOneWordlist:
      state.part1.sourceType === 'wordlist' ? p1Preset?.apiName || 'Prefixes' : 'Power Words',
    wordOneNiche:
      state.part1.sourceType === 'topic' ? p1Preset?.apiName || 'SaaS / Tech' : 'SaaS / Tech',
    wordOneConcept:
      state.part1.sourceType === 'concept'
        ? p1Preset?.apiName || 'Trust & Security'
        : undefined,
    wordOneCustomWords:
      state.part1.sourceType === 'custom-wordlist'
        ? state.part1.customWordsText.trim() || undefined
        : undefined,
    wordOneDictHint:
      state.part1.filterHint.trim() || p1Preset?.apiName || undefined,
    wordTwo: state.part2.seedWord.trim() || undefined,
    wordTwoSource: state.part2.sourceType,
    wordTwoWordlist:
      state.part2.sourceType === 'wordlist' ? p2Preset?.apiName || 'Suffixes' : 'Power Words',
    wordTwoNiche:
      state.part2.sourceType === 'topic' ? p2Preset?.apiName || 'E-Commerce' : 'E-Commerce',
    wordTwoConcept:
      state.part2.sourceType === 'concept'
        ? p2Preset?.apiName || 'Speed & Agility'
        : undefined,
    wordTwoCustomWords:
      state.part2.sourceType === 'custom-wordlist'
        ? state.part2.customWordsText.trim() || undefined
        : undefined,
    wordTwoDictHint:
      state.part2.filterHint.trim() || p2Preset?.apiName || undefined,
    wordOrder: wordOrderMap[state.filters.wordOrder],
    styles: ['Two-Word Compound', 'Prefix/Suffix', 'Brandable/Abstract'],
    tlds:
      state.filters.extensions.length > 0
        ? state.filters.extensions
        : ['.com'],
    maxLength: lengthOpt.maxLength,
    count,
    availableOnly: state.filters.availableOnly,
    wordPopularity: state.filters.popularity,
    shortenMode: state.filters.shorten,
    languages: ['English'],
  };
}

export function deduplicateCompoundResults(
  items: readonly CompoundDomainResult[],
): CompoundDomainResult[] {
  const seen = new Set<string>();
  const out: CompoundDomainResult[] = [];
  for (const item of items) {
    const key = item.domain.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({
      ...item,
      domain: key,
    });
  }
  return out;
}
