export type BottleShape =
  | 'apothecary'
  | 'cylinder'
  | 'amber-shoulder'
  | 'ceramic-vase'
  | 'obsidian-prism'
  | 'fluted-decanter';

export type PumpStyle = 'gel' | 'mist' | 'silk' | 'gold-mist';

export interface BottleSpec {
  id: string;
  edition: string;
  name: string;
  subtitle: string;
  notes: string;
  description: string;
  cost: number;
  multiplier: number;
  shape: BottleShape;
  pumpStyle: PumpStyle;
  swatchGradient: string;
  accentColor: string;
  // PBR materials
  glassColor: string;
  glassOpacity: number;
  glassRoughness: number;
  glassMetalness: number;
  glassTransmission: number;
  glassIor: number;
  glassThickness: number;
  attenuationColor: string;
  attenuationDistance: number;
  isOpaqueCeramic?: boolean;
  isFluted?: boolean;
  radialSegments?: number;
  // Liquid
  liquidColor: string;
  liquidOpacity: number;
  liquidEmissive?: string;
  liquidEmissiveIntensity?: number;
  // Particles inside liquid
  inclusionType: 'bubbles' | 'botanical' | 'pearl' | 'stardust' | 'goldleaf';
  inclusionColor: string;
  inclusionCount: number;
  // Pump hardware
  collarColor: string;
  collarMetalness: number;
  collarRoughness: number;
  headColor: string;
  headMetalness: number;
  headRoughness: number;
  ringAccentColor: string;
  // Label
  labelBg: string;
  labelInk: string;
  labelMuted: string;
  labelBorder: string;
  // Spray droplets
  dropletColor: string;
  dropletEmissive: string;
  // Chime base frequency offset (pentatonic)
  chimeScale: number;
}

export interface MoodSpec {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  isDark: boolean;
  themeColor: string;
  previewGradient: string;
  // Sky dome gradient
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  // Plinth stone
  plinthTop: string;
  plinthSide: string;
  plinthRoughness: number;
  // Lighting
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  // Backdrop & accent
  archColor: string;
  causticColor: string;
  causticOpacity: number;
  dustColor: string;
  dustOpacity: number;
  vaseColor: string;
  leafColor: string;
}

export const BOTTLES: BottleSpec[] = [
  {
    id: 'pure-apothecary',
    edition: '01',
    name: 'Pure Apothecary',
    subtitle: 'Crystal Borosilicate',
    notes: 'Neroli · Clean Linen · Soft Cedar',
    description: 'Hand-blown clear glass with brushed silver hardware and crisp micro-bubble gel.',
    cost: 0,
    multiplier: 1.0,
    shape: 'apothecary',
    pumpStyle: 'gel',
    swatchGradient: 'linear-gradient(145deg, #f4f7f8 0%, #dce4e6 55%, #b9c7cb 100%)',
    accentColor: '#7c9399',
    glassColor: '#eaf2f4',
    glassOpacity: 0.24,
    glassRoughness: 0.04,
    glassMetalness: 0.08,
    glassTransmission: 0.88,
    glassIor: 1.52,
    glassThickness: 0.24,
    attenuationColor: '#c7dce0',
    attenuationDistance: 3.0,
    liquidColor: '#bdd6dd',
    liquidOpacity: 0.56,
    inclusionType: 'bubbles',
    inclusionColor: '#ffffff',
    inclusionCount: 54,
    collarColor: '#c4cbcf',
    collarMetalness: 0.92,
    collarRoughness: 0.22,
    headColor: '#edf0f1',
    headMetalness: 0.12,
    headRoughness: 0.28,
    ringAccentColor: '#bfc6ca',
    labelBg: '#f6f2ea',
    labelInk: '#252624',
    labelMuted: '#72726a',
    labelBorder: '#d6cfc2',
    dropletColor: '#e9f4f7',
    dropletEmissive: '#ffffff',
    chimeScale: 1.0,
  },
  {
    id: 'sage-mist',
    edition: '02',
    name: 'Sage Mist',
    subtitle: 'Frosted Sea Glass',
    notes: 'Eucalyptus · White Tea · Bergamot',
    description: 'Velvety satin-etched celadon glass finished with a muted champagne collar.',
    cost: 120,
    multiplier: 1.25,
    shape: 'cylinder',
    pumpStyle: 'mist',
    swatchGradient: 'linear-gradient(145deg, #dfeae3 0%, #a9c1b4 55%, #7f9c8e 100%)',
    accentColor: '#6b8c7c',
    glassColor: '#d7e4dc',
    glassOpacity: 0.55,
    glassRoughness: 0.34,
    glassMetalness: 0.02,
    glassTransmission: 0.72,
    glassIor: 1.46,
    glassThickness: 0.28,
    attenuationColor: '#9eb8aa',
    attenuationDistance: 2.2,
    liquidColor: '#b9d1c3',
    liquidOpacity: 0.62,
    inclusionType: 'bubbles',
    inclusionColor: '#f2f9f4',
    inclusionCount: 52,
    collarColor: '#cfc3ae',
    collarMetalness: 0.82,
    collarRoughness: 0.28,
    headColor: '#e9e5dc',
    headMetalness: 0.15,
    headRoughness: 0.32,
    ringAccentColor: '#b7a98f',
    labelBg: '#eef2ed',
    labelInk: '#213028',
    labelMuted: '#5f7468',
    labelBorder: '#c2d0c6',
    dropletColor: '#d7ebe0',
    dropletEmissive: '#c8ead7',
    chimeScale: 1.06,
  },
  {
    id: 'amber-botanical',
    edition: '03',
    name: 'Amber Botanical',
    subtitle: 'UV Apothecary Amber',
    notes: 'Hinoki · Mandarin Peel · Vetiver',
    description: 'Warm cognac glass inspired by classic dispensaries, holding suspended botanical flecks.',
    cost: 320,
    multiplier: 1.6,
    shape: 'amber-shoulder',
    pumpStyle: 'gel',
    swatchGradient: 'linear-gradient(145deg, #d79a5a 0%, #9b5a24 55%, #5f3110 100%)',
    accentColor: '#a4632c',
    glassColor: '#a65e24',
    glassOpacity: 0.62,
    glassRoughness: 0.09,
    glassMetalness: 0.05,
    glassTransmission: 0.78,
    glassIor: 1.52,
    glassThickness: 0.3,
    attenuationColor: '#7a3b10',
    attenuationDistance: 1.6,
    liquidColor: '#cf8b45',
    liquidOpacity: 0.72,
    liquidEmissive: '#5e2e08',
    liquidEmissiveIntensity: 0.14,
    inclusionType: 'botanical',
    inclusionColor: '#f3d49b',
    inclusionCount: 48,
    collarColor: '#3a3029',
    collarMetalness: 0.65,
    collarRoughness: 0.34,
    headColor: '#29231f',
    headMetalness: 0.35,
    headRoughness: 0.36,
    ringAccentColor: '#9e7a52',
    labelBg: '#f3eadb',
    labelInk: '#2c231b',
    labelMuted: '#786654',
    labelBorder: '#cbbba3',
    dropletColor: '#e8bd84',
    dropletEmissive: '#d69951',
    chimeScale: 0.94,
  },
  {
    id: 'kyo-ceramic',
    edition: '04',
    name: 'Kyō Ceramic',
    subtitle: 'Hand-Thrown Stoneware',
    notes: 'Yuzu Blossom · Rice Steam · Sandalwood',
    description: 'Sculptural matte porcelain vessel with a satin walnut-bronze collar and silky mist.',
    cost: 650,
    multiplier: 2.1,
    shape: 'ceramic-vase',
    pumpStyle: 'silk',
    swatchGradient: 'linear-gradient(145deg, #f7f3ec 0%, #dfd6c7 55%, #b8a995 100%)',
    accentColor: '#9c866d',
    glassColor: '#eee8de',
    glassOpacity: 1.0,
    glassRoughness: 0.42,
    glassMetalness: 0.04,
    glassTransmission: 0.0,
    glassIor: 1.48,
    glassThickness: 0.2,
    attenuationColor: '#e3d9c8',
    attenuationDistance: 4.0,
    isOpaqueCeramic: true,
    liquidColor: '#f5efe5',
    liquidOpacity: 0.85,
    inclusionType: 'pearl',
    inclusionColor: '#fff9ef',
    inclusionCount: 30,
    collarColor: '#b99c7b',
    collarMetalness: 0.78,
    collarRoughness: 0.26,
    headColor: '#e5dcd0',
    headMetalness: 0.08,
    headRoughness: 0.42,
    ringAccentColor: '#9e8160',
    labelBg: '#e8e1d5',
    labelInk: '#2e2923',
    labelMuted: '#776e62',
    labelBorder: '#c6bcab',
    dropletColor: '#f8f2e9',
    dropletEmissive: '#f7efe0',
    chimeScale: 1.12,
  },
  {
    id: 'obsidian-noir',
    edition: '05',
    name: 'Obsidian Noir',
    subtitle: 'Smoked Architectural Glass',
    notes: 'Black Fig · Incense · Smoked Iris',
    description: 'Chiseled dark smoked crystal with anodized gunmetal pump and silver-violet shimmer.',
    cost: 1150,
    multiplier: 2.8,
    shape: 'obsidian-prism',
    pumpStyle: 'mist',
    radialSegments: 12,
    swatchGradient: 'linear-gradient(145deg, #4b4f59 0%, #24262c 55%, #111216 100%)',
    accentColor: '#7b8098',
    glassColor: '#2e323c',
    glassOpacity: 0.78,
    glassRoughness: 0.1,
    glassMetalness: 0.16,
    glassTransmission: 0.56,
    glassIor: 1.56,
    glassThickness: 0.32,
    attenuationColor: '#191b22',
    attenuationDistance: 1.4,
    liquidColor: '#4c5068',
    liquidOpacity: 0.78,
    liquidEmissive: '#2c2f48',
    liquidEmissiveIntensity: 0.22,
    inclusionType: 'stardust',
    inclusionColor: '#d9dcf7',
    inclusionCount: 70,
    collarColor: '#26282e',
    collarMetalness: 0.92,
    collarRoughness: 0.22,
    headColor: '#1f2126',
    headMetalness: 0.85,
    headRoughness: 0.28,
    ringAccentColor: '#9095aa',
    labelBg: '#1b1d22',
    labelInk: '#eceae4',
    labelMuted: '#9899a4',
    labelBorder: '#474a57',
    dropletColor: '#c9cfe8',
    dropletEmissive: '#9aa4d4',
    chimeScale: 0.84,
  },
  {
    id: 'lumiere-24k',
    edition: '06',
    name: 'Lumière 24K',
    subtitle: 'Fluted Crystal & Gold',
    notes: 'Saffron · White Oud · Sunlit Amber',
    description: 'Our crown edition: vertically fluted museum crystal, brushed 24K gold pump, and drifting gold-leaf flecks.',
    cost: 2000,
    multiplier: 4.0,
    shape: 'fluted-decanter',
    pumpStyle: 'gold-mist',
    isFluted: true,
    swatchGradient: 'linear-gradient(145deg, #f8e5b2 0%, #d4af5e 52%, #9a742c 100%)',
    accentColor: '#c89e47',
    glassColor: '#fff9eb',
    glassOpacity: 0.42,
    glassRoughness: 0.05,
    glassMetalness: 0.06,
    glassTransmission: 0.9,
    glassIor: 1.58,
    glassThickness: 0.34,
    attenuationColor: '#f0ddb2',
    attenuationDistance: 2.8,
    liquidColor: '#f2d99b',
    liquidOpacity: 0.62,
    liquidEmissive: '#b58a2e',
    liquidEmissiveIntensity: 0.16,
    inclusionType: 'goldleaf',
    inclusionColor: '#ffd978',
    inclusionCount: 78,
    collarColor: '#d9b561',
    collarMetalness: 0.98,
    collarRoughness: 0.16,
    headColor: '#e2bf6a',
    headMetalness: 0.95,
    headRoughness: 0.18,
    ringAccentColor: '#fff0be',
    labelBg: '#f9f3e6',
    labelInk: '#3d2e14',
    labelMuted: '#8d7446',
    labelBorder: '#d6b76d',
    dropletColor: '#fae09e',
    dropletEmissive: '#f0c45e',
    chimeScale: 1.25,
  },
];

export const MOODS: MoodSpec[] = [
  {
    id: 'morning-spa',
    name: 'Morning Spa',
    subtitle: 'Sunlit Travertine',
    cost: 0,
    isDark: false,
    themeColor: '#eae4da',
    previewGradient: 'linear-gradient(155deg, #f5f1ea 0%, #e4dcd0 55%, #cfc5b5 100%)',
    skyTop: '#dfe5e2',
    skyMid: '#efeae1',
    skyBottom: '#dcd4c6',
    fogColor: '#ebe5db',
    fogDensity: 0.048,
    plinthTop: '#e8e0d3',
    plinthSide: '#d7cec0',
    plinthRoughness: 0.72,
    keyColor: '#fff5e4',
    keyIntensity: 2.6,
    keyPos: [4.5, 6.2, 4.8],
    fillColor: '#d6e5ea',
    fillIntensity: 0.9,
    rimColor: '#fff9ed',
    rimIntensity: 1.35,
    hemiSky: '#f7f4ee',
    hemiGround: '#cabfa9',
    hemiIntensity: 1.15,
    exposure: 1.06,
    archColor: '#e3dbd0',
    causticColor: '#fffaf0',
    causticOpacity: 0.28,
    dustColor: '#fffaf0',
    dustOpacity: 0.55,
    vaseColor: '#d9d1c5',
    leafColor: '#7e917d',
  },
  {
    id: 'kyoto-dusk',
    name: 'Kyoto Dusk',
    subtitle: 'Golden Hour Alcove',
    cost: 0,
    isDark: false,
    themeColor: '#e2cfc1',
    previewGradient: 'linear-gradient(155deg, #f0d7c5 0%, #d8b39a 55%, #b68970 100%)',
    skyTop: '#d9c0b5',
    skyMid: '#eccfbe',
    skyBottom: '#cfa992',
    fogColor: '#e4c9b8',
    fogDensity: 0.052,
    plinthTop: '#dfc6b4',
    plinthSide: '#c9ac97',
    plinthRoughness: 0.76,
    keyColor: '#ffd2a3',
    keyIntensity: 2.9,
    keyPos: [-4.8, 4.6, 4.2],
    fillColor: '#e2cfe2',
    fillIntensity: 0.75,
    rimColor: '#ffe3c4',
    rimIntensity: 1.5,
    hemiSky: '#f4ded0',
    hemiGround: '#a8836c',
    hemiIntensity: 0.98,
    exposure: 1.02,
    archColor: '#d9beab',
    causticColor: '#ffe4be',
    causticOpacity: 0.34,
    dustColor: '#ffe9cb',
    dustOpacity: 0.62,
    vaseColor: '#c9b09c',
    leafColor: '#777961',
  },
  {
    id: 'mist-garden',
    name: 'Mist Garden',
    subtitle: 'Overcast Celadon',
    cost: 200,
    isDark: false,
    themeColor: '#d3deda',
    previewGradient: 'linear-gradient(155deg, #e1ece8 0%, #bccfc9 55%, #90a8a0 100%)',
    skyTop: '#c2d3cf',
    skyMid: '#dbe5e1',
    skyBottom: '#bac9c3',
    fogColor: '#d4dfdc',
    fogDensity: 0.06,
    plinthTop: '#ced8d4',
    plinthSide: '#b4c2bd',
    plinthRoughness: 0.68,
    keyColor: '#f2faf7',
    keyIntensity: 2.25,
    keyPos: [3.2, 7.0, 4.0],
    fillColor: '#b7d4d0',
    fillIntensity: 1.05,
    rimColor: '#edf7f4',
    rimIntensity: 1.4,
    hemiSky: '#e8f1ee',
    hemiGround: '#8fa19b',
    hemiIntensity: 1.22,
    exposure: 1.04,
    archColor: '#c8d4d0',
    causticColor: '#eefaf6',
    causticOpacity: 0.25,
    dustColor: '#edf8f5',
    dustOpacity: 0.58,
    vaseColor: '#aebdb8',
    leafColor: '#5c7c6c',
  },
  {
    id: 'obsidian-lounge',
    name: 'Obsidian Lounge',
    subtitle: 'Candlelit Gallery',
    cost: 450,
    isDark: true,
    themeColor: '#16171a',
    previewGradient: 'linear-gradient(155deg, #323136 0%, #1d1c20 55%, #0e0e11 100%)',
    skyTop: '#131418',
    skyMid: '#201e22',
    skyBottom: '#100f12',
    fogColor: '#17161a',
    fogDensity: 0.065,
    plinthTop: '#242327',
    plinthSide: '#171619',
    plinthRoughness: 0.42,
    keyColor: '#ffe0b5',
    keyIntensity: 3.1,
    keyPos: [3.8, 5.4, 3.8],
    fillColor: '#6d7fa3',
    fillIntensity: 0.58,
    rimColor: '#f6d29c',
    rimIntensity: 1.9,
    hemiSky: '#42424d',
    hemiGround: '#1a1714',
    hemiIntensity: 0.55,
    exposure: 1.08,
    archColor: '#1d1c21',
    causticColor: '#ffd48b',
    causticOpacity: 0.34,
    dustColor: '#ffe6bc',
    dustOpacity: 0.48,
    vaseColor: '#2c2b30',
    leafColor: '#536154',
  },
];

export type TrackId = 'warm-sanctuary' | 'tibetan-stillness' | 'midnight-piano';

export interface MusicTrackSpec {
  id: TrackId;
  index: string;
  name: string;
  subtitle: string;
  moodTag: string;
  src: string;
  credit: string;
  defaultMix: AudioMix;
}

export const MUSIC_TRACKS: MusicTrackSpec[] = [
  {
    id: 'warm-sanctuary',
    index: '01',
    name: 'Floating Cities',
    subtitle: 'Dreamy atmospheric synth pads · 3:04 loop',
    moodTag: 'Ambient Spa',
    src: '/audio/warm-sanctuary.mp3',
    credit: 'Kevin MacLeod',
    defaultMix: { pad: 0.68, rain: 0.22, chimes: 0.0, foley: 0.65 },
  },
  {
    id: 'tibetan-stillness',
    index: '02',
    name: 'Clean Soul',
    subtitle: 'Warm mellow electric piano & soft bass · 5:07 loop',
    moodTag: 'Warm Lounge',
    src: '/audio/clean-soul.mp3',
    credit: 'Kevin MacLeod',
    defaultMix: { pad: 0.66, rain: 0.14, chimes: 0.0, foley: 0.62 },
  },
  {
    id: 'midnight-piano',
    index: '03',
    name: 'Meditation Impromptu',
    subtitle: 'Flowing serene solo piano for deep calm · 3:33 loop',
    moodTag: 'Solo Piano',
    src: '/audio/midnight-piano.mp3',
    credit: 'Kevin MacLeod',
    defaultMix: { pad: 0.72, rain: 0.28, chimes: 0.0, foley: 0.65 },
  },
];

export type EnvironmentId =
  | 'minimal'
  | 'zen-sanctuary'
  | 'candlelit-spa'
  | 'lotus-conservatory';

export interface EnvironmentSpec {
  id: EnvironmentId;
  tier: string;
  name: string;
  subtitle: string;
  description: string;
  cost: number;
  multiplier: number;
  previewGradient: string;
}

export const ENVIRONMENTS: EnvironmentSpec[] = [
  {
    id: 'minimal',
    tier: 'I',
    name: 'Minimal Plinth',
    subtitle: 'Stone & Sage Vase',
    description: 'Clean architectural plinth framed by a single porcelain bud vase.',
    cost: 0,
    multiplier: 1.0,
    previewGradient: 'linear-gradient(145deg, #efeae2 0%, #dcd4c7 100%)',
  },
  {
    id: 'zen-sanctuary',
    tier: 'II',
    name: 'Zen Sanctuary',
    subtitle: 'River Stones & Incense',
    description: 'Adds balanced river cairn stones and a smoking ceramic incense dish.',
    cost: 180,
    multiplier: 1.25,
    previewGradient: 'linear-gradient(145deg, #dbe2db 0%, #b3bfb4 100%)',
  },
  {
    id: 'candlelit-spa',
    tier: 'III',
    name: 'Candlelit Spa',
    subtitle: 'Warm Beeswax Glow',
    description: 'Adds flickering beeswax pillar candles casting golden glass reflections.',
    cost: 420,
    multiplier: 1.55,
    previewGradient: 'linear-gradient(145deg, #f3dec0 0%, #d4a66a 100%)',
  },
  {
    id: 'lotus-conservatory',
    tier: 'IV',
    name: 'Lotus Conservatory',
    subtitle: 'Reflecting Pool & Blossoms',
    description: 'Surrounds your plinth with a glowing water basin, floating lotuses & fireflies.',
    cost: 850,
    multiplier: 2.0,
    previewGradient: 'linear-gradient(145deg, #d7e5e5 0%, #a5c4c7 55%, #f0cfd6 100%)',
  },
];

export const YOUTUBE_UPGRADE_COST = 300;

export interface CuratedYouTubeItem {
  id: string;
  label: string;
  subtitle: string;
  url: string;
}

export const CURATED_YOUTUBE: CuratedYouTubeItem[] = [
  {
    id: 'lofi-girl',
    label: 'Lofi Beats Radio',
    subtitle: '24/7 mellow study & unwind stream',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: 'soothing-piano',
    label: 'Soft Spa Piano',
    subtitle: 'Beautiful Piano Music Vol. 1',
    url: 'https://www.youtube.com/watch?v=lCOF9LN_Zxs',
  },
  {
    id: 'night-rain',
    label: 'Gentle Night Rain',
    subtitle: '3 hours of calming rain ambience',
    url: 'https://www.youtube.com/watch?v=q76bMs-NwRk',
  },
];

export const AUDIO_PRESETS = [
  {
    id: 'sanctuary',
    label: 'Sanctuary',
    mix: { pad: 0.65, rain: 0.32, chimes: 0.48, foley: 0.72 },
  },
  {
    id: 'rainy-spa',
    label: 'Rainy Spa',
    mix: { pad: 0.38, rain: 0.78, chimes: 0.28, foley: 0.72 },
  },
  {
    id: 'zen-bowl',
    label: 'Zen Bowl',
    mix: { pad: 0.45, rain: 0.1, chimes: 0.82, foley: 0.72 },
  },
  {
    id: 'deep-stillness',
    label: 'Stillness',
    mix: { pad: 0.82, rain: 0.18, chimes: 0.2, foley: 0.5 },
  },
] as const;

export interface AudioMix {
  pad: number;
  rain: number;
  chimes: number;
  foley: number;
}
