import { z } from 'zod';

export const INDUSTRIES = [
  'SaaS / Tech',
  'E-Commerce',
  'Local Business / Restaurants',
  'Health & Wellness',
  'Finance / Fintech',
  'Real Estate',
  'Creative / Agency',
  'Education',
  'AI / Crypto',
  'Travel',
  'Custom',
] as const;

export const NICHE_RELATED_WORDS: Record<string, readonly string[]> = {
  'SaaS / Tech': [
    'Stack', 'Pulse', 'Grid', 'Sync', 'Cloud', 'Flow', 'Node', 'Signal', 'Core', 'Forge',
  ],
  'E-Commerce': [
    'Cart', 'Shop', 'Market', 'Crate', 'Goods', 'Bazaar', 'Drop', 'Shelf', 'Trade', 'Find',
  ],
  'Local Business / Restaurants': [
    'Table', 'Kitchen', 'Roast', 'Corner', 'Hearth', 'Craft', 'Pantry', 'Fork', 'Oven', 'Local',
  ],
  'Health & Wellness': [
    'Vital', 'Calm', 'Bloom', 'Glow', 'Pure', 'Balance', 'Zen', 'Pulse', 'Thrive', 'Solace',
  ],
  'Finance / Fintech': [
    'Ledger', 'Vault', 'Mint', 'Clear', 'Yield', 'Capital', 'Pay', 'Fund', 'Trust', 'Crest',
  ],
  'Real Estate': [
    'Haven', 'Key', 'Nest', 'Estate', 'Brick', 'Arch', 'Loft', 'Acres', 'Terra', 'Keystone',
  ],
  'Creative / Agency': [
    'Studio', 'Craft', 'Canvas', 'Form', 'Frame', 'Spark', 'Ink', 'Palette', 'Muse', 'Echo',
  ],
  'Education': [
    'Learn', 'Scholar', 'Spark', 'Path', 'Bright', 'Mind', 'Mentor', 'Course', 'Quest', 'Guide',
  ],
  'AI / Crypto': [
    'Neural', 'Chain', 'Logic', 'Vector', 'Nova', 'Block', 'Cipher', 'Token', 'Apex', 'Orbit',
  ],
  'Travel': [
    'Roam', 'Atlas', 'Drift', 'Compass', 'Jet', 'Coast', 'Trail', 'Voyage', 'Way', 'Horizon',
  ],
  'Custom': [],
};

export const TWO_WORD_POWER_WORDS: readonly string[] = [
  'Gold', 'Top', 'Pro', 'Big', 'Max', 'Social', 'Better', 'Bright', 'Genius', 'Smart',
  'Brand', 'Trend', 'First', 'Skill', 'Logic', 'Catch', 'Optic', 'Quick', 'Royal', 'Digital',
  'Capital', 'Connect', 'Organic', 'Perfect', 'Classic', 'Express', 'Name', 'King', 'High', 'Play',
  'Luxe', 'Fast', 'Good', 'Best', 'Cool', 'Push', 'Golden', 'Invest', 'Online', 'Modern',
  'Public', 'Select', 'Simple', 'Visual', 'Ideal', 'Infinite', 'Creative', 'Local', 'Restaurant', 'Bet',
  'Strange', 'Castle', 'Home', 'Creature', 'Golf', 'Car', 'Master', 'Gym', 'Vision', 'App',
  'Finance', 'Crypto', 'Token', 'Art', 'Medical', 'True', 'Travel', 'Insight', 'Paradise', 'Study',
  'One', 'Bird', 'Buddy', 'Team', 'Elite', 'Media', 'Base', 'Charge', 'Trip', 'Book',
  'Remote', 'Flow', 'Grow', 'Alpha', 'Land', 'Kids', 'Keep', 'Explore', 'Equity', 'Academy',
  'Pay', 'Luxury', 'Chess', 'Pure', 'Static', 'Elegance', 'Source', 'Marketing', 'Library', 'Frame',
  'Content', 'Trading', 'Binary',
  // Added from Two-Word Domain Names real-world brand examples
  'Face', 'Drop', 'Box', 'Mail', 'Chimp', 'Sales', 'Force', 'Coin', 'Cloud', 'Flare',
  'Word', 'Press', 'Pal', 'Door', 'Dash', 'Snap', 'Chat', 'Wealth', 'Front', 'We',
  'Transfer', 'Share', 'Blue', 'Apron', 'Commerce', 'Red', 'Bull', 'Green', 'Light', 'Sweet',
  'Dark', 'Trace', 'Get', 'Try', 'Ghost', 'Join', 'Secret', 'Go', 'Cardless', 'Meet',
  'Frank', 'Stripe', 'Atlas', 'Maker', 'Hub', 'Care', 'Labs', 'Fintech', 'HQ',
];

export const DOMAIN_PREFIXES: readonly string[] = [
  'Go', 'Get', 'Try', 'My', 'Pro', 'Re', 'Un', 'Co', 'Up', 'Super',
  'Hyper', 'Meta', 'Ultra', 'Neo', 'Auto', 'Smart', 'Fast', 'True', 'Pure', 'All',
  'One', 'Out', 'Over', 'Pre', 'Omni', 'Poly', 'Bio', 'Eco', 'Geo', 'Tele',
  'Multi', 'Inter', 'Micro', 'Macro', 'Ever', 'Easy', 'Open', 'Next', 'First', 'Top',
  'Best', 'Peak', 'Prime', 'Hey', 'Use', 'Deep', 'Clear', 'Quick', 'Insta', 'Snap',
  'High', 'Solo', 'Velo', 'Swift', 'Flash', 'Bright',
  // Added from Two-Word Domain Names article
  'Join', 'Meet', 'We', 'Pay', 'Big', 'Blue', 'Red', 'Green', 'Sweet', 'Dark',
];

export const DOMAIN_SUFFIXES: readonly string[] = [
  'ly', 'fy', 'ify', 'ize', 'able', 'ible', 'er', 'or', 'io', 'hq',
  'ai', 'hub', 'lab', 'labs', 'box', 'pad', 'kit', 'flow', 'mint', 'nest',
  'spot', 'zone', 'base', 'stack', 'pulse', 'works', 'craft', 'wise', 'mate', 'scape',
  'port', 'ship', 'cast', 'grid', 'sync', 'cloud', 'ware', 'tech', 'ology', 'ery',
  'ist', 'ity', 'ment', 'ness', 'ful', 'less', 'ward', 'way', 'side', 'land',
  'ville', 'topia', 'verse', 'sphere', 'space', 'desk', 'book', 'list', 'link', 'line',
  'form', 'forge', 'loop', 'wave', 'mind',
  // Added from Two-Word Domain Names article
  'force', 'press', 'pal', 'dash', 'chat', 'front', 'share', 'commerce', 'light', 'trace',
  'atlas', 'care',
];

export const COMPOUND_WORD_SOURCES = [
  'wordlist',
  'topic',
  'keyword',
  'concept',
  'custom-wordlist',
  'dictionary',
  'random-dictionary',
  'made-up',
  'none',
] as const;

export type CompoundWordSource = (typeof COMPOUND_WORD_SOURCES)[number];

export const COMPOUND_WORD_SOURCE_LABELS: Record<CompoundWordSource, string> = {
  wordlist: 'Wordlist',
  topic: 'Topic',
  keyword: 'Keyword',
  concept: 'Concept',
  'custom-wordlist': 'Custom Wordlist',
  dictionary: 'Dictionary Words',
  'random-dictionary': 'Random Dictionary Word',
  'made-up': 'Made-Up Words',
  none: 'None',
};

export const COMPOUND_WORDLIST_NAMES = [
  'Power Words',
  'Two-Word Brands',
  'Prefixes',
  'Suffixes',
  'Corporate Prefixes',
  'Shop',
  'News & Blogging',
  'Consulting',
  'Social',
  'Services',
  'Unique',
  'Industry Niche Words',
  'Tech & SaaS Roots',
  'Action Verbs',
  'Trust & Luxury',
  'Nature & Elements',
  'Short 3-4 Letter Roots',
] as const;

export type CompoundWordlistName = (typeof COMPOUND_WORDLIST_NAMES)[number];

export const COMPOUND_WORDLISTS: Record<
  Exclude<CompoundWordlistName, 'Industry Niche Words'>,
  readonly string[]
> = {
  'Power Words': TWO_WORD_POWER_WORDS,
  'Two-Word Brands': [
    'Face', 'Book', 'Drop', 'Box', 'Mail', 'Chimp', 'Sales', 'Force', 'Coin', 'Base',
    'Cloud', 'Flare', 'Word', 'Press', 'Pay', 'Pal', 'Door', 'Dash', 'Snap', 'Chat',
    'Wealth', 'Front', 'We', 'Transfer', 'Skill', 'Share', 'Blue', 'Apron', 'Big', 'Commerce',
    'Red', 'Bull', 'Green', 'Light', 'Sweet', 'Dark', 'Trace', 'Get', 'Flow', 'Try',
    'Ghost', 'Join', 'Secret', 'Go', 'Cardless', 'Meet', 'Frank', 'Stripe', 'Atlas', 'Maker',
    'Hub', 'Care', 'Labs', 'Fintech', 'HQ',
  ],
  Prefixes: DOMAIN_PREFIXES,
  Suffixes: DOMAIN_SUFFIXES,
  'Corporate Prefixes': [
    'Apex', 'Prime', 'Vanguard', 'Summit', 'Atlas', 'Crown', 'Sterling', 'Core',
    'Merit', 'Veritas', 'Nexus', 'Capital', 'Global', 'United', 'Keystone', 'Aegis',
    'Anchor', 'Harbor', 'Crest', 'Ascent', 'Bridge', 'Beacon', 'Vector', 'Matrix',
    'Strata', 'Pinnacle', 'Frontier', 'Horizon', 'Vertex', 'Clear', 'True', 'Noble',
    'Grand', 'First', 'Alpha', 'Metric', 'North', 'Union', 'Axis', 'Fortis',
  ],
  Shop: [
    'Cart', 'Market', 'Shelf', 'Crate', 'Goods', 'Bazaar', 'Depot', 'Supply',
    'Boutique', 'Store', 'Trade', 'Outlet', 'Vault', 'Foundry', 'Parcel', 'Pick',
    'Basket', 'Stock', 'Exchange', 'Emporium', 'Gallery', 'Counter', 'Merchant', 'Mart',
    'Rack', 'Curate', 'Select', 'Stash', 'Craft', 'Atelier', 'Warehouse', 'Showroom',
    'Trade', 'Find', 'Deal', 'Haul', 'Box', 'Bundle', 'Direct', 'Fresh',
  ],
  'News & Blogging': [
    'Dispatch', 'Chronicle', 'Ledger', 'Brief', 'Digest', 'Courier', 'Press', 'Journal',
    'Gazette', 'Pulse', 'Monitor', 'Bulletin', 'Signal', 'Thread', 'Wire', 'Scope',
    'Report', 'Column', 'Folio', 'Edition', 'Beacon', 'Observer', 'Review', 'Daily',
    'Weekly', 'Post', 'Voice', 'Echo', 'Note', 'Memo', 'Story', 'Page',
    'Desk', 'Beat', 'Headline', 'Insight', 'Outlook', 'Current', 'Radar', 'Archive',
  ],
  Consulting: [
    'Advisory', 'Partners', 'Strategy', 'Counsel', 'Insight', 'Bridge', 'Compass', 'Path',
    'Method', 'Frame', 'Blueprint', 'Anchor', 'Summit', 'Pillar', 'Catalyst', 'Guide',
    'Resolve', 'Clarity', 'Vector', 'Edge', 'Logic', 'Metric', 'Benchmark', 'Practice',
    'Group', 'Guild', 'Collective', 'Solutions', 'Works', 'craft', 'Steward', 'Mentor',
    'Focus', 'Scale', 'Elevate', 'Pivot', 'Align', 'Harbor', 'Trust', 'Merit',
  ],
  Social: [
    'Circle', 'Tribe', 'Hive', 'Crew', 'Club', 'Meet', 'Gather', 'Relay',
    'Loop', 'Pulse', 'Wave', 'Spark', 'Share', 'Ping', 'Chime', 'Connect',
    'Link', 'Vibe', 'Town', 'Square', 'Plaza', 'Commons', 'Forum', 'Lounge',
    'Table', 'Camp', 'Roost', 'Nest', 'Knot', 'Crowd', 'Guild', 'Mingle',
    'Shout', 'Echo', 'Wave', 'Buzz', 'Thread', 'Match', 'Ally', 'Kin',
  ],
  Services: [
    'Care', 'Assist', 'Direct', 'Pro', 'Express', 'Swift', 'Ready', 'Fix',
    'Shield', 'Guard', 'Clean', 'Build', 'Craft', 'Field', 'Works', 'Crew',
    'Team', 'Force', 'Grid', 'Desk', 'Hub', 'Line', 'Point', 'Way',
    'Path', 'Aid', 'Solve', 'Serve', 'Check', 'Prime', 'Trust', 'Sure',
    'Steady', 'Solid', 'Local', 'Metro', 'Civic', 'Handy', 'Master', 'Right',
  ],
  Unique: [
    'Zest', 'Velo', 'Kairo', 'Opal', 'Quill', 'Nimbus', 'Loom', 'Trellis',
    'Prism', 'Cinder', 'Zephyr', 'Bramble', 'Cobalt', 'Saffron', 'Sable', 'Verve',
    'Solace', 'Lucid', 'Kinetik', 'Aether', 'Onyx', 'Fjord', 'Dune', 'Kestrel',
    'Juniper', 'Linden', 'Mosiac', 'Clover', 'Cipher', 'Lyric', 'Tonic', 'Flint',
    'Ember', 'Nectar', 'Brio', 'Halcyon', 'Vesper', 'Arcadia', 'Cadence', 'Orbit',
  ],
  'Tech & SaaS Roots': [
    'Stack', 'Pulse', 'Grid', 'Sync', 'Cloud', 'Flow', 'Node', 'Signal', 'Core', 'Forge',
    'Byte', 'Logic', 'Spark', 'Pixel', 'Scale', 'Relay', 'Shift', 'Port', 'Data', 'Link',
    'Layer', 'Mesh', 'Loop', 'Metric', 'Scope', 'Stream', 'Vector', 'Dock', 'Vault', 'Wire',
  ],
  'Action Verbs': [
    'Launch', 'Build', 'Boost', 'Track', 'Drive', 'Spark', 'Craft', 'Swift', 'Snap', 'Lift',
    'Leap', 'Flow', 'Mint', 'Forge', 'Cast', 'Pulse', 'Beam', 'Glide', 'Dash', 'Roam',
    'Shift', 'Rise', 'Grow', 'Reach', 'Guide', 'Unlock', 'Solve', 'Jump', 'Blend', 'Shape',
  ],
  'Trust & Luxury': [
    'Crown', 'Apex', 'Prime', 'Crest', 'Vanguard', 'Noble', 'Aura', 'Verge', 'Haven', 'Vault',
    'Pure', 'True', 'Silver', 'Gold', 'Anchor', 'Summit', 'Beacon', 'Opal', 'Sterling', 'Valor',
    'Regal', 'Legacy', 'Trust', 'Merit', 'Grace', 'Pillar', 'Atelier', 'House', 'Craft', 'Select',
  ],
  'Nature & Elements': [
    'Cedar', 'River', 'Peak', 'Ember', 'Stone', 'Brook', 'Pine', 'Frost', 'Horizon', 'Meadow',
    'Solar', 'Breeze', 'Canyon', 'Ridge', 'Flint', 'Willow', 'Moss', 'Tide', 'Dawn', 'Fern',
    'Oak', 'Grove', 'Coast', 'Summit', 'Cloud', 'Slate', 'Amber', 'Bloom', 'Leaf', 'Terra',
  ],
  'Short 3-4 Letter Roots': [
    'Hub', 'Lab', 'Bit', 'Zen', 'Vox', 'Lux', 'Ace', 'Arc', 'Jet', 'Ray',
    'Orb', 'Fox', 'Oak', 'Bay', 'Key', 'Hex', 'Neo', 'Pro', 'Max', 'Sky',
    'Mint', 'Flow', 'Grid', 'Sync', 'Nest', 'Dock', 'Bolt', 'Edge', 'Peak', 'Wave',
  ],
};

export const COMPOUND_CONCEPTS = [
  'Speed & Agility',
  'Trust & Security',
  'Growth & Momentum',
  'Luxury & Craft',
  'Simplicity & Clarity',
  'Innovation & Future',
  'Strength & Stability',
  'Warmth & Community',
  'Precision & Intelligence',
  'Custom',
] as const;

export const RANDOM_DICTIONARY_WORDS: readonly string[] = [
  'Acorn', 'Amber', 'Anchor', 'Anvil', 'Atlas', 'Beacon', 'Birch', 'Bramble', 'Breeze', 'Brig',
  'Brook', 'Canyon', 'Canvas', 'Cedar', 'Cinder', 'Citrus', 'Clover', 'Cobalt', 'Compass', 'Copper',
  'Coral', 'Crest', 'Crystal', 'Current', 'Cypress', 'Drift', 'Echo', 'Ember', 'Falcon', 'Feather',
  'Fern', 'Finch', 'Flint', 'Forest', 'Fossil', 'Granite', 'Grove', 'Harbor', 'Harvest', 'Haven',
  'Hawk', 'Hazel', 'Hearth', 'Horizon', 'Indigo', 'Ivory', 'Jasper', 'Juniper', 'Kettle', 'Keystone',
  'Kindle', 'Lantern', 'Lark', 'Laurel', 'Linden', 'Loom', 'Lotus', 'Maple', 'Marble', 'Meadow',
  'Mosaic', 'Nectar', 'North', 'Olive', 'Opal', 'Orbit', 'Osprey', 'Pebble', 'Pelican', 'Pillar',
  'Pine', 'Plum', 'Prism', 'Quarry', 'Quartz', 'Quill', 'Raven', 'Redwood', 'Relay', 'Ridge',
  'Ripple', 'Saffron', 'Sage', 'Shadow', 'Signal', 'Silver', 'Slate', 'Sparrow', 'Spruce', 'Starling',
  'Sterling', 'Summit', 'Thistle', 'Timber', 'Trellis', 'Tulip', 'Valley', 'Velvet', 'Verve', 'Walnut',
  'Willow', 'Wren', 'Zephyr',
];

export function parseCustomWordlistText(raw?: string): string[] {
  if (!raw || !raw.trim()) return [];
  const tokens = raw
    .split(/[\n,;\t\s]+/)
    .map((token) => token.trim().replace(/[^a-zA-Z0-9-]/g, ''))
    .filter((token) => token.length >= 1 && token.length <= 24);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const token of tokens) {
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(token);
    }
    if (unique.length >= 120) break;
  }
  return unique;
}

export const GEO_COUNTRIES = [
  'US',
  'UK',
  'Australia',
  'Canada',
  'Spain',
  'Portugal',
  'Italy',
  'France',
  'UAE',
] as const;
export type GeoCountry = (typeof GEO_COUNTRIES)[number];

export const GEO_CITIES: Record<GeoCountry, readonly string[]> = {
  US: [
    'Austin', 'Miami', 'Denver', 'Seattle', 'Chicago', 'Dallas',
    'Phoenix', 'Nashville', 'Boston', 'Atlanta', 'Portland', 'Charlotte',
    'SanDiego', 'Tampa', 'Raleigh', 'Houston',
  ],
  UK: [
    'London', 'Manchester', 'Bristol', 'Birmingham', 'Leeds', 'Edinburgh',
    'Glasgow', 'Liverpool', 'Oxford', 'Cambridge', 'Sheffield', 'Bath',
  ],
  Australia: [
    'Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Canberra',
    'GoldCoast', 'Hobart',
  ],
  Canada: [
    'Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa', 'Edmonton',
    'Winnipeg', 'Halifax',
  ],
  Spain: [
    'Madrid', 'Barcelona', 'Valencia', 'Seville', 'Zaragoza', 'Malaga',
    'Murcia', 'Palma', 'LasPalmas', 'Bilbao', 'Alicante', 'Cordoba',
    'Valladolid', 'Vigo', 'Gijon', 'Hospitalet', 'Vitoria', 'ACoruna',
    'Granada', 'Elche', 'Oviedo', 'Badalona', 'Cartagena', 'Terrassa',
    'Jerez', 'Sabadell', 'SantaCruz', 'Mostoles', 'Alcala', 'Pamplona',
    'Fuenlabrada', 'Almeria', 'Leganes', 'SanSebastian', 'Burgos', 'Santander',
    'Castellon', 'Getafe', 'Albacete', 'Alcorcon', 'Logrono', 'Badajoz',
    'Salamanca', 'Huelva', 'Marbella', 'Lleida', 'Tarragona', 'Leon',
    'Cadiz', 'Jaen', 'Ourense', 'Girona', 'Lugo', 'Santiago',
    'Toledo', 'Segovia', 'Cuenca', 'Avila', 'Ibiza', 'Benidorm',
    'Fuengirola', 'Torremolinos', 'Estepona', 'Reus', 'Mataro', 'Manresa',
    'Algeciras', 'Torrevieja', 'Orihuela', 'Lorca', 'Caceres', 'Merida',
    'Guadalajara', 'Pontevedra', 'Ferrol', 'Huesca', 'Teruel', 'Soria',
    'Palencia', 'Zamora', 'CiudadReal', 'Gandia', 'Denia', 'Sitges',
    'Salou', 'Lloret', 'Roquetas', 'ElEjido', 'Telde', 'Arrecife',
  ],
  Portugal: [
    'Lisbon', 'Porto', 'VilaNovaDeGaia', 'Amadora', 'Braga', 'Funchal',
    'Coimbra', 'Setubal', 'Almada', 'AgualvaCacem', 'Queluz', 'Aveiro',
    'Guimaraes', 'Faro', 'Evora', 'Leiria', 'Viseu', 'Portimao',
    'Matosinhos', 'Gondomar', 'Sintra', 'Cascais', 'Oeiras', 'Loures',
    'Barreiro', 'Maia', 'Barcelos', 'CasteloBranco', 'Santarem', 'Beja',
    'PontaDelgada', 'VianaDoCastelo', 'Covilha', 'FigueiraDaFoz', 'Lagos', 'Albufeira',
    'Chaves', 'Braganca', 'CaldasDaRainha', 'TorresVedras', 'VilaReal', 'Guarda',
    'Portalegre', 'Tomar', 'Montijo', 'Seixal', 'Tavira', 'Olhao',
    'Loule', 'Silves', 'Espinho', 'PovoaDeVarzim', 'VilaDoConde', 'Odivelas',
    'Palmela', 'Sesimbra', 'Sines', 'Nazare', 'Peniche', 'Obidos',
    'Fatima', 'Abrantes', 'TorresNovas', 'Elvas', 'VilaNovaDeFamalicao', 'SantoTirso',
    'Penafiel', 'Ovar', 'MarinhaGrande', 'Lamego', 'Mirandela', 'AngraDoHeroismo',
    'Horta', 'CamaraDeLobos', 'SantaCruzMadeira',
  ],
  Italy: [
    'Rome', 'Milan', 'Naples', 'Turin', 'Palermo', 'Genoa',
    'Bologna', 'Florence', 'Bari', 'Catania', 'Venice', 'Verona',
    'Messina', 'Padua', 'Trieste', 'Brescia', 'Taranto', 'Prato',
    'Modena', 'ReggioCalabria', 'ReggioEmilia', 'Perugia', 'Ravenna', 'Livorno',
    'Cagliari', 'Foggia', 'Rimini', 'Salerno', 'Ferrara', 'Sassari',
    'Latina', 'Monza', 'Syracuse', 'Pescara', 'Bergamo', 'Forli',
    'Trento', 'Vicenza', 'Terni', 'Bolzano', 'Novara', 'Piacenza',
    'Ancona', 'Andria', 'Arezzo', 'Udine', 'Cesena', 'Lecce',
    'Pesaro', 'Barletta', 'Alessandria', 'LaSpezia', 'Pisa', 'Como',
    'Lucca', 'Parma', 'Siena', 'Sorrento', 'Amalfi', 'Capri',
    'Matera', 'Treviso', 'Mantua', 'Cremona', 'Savona', 'Asti',
    'Pavia', 'Ragusa', 'Taormina', 'Agrigento', 'Brindisi', 'Catanzaro',
    'Cosenza', 'Potenza', 'Campobasso', 'LAquila', 'Viterbo', 'Grosseto',
    'Pistoia', 'Massa', 'Carrara', 'Varese', 'Lecco', 'BustoArsizio',
    'Cuneo', 'Olbia', 'Alghero', 'Marsala', 'Trapani', 'Caserta',
    'Avellino', 'Benevento', 'Frosinone', 'Rieti', 'Crotone', 'ViboValentia',
    'Sanremo', 'Positano', 'Ravello', 'Cortina',
  ],
  France: [
    'Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes',
    'Montpellier', 'Strasbourg', 'Bordeaux', 'Lille', 'Rennes', 'Reims',
    'Toulon', 'SaintEtienne', 'LeHavre', 'Grenoble', 'Dijon', 'Angers',
    'Nimes', 'Villeurbanne', 'ClermontFerrand', 'AixEnProvence', 'Brest', 'Tours',
    'Amiens', 'Limoges', 'Annecy', 'Perpignan', 'Boulogne', 'Metz',
    'Besancon', 'Orleans', 'Rouen', 'Mulhouse', 'Caen', 'Nancy',
    'Avignon', 'Poitiers', 'Versailles', 'Antibes', 'Cannes', 'Biarritz',
    'LaRochelle', 'SaintMalo', 'Colmar', 'Bayonne', 'Pau', 'Chambery',
    'Troyes', 'Lorient', 'Dunkirk', 'Calais', 'Valence', 'Cherbourg',
    'Arles', 'Carcassonne', 'SaintTropez', 'Deauville', 'Menton', 'Ajaccio',
    'Bastia', 'Beziers', 'Narbonne', 'Sete', 'Tarbes', 'Montauban',
    'Agen', 'Angouleme', 'Niort', 'Vannes', 'Quimper', 'SaintBrieuc',
    'Laval', 'LeMans', 'Chartres', 'Blois', 'Bourges', 'Nevers',
    'Auxerre', 'Chalon', 'Macon', 'BourgEnBresse', 'Chamonix', 'SaintDenis',
    'Nanterre', 'Creteil', 'SaintNazaire', 'LaRocheSurYon', 'Pauillac', 'Grasse',
    'Frejus', 'Hyeres', 'Cassis', 'AixLesBains', 'Gap', 'Briancon',
    'Rodez', 'Albi', 'Cahors', 'Perigueux', 'Bergerac', 'Cognac',
  ],
  UAE: [
    'Dubai', 'AbuDhabi', 'Sharjah', 'AlAin', 'Ajman', 'RasAlKhaimah',
    'Fujairah', 'UmmAlQuwain', 'KhorFakkan', 'Kalba', 'Dibba', 'AlDhaid',
    'MadinatZayed', 'Ruwais', 'Liwa', 'Hatta', 'JebelAli', 'Ghayathi',
    'Mirfa', 'Sila', 'Masfut', 'AlMadam', 'AlHamriyah', 'AlRams',
    'Masafi', 'BaniYas', 'Mussafah', 'Sweihan', 'AlKhatim', 'AlWathba',
    'Delma', 'AlJazirah', 'Shaam', 'KhorKhuwair', 'AlDhafra', 'AlShawamekh',
    'AlRaha', 'YasIsland', 'Saadiyat', 'PalmJumeirah', 'DubaiMarina', 'Deira',
    'BurDubai', 'AlBarsha', 'Jumeirah', 'BusinessBay', 'AlQusais', 'AlNahda',
    'Muwaileh', 'AlMajaz', 'AlKhan', 'AlMina', 'FalajAlMualla', 'Manama',
    'AlManama', 'Mleiha', 'AlBatayeh', 'WadiAlHelo', 'AlHayer', 'AlFaqa',
  ],
};

export const GEO_JOB_CATEGORIES = [
  'Home Services & Trades',
  'Legal, Financial & Business Services',
  'Real Estate & Housing',
  'Healthcare, Medical & Wellness',
  'Automotive & Transport',
  'Beauty & Personal Care',
  'Travel, Hospitality & Food',
  'Events, Creative & Media',
  'Education & Training',
  'Pets & Animal Care',
  'Repairs, Apparel & Security',
] as const;

export type GeoJobCategory = (typeof GEO_JOB_CATEGORIES)[number];

export const GEO_JOBS_BY_CATEGORY: Record<GeoJobCategory, readonly string[]> = {
  'Home Services & Trades': [
    'Plumber', 'Plumbing', 'Drain Cleaning', 'Water Heater', 'Leak Detection',
    'Sewer Repair', 'HVAC', 'Air Conditioning', 'AC Repair', 'Heating',
    'Furnace Repair', 'Electrician', 'Electrical', 'Solar', 'Solar Panels',
    'Contractor', 'General Contractor', 'Roofing', 'Roofer', 'Remodeling',
    'Renovation', 'Kitchen Remodel', 'Bathroom Remodel', 'Flooring', 'Tile',
    'Drywall', 'Insulation', 'Concrete', 'Masonry', 'Framing',
    'Handyman', 'Landscaping', 'Landscaper', 'Lawn Care', 'Tree Service',
    'Fencing', 'Fence Company', 'Deck Builder', 'Paving', 'Asphalt',
    'Pressure Washing', 'Power Washing', 'Window Cleaning', 'Gutter Cleaning', 'Pool Service',
    'Pool Builder', 'Garage Door', 'Painting', 'Painter', 'Cleaning',
    'Cleaner', 'Maid Service', 'Carpet Cleaning', 'Upholstery Cleaning', 'Janitorial',
    'Junk Removal', 'Hauling', 'Mold Remediation', 'Water Damage', 'Fire Restoration',
    'Pest Control', 'Exterminator', 'Locksmith',
  ],
  'Legal, Financial & Business Services': [
    'Lawyer', 'Attorney', 'Law Firm', 'Legal', 'Personal Injury Lawyer',
    'Criminal Defense', 'Divorce Lawyer', 'Family Law', 'Immigration Lawyer', 'Estate Planning',
    'Bankruptcy Lawyer', 'Real Estate Attorney', 'DUI Lawyer', 'Tax Attorney', 'Notary',
    'Accountant', 'CPA', 'Bookkeeping', 'Tax Prep', 'Financial Advisor',
    'Wealth Management', 'Insurance', 'Auto Insurance', 'Home Insurance', 'Life Insurance',
    'Health Insurance', 'Mortgage', 'Mortgage Broker', 'Loans', 'Payday Loans',
    'Credit Repair', 'Debt Relief', 'Marketing', 'Digital Marketing', 'SEO',
    'Web Design', 'Branding', 'PR', 'Staffing', 'Recruiting',
    'Recruitment', 'Temp Agency', 'Consulting', 'IT Services', 'Managed IT',
    'Cybersecurity', 'Virtual Assistant', 'Coworking', 'Office Space', 'Printing',
    'Signs', 'Signage', 'Translation', 'Interpreter',
  ],
  'Real Estate & Housing': [
    'Real Estate', 'Realtor', 'Realtors', 'Homes', 'Houses',
    'Property', 'Properties', 'Apartments', 'Rentals', 'Condos',
    'Lofts', 'Townhomes', 'Luxury Homes', 'Commercial Real Estate', 'Land',
    'Lots', 'Property Management', 'Home Staging', 'Home Inspection', 'Appraisal',
    'Appraiser', 'Moving', 'Mover', 'Movers', 'Moving Company',
    'Storage', 'Self Storage', 'Senior Living', 'Assisted Living', 'Nursing Home',
    'Student Housing', 'Vacation Rentals',
  ],
  'Healthcare, Medical & Wellness': [
    'Doctor', 'Clinic', 'Urgent Care', 'Hospital', 'Pharmacy',
    'Surgeon', 'Plastic Surgery', 'Cosmetic Surgery', 'Dermatology', 'Dermatologist',
    'Cardiology', 'Orthopedics', 'Pediatrics', 'Pediatrician', 'OBGYN',
    'Fertility', 'Eye Care', 'Optometrist', 'Lasik', 'Hearing Aids',
    'Physical Therapy', 'Rehab', 'Addiction Treatment', 'Mental Health', 'Therapy',
    'Therapist', 'Counseling', 'Psychologist', 'Psychiatrist', 'Home Care',
    'Hospice', 'Dentist', 'Dental', 'Orthodontics', 'Orthodontist',
    'Braces', 'Invisalign', 'Dental Implants', 'Cosmetic Dentistry', 'Emergency Dentist',
    'Chiropractor', 'Chiropractic', 'Acupuncture', 'Massage', 'Massage Therapy',
    'Spa', 'Med Spa', 'Day Spa', 'Gym', 'Fitness',
    'Personal Trainer', 'Yoga', 'Pilates', 'CrossFit', 'Nutritionist',
    'Dietitian', 'Weight Loss', 'Cryotherapy',
  ],
  'Automotive & Transport': [
    'Auto Repair', 'Mechanic', 'Car Dealer', 'Used Cars', 'Auto Sales',
    'Body Shop', 'Collision Repair', 'Towing', 'Tow Truck', 'Tire Shop',
    'Tires', 'Brake Repair', 'Transmission', 'Oil Change', 'Auto Glass',
    'Windshield Repair', 'Car Detailing', 'Auto Detailing', 'Car Wash', 'Window Tinting',
    'Car Wrap', 'EV Charging', 'Taxi', 'Cab', 'Limo',
    'Limousine', 'Chauffeur', 'Car Rental', 'Van Rental', 'Bus Rental',
    'Charter Bus', 'Shuttle', 'Airport Transfer', 'Trucking', 'Freight',
    'Logistics', 'Courier', 'Delivery', 'Messenger', 'Shipping',
  ],
  'Beauty & Personal Care': [
    'Hair Salon', 'Barber', 'Barber Shop', 'Nail Salon', 'Nails',
    'Beauty Salon', 'Esthetician', 'Facial', 'Waxing', 'Laser Hair Removal',
    'Microblading', 'Lash Extensions', 'Brow Bar', 'Makeup Artist', 'Tanning',
    'Spray Tan', 'Tattoo', 'Tattoo Shop', 'Piercing',
  ],
  'Travel, Hospitality & Food': [
    'Travel', 'Tours', 'Tour Guide', 'Tourism', 'Sightseeing',
    'Excursions', 'Cruises', 'Yacht Charter', 'Boat Rental', 'Jet Ski',
    'Hotels', 'Resorts', 'Hostel', 'Bed and Breakfast', 'BnB',
    'Eco Lodge', 'Airport Parking', 'Restaurant', 'Restaurants', 'Catering',
    'Caterer', 'Bakery', 'Cafe', 'Coffee', 'Coffee Shop',
    'Pizza', 'Sushi', 'Steakhouse', 'BBQ', 'Vegan',
    'Food Truck', 'Bar', 'Lounge', 'Brewery', 'Winery',
    'Liquor Store', 'Delivery', 'Meal Prep',
  ],
  'Events, Creative & Media': [
    'Event Planner', 'Wedding Planner', 'Weddings', 'Bridal', 'Venue',
    'Event Venue', 'Banquet Hall', 'Party Rental', 'Tent Rental', 'DJ',
    'Band', 'Live Music', 'Florist', 'Flowers', 'Photographer',
    'Photography', 'Videographer', 'Videography', 'Photo Booth', 'Magician',
    'Balloon Decor', 'Graphic Design', 'Interior Design', 'Architect', 'Architecture',
    'Studio', 'Recording Studio', 'Production', 'Video Production', 'Animation',
    'Social Media', 'Influencer',
  ],
  'Education & Training': [
    'Tutor', 'Tutoring', 'Test Prep', 'Driving School', 'Music Lessons',
    'Piano Lessons', 'Guitar Lessons', 'Dance Studio', 'Martial Arts', 'Karate',
    'Boxing', 'Swim Lessons', 'Preschool', 'Daycare', 'Childcare',
    'Nanny', 'Babysitter', 'Summer Camp', 'Language School', 'ESL',
    'Coding Bootcamp', 'Trade School', 'College',
  ],
  'Pets & Animal Care': [
    'Vet', 'Veterinarian', 'Animal Hospital', 'Pet Care', 'Pet Sitting',
    'Dog Walking', 'Dog Grooming', 'Pet Grooming', 'Dog Training', 'Dog Boarding',
    'Kennel', 'Pet Store', 'Pet Bakery', 'Emergency Vet',
  ],
  'Repairs, Apparel & Security': [
    'Phone Repair', 'iPhone Repair', 'Screen Repair', 'Computer Repair', 'Laptop Repair',
    'Mac Repair', 'TV Repair', 'Appliance Repair', 'Watch Repair', 'Shoe Repair',
    'Tailor', 'Alterations', 'Dry Cleaning', 'Dry Cleaner', 'Laundry',
    'Laundromat', 'Security', 'Security Guards', 'Alarm Systems', 'CCTV',
    'Home Security', 'Private Investigator', 'PI', 'Bail Bonds', 'Process Server',
  ],
};

export const GEO_JOBS: readonly string[] = Array.from(
  new Set(GEO_JOB_CATEGORIES.flatMap((category) => GEO_JOBS_BY_CATEGORY[category]))
);

export const COMBINATION_LANGUAGES = [
  'English',
  'Spanish',
  'Portuguese',
  'Italian',
  'French',
  'Arabic',
  'German',
  'Match City',
] as const;

export type CombinationLanguage = (typeof COMBINATION_LANGUAGES)[number];

export const GEO_ORDERS = [
  'City + Service',
  'Service + City',
  'Either Order',
] as const;

export const NAMING_STYLES = [
  'Brandable/Abstract',
  'Two-Word Compound',
  'Exact-Match SEO',
  'Invented/Portmanteau',
  'Short & Punchy',
  'Prefix/Suffix',
] as const;

export const TLDS = [
  '.com',
  '.ai',
  '.io',
  '.co',
  '.net',
  '.org',
  '.app',
  '.shop',
  '.xyz',
  '.si',
] as const;

export const GENERATE_COUNTS = [10, 20, 30, 50, 100] as const;

export const AvailabilityStatusSchema = z.enum([
  'Available',
  'Likely Available',
  'Taken',
  'Unknown',
  'Check Availability',
]);

export type AvailabilityStatus = z.infer<typeof AvailabilityStatusSchema>;

export const AvailabilitySourceSchema = z.enum(['rdap', 'dns', 'none']);

export const ReviewStageSchema = z.enum(['Saved', 'Shortlisted', 'Finalist']);
export type ReviewStage = z.infer<typeof ReviewStageSchema>;
export const REVIEW_STAGES: readonly ReviewStage[] = ['Saved', 'Shortlisted', 'Finalist'];

export const NAMESTATION_STRATEGIES = [
  'Compound',
  'Prefix',
  'Suffix',
  'Blended',
  'Exact-Geo',
  'Short-Brandable',
] as const;

export type NameStationStrategy = (typeof NAMESTATION_STRATEGIES)[number];

export function estimateSyllables(raw: string): number {
  const clean = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, Math.min(8, groups ? groups.length : 1));
}

export const DomainIdeaSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .transform((val) => val.toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/g, '')),
  name: z
    .string()
    .trim()
    .min(2)
    .max(40),
  tld: z.string().trim().min(2).max(12),
  style: z.string().trim().min(2).max(40),
  strategy: z.string().trim().min(2).max(40).optional(),
  syllables: z.coerce.number().int().min(1).max(8).optional(),
  tagline: z.string().trim().min(3).max(120),
  rationale: z.string().trim().min(5).max(260),
  brandabilityScore: z.coerce.number().int().min(1).max(100),
  seoScore: z.coerce.number().int().min(1).max(100),
  availabilityStatus: z
    .string()
    .optional()
    .transform((val): AvailabilityStatus => {
      if (val === 'Available' || val === 'Likely Available' || val === 'Taken' || val === 'Unknown') {
        return val;
      }
      return 'Check Availability';
    }),
  availabilitySource: AvailabilitySourceSchema.optional(),
});

export type DomainIdea = z.infer<typeof DomainIdeaSchema>;

export const EngineSuggestionSchema = z.object({
  domain: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .transform((val) => val.toLowerCase().replace(/^https?:\/\//, '').replace(/[^a-z0-9.-]/g, '')),
  sld: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2).max(40).optional(),
  tld: z.string().trim().min(2).max(12),
  strategy: z.string().trim().min(2).max(40).optional(),
  style: z.string().trim().min(2).max(40).optional(),
  syllables: z.coerce.number().int().min(1).max(8).optional(),
  tagline: z.string().trim().min(3).max(120).optional(),
  rationale: z.string().trim().min(5).max(260),
  brandabilityScore: z.coerce.number().int().min(1).max(100).optional(),
  seoScore: z.coerce.number().int().min(1).max(100).optional(),
});

export const GenerationEngineOutputSchema = z.object({
  mode: z.enum(['description', 'two-word', 'geo']).optional(),
  relatedWords: z.array(z.string().trim().min(2).max(32)).max(16).default([]),
  suggestions: z.array(EngineSuggestionSchema).min(1),
});

export const DomainIdeaArraySchema = z.array(DomainIdeaSchema).min(1);

export const TWO_WORD_ORDERS = [
  'Either Order',
  'Word 1 + Word 2',
  'Word 2 + Word 1',
] as const;

export const GenerateRequestSchema = z
  .object({
    mode: z.enum(['description', 'two-word', 'geo']).default('description'),
    keyword: z.string().trim().max(1000).default(''),
    industry: z.string().trim().min(2).max(60).default('SaaS / Tech'),
    customIndustry: z.string().trim().max(60).optional(),
    wordOne: z.string().trim().max(80).optional(),
    wordOneSource: z.enum(COMPOUND_WORD_SOURCES).default('topic'),
    wordOneWordlist: z.string().trim().max(60).optional(),
    wordOneNiche: z.string().trim().max(60).optional(),
    wordOneCustomNiche: z.string().trim().max(60).optional(),
    wordOneConcept: z.string().trim().max(80).optional(),
    wordOneCustomWords: z.string().trim().max(2500).optional(),
    wordOneDictHint: z.string().trim().max(80).optional(),
    wordTwo: z.string().trim().max(80).optional(),
    wordTwoSource: z.enum(COMPOUND_WORD_SOURCES).default('wordlist'),
    wordTwoWordlist: z.string().trim().max(60).optional(),
    wordTwoNiche: z.string().trim().max(60).optional(),
    wordTwoCustomNiche: z.string().trim().max(60).optional(),
    wordTwoConcept: z.string().trim().max(80).optional(),
    wordTwoCustomWords: z.string().trim().max(2500).optional(),
    wordTwoDictHint: z.string().trim().max(80).optional(),
    wordOrder: z.enum(TWO_WORD_ORDERS).default('Either Order'),
    geoCities: z.array(z.string().trim().max(40)).max(20).optional(),
    geoCustomCity: z.string().trim().max(40).optional(),
    geoJobs: z.array(z.string().trim().max(40)).max(20).optional(),
    geoCustomJob: z.string().trim().max(40).optional(),
    geoNiches: z.array(z.string().trim().max(60)).max(12).optional(),
    geoCustomNiche: z.string().trim().max(60).optional(),
    geoOrder: z.enum(GEO_ORDERS).default('City + Service'),
    styles: z.array(z.enum(NAMING_STYLES)).min(1, 'Select at least one naming style.').max(6),
    tlds: z.array(z.enum(TLDS)).min(1, 'Select at least one preferred TLD.').max(10),
    maxLength: z.coerce.number().int().min(6).max(22).default(14),
    count: z.coerce
      .number()
      .int()
      .min(1, 'Count must be between 1 and 100.')
      .max(100, 'Count must be between 1 and 100.')
      .default(10),
    excludeDomains: z.array(z.string().max(60)).max(200).optional(),
    availableOnly: z.boolean().default(true),
    prefixWord: z.string().trim().max(20).optional(),
    suffixWord: z.string().trim().max(20).optional(),
    allowHyphens: z.boolean().optional().default(false),
    allowNumbers: z.boolean().optional().default(false),
    wordPopularity: z.enum(['any', 'popular', 'balanced', 'unique']).optional().default('any'),
    shortenMode: z
      .enum(['off', 'city-abbr', 'drop-vowels', 'blend-overlap', 'trim-endings'])
      .optional()
      .default('off'),
    languages: z
      .array(z.enum(COMBINATION_LANGUAGES))
      .min(1, 'Select at least one language.')
      .max(COMBINATION_LANGUAGES.length)
      .optional()
      .default(['English']),
  })
  .superRefine((data, ctx) => {
    if (data.mode === 'description' && data.keyword.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Describe your business or enter a keyword.',
        path: ['keyword'],
      });
    }
    if (data.mode === 'two-word') {
      if (data.wordOneSource === 'none' && data.wordTwoSource === 'none') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'At least one of Part 1 or Part 2 must be active (both cannot be None).',
          path: ['wordOneSource'],
        });
      }
      const validateSlot = (
        label: string,
        source: CompoundWordSource,
        word: string | undefined,
        niche: string | undefined,
        customNiche: string | undefined,
        concept: string | undefined,
        customWords: string | undefined,
        pathKey: 'wordOne' | 'wordTwo',
      ) => {
        if (source === 'none') return;
        if (source === 'keyword' && !(word ?? '').trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Enter a keyword for ${label}.`,
            path: [pathKey],
          });
        }
        if (source === 'custom-wordlist' && parseCustomWordlistText(customWords).length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Enter at least one word in the Custom Wordlist for ${label}.`,
            path: [pathKey],
          });
        }
        if (source === 'topic' && niche === 'Custom' && !(customNiche ?? '').trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Enter a custom topic name for ${label}.`,
            path: [pathKey],
          });
        }
        if (source === 'concept' && !(concept ?? '').trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Select or enter a concept for ${label}.`,
            path: [pathKey],
          });
        }
      };

      validateSlot(
        'Part 1',
        data.wordOneSource,
        data.wordOne,
        data.wordOneNiche,
        data.wordOneCustomNiche,
        data.wordOneConcept,
        data.wordOneCustomWords,
        'wordOne',
      );
      validateSlot(
        'Part 2',
        data.wordTwoSource,
        data.wordTwo,
        data.wordTwoNiche,
        data.wordTwoCustomNiche,
        data.wordTwoConcept,
        data.wordTwoCustomWords,
        'wordTwo',
      );
    }
    if (data.mode === 'geo') {
      const hasCity =
        (data.geoCities && data.geoCities.length > 0) || Boolean(data.geoCustomCity?.trim());
      const hasJobOrNiche =
        (data.geoJobs && data.geoJobs.length > 0) ||
        Boolean(data.geoCustomJob?.trim()) ||
        (data.geoNiches && data.geoNiches.length > 0) ||
        Boolean(data.geoCustomNiche?.trim());
      if (!hasCity) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one city or enter a custom city.',
          path: ['geoCities'],
        });
      }
      if (!hasJobOrNiche) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select at least one job/service or niche to pair with your cities.',
          path: ['geoJobs'],
        });
      }
    }
  });

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const VariationsRequestSchema = z.object({
  seedDomain: z.string().trim().min(3).max(60),
  seedName: z.string().trim().min(2).max(40),
  seedTld: z.string().trim().min(2).max(12),
  keyword: z.string().trim().max(1000).optional(),
  industry: z.string().trim().max(60).optional(),
  tlds: z.array(z.enum(TLDS)).min(1).max(9).optional(),
  maxLength: z.coerce.number().int().min(6).max(22).optional(),
  count: z.coerce.number().int().min(5).max(10).default(6),
  availableOnly: z.boolean().default(true),
  languages: z
    .array(z.enum(COMBINATION_LANGUAGES))
    .min(1)
    .max(COMBINATION_LANGUAGES.length)
    .optional(),
});

export type VariationsRequest = z.infer<typeof VariationsRequestSchema>;

export const BrandDirectionSchema = z.object({
  title: z.string().trim().min(2).max(60),
  mood: z.string().trim().min(4).max(140),
  fontVibe: z.string().trim().min(3).max(100),
  palette: z
    .array(
      z
        .string()
        .trim()
        .regex(/^#[0-9a-fA-F]{6}$/, 'Expected 6-digit hex color')
    )
    .min(3)
    .max(5),
});

export const DeepAnalysisSchema = z.object({
  domain: z.string().trim().min(3).max(60),
  radioTestScore: z.coerce.number().int().min(1).max(100),
  radioTestVerdict: z.string().trim().min(5).max(240),
  pronunciationTip: z.string().trim().min(3).max(180),
  phoneticSpelling: z.string().trim().min(2).max(80),
  socialHandle: z.string().trim().min(2).max(40),
  socialPlatforms: z
    .array(
      z.object({
        platform: z.string().trim().min(1).max(30),
        handleFormat: z.string().trim().min(2).max(50),
        tip: z.string().trim().min(3).max(120),
      })
    )
    .min(3)
    .max(5),
  brandDirections: z.array(BrandDirectionSchema).length(3),
  strengths: z.array(z.string().trim().min(3).max(120)).min(2).max(4),
  risks: z.array(z.string().trim().min(3).max(120)).min(1).max(3),
});

export type DeepAnalysis = z.infer<typeof DeepAnalysisSchema>;

export const AnalyzeRequestSchema = z.object({
  domain: z.string().trim().min(3).max(60),
  name: z.string().trim().min(2).max(40),
  tld: z.string().trim().min(2).max(12),
  style: z.string().trim().max(40).optional(),
  tagline: z.string().trim().max(120).optional(),
  rationale: z.string().trim().max(260).optional(),
  industry: z.string().trim().max(60).optional(),
  keyword: z.string().trim().max(1000).optional(),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const RelatedWordsRequestSchema = z.object({
  niche: z.string().trim().min(2, 'Enter or select a niche first.').max(60),
  excludeWords: z.array(z.string().max(30)).max(40).optional(),
  count: z.coerce.number().int().min(6).max(16).default(10),
});

export type RelatedWordsRequest = z.infer<typeof RelatedWordsRequestSchema>;

export type SortOption = 'brandability' | 'shortest' | 'alphabetical';

export function buildRegistrarUrls(domain: string) {
  const clean = domain.toLowerCase().replace(/[^a-z0-9.-]/g, '');
  const encoded = encodeURIComponent(clean);
  return {
    namecheap: `https://www.namecheap.com/domains/registration/results/?domain=${encoded}`,
    godaddy: `https://www.godaddy.com/domainsearch/find?domainToCheck=${encoded}`,
    whois: `https://www.whois.com/whois/${encoded}`,
  };
}

export const BulkCheckRequestSchema = z.object({
  domains: z
    .array(z.string().trim().min(3).max(80))
    .min(1, 'Enter at least one domain to check.')
    .max(50, 'You can check up to 50 domains at a time.'),
});

export type BulkCheckRequest = z.infer<typeof BulkCheckRequestSchema>;

export interface BulkCheckResultItem {
  domain: string;
  name: string;
  tld: string;
  availabilityStatus: AvailabilityStatus;
  availabilitySource: z.infer<typeof AvailabilitySourceSchema>;
}

export const APPRAISAL_TIERS = [
  'Hand-Reg / Starter',
  'Brandable Mid',
  'Commercial Strong',
  'Premium Asset',
  'Ultra-Premium',
] as const;

export const AppraisalTierSchema = z.enum(APPRAISAL_TIERS);
export type AppraisalTier = z.infer<typeof AppraisalTierSchema>;

export const AppraisalCompInputSchema = z.object({
  domain: z.string().trim().min(3).max(253),
  price: z.coerce.number().finite().positive().max(1_000_000_000),
  date: z.string().trim().max(32).default('Imported'),
  venue: z.string().trim().max(64).default('NameBio CSV'),
});

export type AppraisalCompInput = z.infer<typeof AppraisalCompInputSchema>;

export const AppraiseRequestSchema = z.object({
  domain: z.string().trim().min(3, 'Enter a valid domain name like example.com.').max(253),
  industry: z.string().trim().max(60).optional(),
  context: z.string().trim().max(400).optional(),
  importedComps: z.array(AppraisalCompInputSchema).max(500).optional(),
});

export type AppraiseRequest = z.infer<typeof AppraiseRequestSchema>;

export const DomainAppraisalSchema = z.object({
  domain: z.string().trim().min(3).max(253),
  estimatedValueLow: z.coerce.number().int().min(0).max(50000000),
  estimatedValueMid: z.coerce.number().int().min(0).max(50000000),
  estimatedValueHigh: z.coerce.number().int().min(0).max(50000000),
  tier: AppraisalTierSchema,
  overallScore: z.coerce.number().int().min(1).max(100),
  brandScore: z.coerce.number().int().min(1).max(100),
  seoCommercialScore: z.coerce.number().int().min(1).max(100),
  liquidityScore: z.coerce.number().int().min(1).max(100),
  tldPowerScore: z.coerce.number().int().min(1).max(100),
  radioTestScore: z.coerce.number().int().min(1).max(100),
  valuationSummary: z.string().trim().min(10).max(450),
  buyerPersonas: z.array(z.string().trim().min(2).max(120)).min(2).max(4),
  valueDrivers: z.array(z.string().trim().min(3).max(160)).min(2).max(5),
  valueRisks: z.array(z.string().trim().min(3).max(160)).min(1).max(4),
  monetizationAngles: z.array(z.string().trim().min(3).max(160)).min(2).max(4),
  comparablePatterns: z
    .array(
      z.object({
        archetype: z.string().trim().min(2).max(90),
        priceBand: z.string().trim().min(2).max(40),
        note: z.string().trim().min(4).max(180),
      })
    )
    .min(2)
    .max(4),
});

export type DomainAppraisal = z.infer<typeof DomainAppraisalSchema>;

export interface AppraisalMetrics {
  root: string;
  tld: string;
  length: number;
  hasHyphen: boolean;
  hasNumber: boolean;
  pattern: string;
  tldTier: string;
}

export type ValuationConfidence = 'High' | 'Medium' | 'Low';

export type ValuationSourceTag =
  | 'exact-sale'
  | 'niche-comps'
  | 'namebio-csv'
  | 'namebio-keyword'
  | 'namebio-tld'
  | 'structural-baseline';

export interface ValuationFactor {
  id: string;
  label: string;
  valueLabel: string;
  weightPct: number;
  detail: string;
  source: ValuationSourceTag;
}

export interface ValuationBreakdown {
  method: 'market-calibrated';
  confidenceLevel: ValuationConfidence;
  wholesaleFloor: number;
  retailLow: number;
  retailMid: number;
  retailHigh: number;
  detectedNiche: string;
  searchedKeywords: string[];
  primaryKeyword: string;
  sourcesUsed: ValuationSourceTag[];
  compCount: number;
  compMedianPrice: number | null;
  exactSalePrice: number | null;
  namebioKeywordUsed: string | null;
  namebioKeywordAvg: number | null;
  namebioKeywordSales: number;
  namebioTldAvg: number | null;
  namebioTldWholesaleAvg: number | null;
  namebioTld1ySales: number | null;
  tldMultiplierApplied: number;
  factors: ValuationFactor[];
}

export interface AppraisalNameBioSnapshot {
  retailByKeyword: Record<string, import('./namebioTypes.ts').RetailStatsResponse>;
  tldStats: import('./namebioTypes.ts').TldStatsResponse | null;
  comStats: import('./namebioTypes.ts').TldStatsResponse | null;
}

export interface AppraisalRecord {
  appraisal: DomainAppraisal;
  availabilityStatus: AvailabilityStatus;
  availabilitySource: z.infer<typeof AvailabilitySourceSchema>;
  metrics: AppraisalMetrics;
  appraisedAt: string;
  valuationBreakdown?: ValuationBreakdown;
  namebioSnapshot?: AppraisalNameBioSnapshot;
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export const ShortlistItemSchema = DomainIdeaSchema.extend({
  savedAt: z.string().optional(),
  notes: z.string().optional(),
  stage: ReviewStageSchema.optional(),
});

export type ShortlistItem = z.infer<typeof ShortlistItemSchema>;

export interface DeduplicateOptions {
  preferHigherScore?: boolean;
  excludeDomains?: string[];
}

function normalizeDomainKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/[^a-z0-9.-]/g, '');
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}

function parseRawJsonInput(raw: unknown): { ok: true; value: unknown } | { ok: false } {
  if (typeof raw === 'string') {
    const cleaned = stripJsonCodeFences(raw);
    if (!cleaned) return { ok: false };
    try {
      return { ok: true, value: JSON.parse(cleaned) };
    } catch {
      return { ok: false };
    }
  }
  if (raw === null || raw === undefined) {
    return { ok: false };
  }
  return { ok: true, value: raw };
}

function isBetterIdea(candidate: DomainIdea, existing: DomainIdea): boolean {
  if (candidate.brandabilityScore !== existing.brandabilityScore) {
    return candidate.brandabilityScore > existing.brandabilityScore;
  }
  return candidate.seoScore > existing.seoScore;
}

export function deduplicateDomainIdeas(
  ideas: DomainIdea[],
  options: DeduplicateOptions = {}
): DomainIdea[] {
  const { preferHigherScore = false, excludeDomains = [] } = options;
  const excludedSet = new Set(excludeDomains.map((d) => normalizeDomainKey(d)).filter(Boolean));
  const indexByDomain = new Map<string, number>();
  const deduped: DomainIdea[] = [];

  for (const idea of ideas) {
    const normalized = normalizeDomainKey(idea.domain);
    if (!normalized || excludedSet.has(normalized)) continue;

    const normalizedIdea: DomainIdea =
      idea.domain === normalized ? idea : { ...idea, domain: normalized };

    const existingIdx = indexByDomain.get(normalized);
    if (existingIdx === undefined) {
      indexByDomain.set(normalized, deduped.length);
      deduped.push(normalizedIdea);
    } else if (preferHigherScore && isBetterIdea(normalizedIdea, deduped[existingIdx])) {
      deduped[existingIdx] = normalizedIdea;
    }
  }

  return deduped;
}

export function parseDomainIdeasFromAi(
  raw: unknown,
  options: DeduplicateOptions = {}
): { ideas: DomainIdea[]; droppedCount: number } {
  const parsedJson = parseRawJsonInput(raw);
  if (!parsedJson.ok) {
    return { ideas: [], droppedCount: 0 };
  }

  let candidateArray: unknown[] | null = null;
  if (Array.isArray(parsedJson.value)) {
    candidateArray = parsedJson.value;
  } else if (parsedJson.value && typeof parsedJson.value === 'object') {
    const obj = parsedJson.value as Record<string, unknown>;
    for (const key of ['ideas', 'domains', 'items'] as const) {
      if (Array.isArray(obj[key])) {
        candidateArray = obj[key];
        break;
      }
    }
  }

  if (!candidateArray) {
    return { ideas: [], droppedCount: 0 };
  }

  const validIdeas: DomainIdea[] = [];
  let droppedCount = 0;

  for (const entry of candidateArray) {
    if (!entry || typeof entry !== 'object') {
      droppedCount++;
      continue;
    }

    const record = entry as Record<string, unknown>;
    const normalizedDomain =
      typeof record.domain === 'string' ? normalizeDomainKey(record.domain) : '';
    const rawTld = typeof record.tld === 'string' ? record.tld.trim().toLowerCase() : '';
    const normalizedTld = rawTld ? (rawTld.startsWith('.') ? rawTld : `.${rawTld}`) : '';

    const parsed = DomainIdeaSchema.safeParse({
      ...record,
      domain: normalizedDomain,
      tld: normalizedTld,
    });

    if (!parsed.success || !parsed.data.domain.includes('.')) {
      droppedCount++;
      continue;
    }

    validIdeas.push(parsed.data);
  }

  return {
    ideas: deduplicateDomainIdeas(validIdeas, options),
    droppedCount,
  };
}

export function safeParseDeepAnalysis(raw: unknown): DeepAnalysis | null {
  const parsedJson = parseRawJsonInput(raw);
  if (!parsedJson.ok || !parsedJson.value || typeof parsedJson.value !== 'object') {
    return null;
  }

  const record = parsedJson.value as Record<string, unknown>;
  const normalizedDomain =
    typeof record.domain === 'string' ? normalizeDomainKey(record.domain) : '';

  const parsed = DeepAnalysisSchema.safeParse({
    ...record,
    domain: normalizedDomain,
  });

  if (!parsed.success || !parsed.data.domain.includes('.')) {
    return null;
  }

  return parsed.data;
}

export function safeParseShortlist(raw: unknown): {
  items: ShortlistItem[];
  droppedCount: number;
} {
  const parsedJson = parseRawJsonInput(raw);
  if (!parsedJson.ok || !Array.isArray(parsedJson.value)) {
    return { items: [], droppedCount: 0 };
  }

  const seen = new Set<string>();
  const items: ShortlistItem[] = [];
  let droppedCount = 0;

  for (const entry of parsedJson.value) {
    if (!entry || typeof entry !== 'object') {
      droppedCount++;
      continue;
    }

    const record = entry as Record<string, unknown>;
    const normalizedDomain =
      typeof record.domain === 'string' ? normalizeDomainKey(record.domain) : '';
    const rawTld = typeof record.tld === 'string' ? record.tld.trim().toLowerCase() : '';
    const normalizedTld = rawTld ? (rawTld.startsWith('.') ? rawTld : `.${rawTld}`) : '';

    const parsed = ShortlistItemSchema.safeParse({
      ...record,
      domain: normalizedDomain,
      tld: normalizedTld,
    });

    if (!parsed.success || !parsed.data.domain.includes('.')) {
      droppedCount++;
      continue;
    }

    if (seen.has(parsed.data.domain)) {
      continue;
    }
    seen.add(parsed.data.domain);
    items.push(parsed.data);
  }

  return { items, droppedCount };
}
