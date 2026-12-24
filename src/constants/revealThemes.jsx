/**
 * Theme colors, reveal styles, and helpers for reveal customization
 */

export const THEME_COLORS = {
  classic: {
    boy: ['#93c5fd', '#60a5fa', '#3b82f6', '#2563eb'],
    girl: ['#f9a8d4', '#f472b6', '#ec4899', '#db2777'],
    mixed: ['#60a5fa', '#f472b6', '#a78bfa', '#3b82f6', '#ec4899'],
    bgBoy: 'from-blue-900 via-blue-800 to-cyan-900',
    bgGirl: 'from-pink-900 via-pink-800 to-rose-900',
    bgMixed: 'from-blue-900 via-purple-800 to-pink-900',
    openingBgBoy: 'from-blue-500 via-blue-600 to-blue-900',
    openingBgGirl: 'from-pink-400 via-pink-600 to-pink-900',
    openingBgMixed: 'from-blue-500 via-purple-600 to-pink-700',
    glowBoy: 'bg-blue-400/30',
    glowGirl: 'bg-pink-400/30',
    glowMixed: 'bg-purple-400/30',
    canvasBoy: ['#1e3a8a', '#1d4ed8', '#0e7490'],
    canvasGirl: ['#831843', '#be185d', '#9f1239'],
    canvasMixed: ['#1e3a8a', '#6d28d9', '#9d174d'],
    label: 'Classic',
  },
  purple: {
    boy: ['#c4b5fd', '#a78bfa', '#8b5cf6', '#7c3aed'],
    girl: ['#e9d5ff', '#d8b4fe', '#c084fc', '#a855f7'],
    mixed: ['#a78bfa', '#e879f9', '#818cf8', '#c084fc'],
    bgBoy: 'from-violet-900 via-purple-800 to-indigo-900',
    bgGirl: 'from-fuchsia-900 via-purple-800 to-pink-900',
    bgMixed: 'from-indigo-900 via-purple-800 to-fuchsia-900',
    openingBgBoy: 'from-violet-500 via-purple-600 to-indigo-900',
    openingBgGirl: 'from-fuchsia-400 via-purple-600 to-pink-900',
    openingBgMixed: 'from-violet-500 via-purple-600 to-fuchsia-800',
    glowBoy: 'bg-violet-400/30',
    glowGirl: 'bg-fuchsia-400/30',
    glowMixed: 'bg-purple-400/30',
    canvasBoy: ['#312e81', '#6d28d9', '#4c1d95'],
    canvasGirl: ['#701a75', '#a21caf', '#86198f'],
    canvasMixed: ['#312e81', '#7e22ce', '#86198f'],
    label: 'Purple',
  },
  gold: {
    boy: ['#fde68a', '#fcd34d', '#fbbf24', '#f59e0b'],
    girl: ['#fecaca', '#fca5a5', '#f87171', '#ef4444'],
    mixed: ['#fcd34d', '#fda4af', '#fbbf24', '#f472b6'],
    bgBoy: 'from-amber-900 via-yellow-800 to-orange-900',
    bgGirl: 'from-rose-900 via-red-800 to-orange-900',
    bgMixed: 'from-amber-900 via-rose-800 to-orange-900',
    openingBgBoy: 'from-amber-500 via-yellow-600 to-orange-900',
    openingBgGirl: 'from-rose-400 via-red-600 to-orange-900',
    openingBgMixed: 'from-amber-500 via-rose-500 to-orange-800',
    glowBoy: 'bg-amber-400/30',
    glowGirl: 'bg-rose-400/30',
    glowMixed: 'bg-amber-300/30',
    canvasBoy: ['#78350f', '#b45309', '#9a3412'],
    canvasGirl: ['#881337', '#be123c', '#9a3412'],
    canvasMixed: ['#78350f', '#be123c', '#b45309'],
    label: 'Gold',
  },
  rainbow: {
    boy: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'],
    girl: ['#ec4899', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'],
    mixed: ['#ec4899', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'],
    bgBoy: 'from-indigo-900 via-purple-800 to-pink-900',
    bgGirl: 'from-pink-900 via-purple-800 to-indigo-900',
    bgMixed: 'from-blue-900 via-purple-800 to-pink-900',
    openingBgBoy: 'from-indigo-500 via-purple-600 to-pink-800',
    openingBgGirl: 'from-pink-500 via-purple-600 to-indigo-800',
    openingBgMixed: 'from-blue-500 via-purple-600 to-pink-700',
    glowBoy: 'bg-indigo-400/30',
    glowGirl: 'bg-pink-400/30',
    glowMixed: 'bg-purple-400/30',
    canvasBoy: ['#312e81', '#6b21a8', '#831843'],
    canvasGirl: ['#831843', '#6b21a8', '#312e81'],
    canvasMixed: ['#1e3a8a', '#7e22ce', '#9d174d'],
    label: 'Rainbow',
  },
};

export const REVEAL_STYLES = [
  {
    id: 'balloons',
    label: 'Balloons',
    emoji: '🎈',
    description: 'Rising balloons & confetti shower',
  },
  {
    id: 'pop',
    label: 'Balloon Pop',
    emoji: '💥',
    description: 'Giant mystery balloon swells & pops',
  },
  {
    id: 'envelope',
    label: 'Envelope',
    emoji: '✉️',
    description: 'Golden wax-sealed card opens wide',
  },
  {
    id: 'fireworks',
    label: 'Fireworks',
    emoji: '🎆',
    description: 'Midnight fireworks burst across the sky',
  },
];

export const INTENSITY_SETTINGS = {
  low: {
    particleCount: 50,
    balloonCount: 6,
    ambientParticles: 8,
    sideCannonParticles: 3,
    sideCannonInterval: 250,
    sideCannonDuration: 3000,
    confettiTicks: 120,
    decorSparkles: 4,
    decorOrbs: 2,
    label: 'Low',
    description: 'Best for phones',
  },
  medium: {
    particleCount: 150,
    balloonCount: 16,
    ambientParticles: 14,
    sideCannonParticles: 5,
    sideCannonInterval: 150,
    sideCannonDuration: 4000,
    confettiTicks: 180,
    decorSparkles: 8,
    decorOrbs: 3,
    label: 'Medium',
    description: 'Most devices',
  },
  high: {
    particleCount: 300,
    balloonCount: 30,
    ambientParticles: 20,
    sideCannonParticles: 8,
    sideCannonInterval: 90,
    sideCannonDuration: 5000,
    confettiTicks: 220,
    decorSparkles: 12,
    decorOrbs: 4,
    label: 'High',
    description: 'Fast devices',
  },
};

const INTENSITY_STEP_DOWN = { high: 'medium', medium: 'low', low: 'low' };

export const getEffectiveIntensityKey = (key) => {
  const requested = INTENSITY_SETTINGS[key] ? key : 'medium';
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return requested;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const isSmallMobile = window.innerWidth > 0 && window.innerWidth < 768;
  const lowSpec =
    (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory !== undefined && navigator.deviceMemory <= 4);
  return coarsePointer && (lowSpec || isSmallMobile) ? INTENSITY_STEP_DOWN[requested] : requested;
};

export const COUNTDOWN_OPTIONS = [
  { value: 3, label: '3 seconds' },
  { value: 5, label: '5 seconds' },
  { value: 10, label: '10 seconds' },
];

export const BABY_COUNT_OPTIONS = [
  { value: 1, label: '1 Baby', icon: '👶' },
  { value: 2, label: 'Twins', icon: '👶👶' },
  { value: 3, label: 'Triplets', icon: '👶👶👶' },
];

export const SKIN_TONES = [
  { id: 'default', modifier: '', label: 'Default', swatch: '#fbbf24' },
  { id: 'light', modifier: '🏻', label: 'Light', swatch: '#f8d9c0' },
  { id: 'medium-light', modifier: '🏼', label: 'Medium Light', swatch: '#e4b893' },
  { id: 'medium', modifier: '🏽', label: 'Medium', swatch: '#c68d63' },
  { id: 'medium-dark', modifier: '🏾', label: 'Medium Dark', swatch: '#8f5a38' },
  { id: 'dark', modifier: '🏿', label: 'Dark', swatch: '#593724' },
];

export const EMOJI_OPTIONS = {
  boy: [
    { base: '👦', label: 'Boy', supportsSkinTone: true },
    { base: '👶', label: 'Baby', supportsSkinTone: true },
    { base: '🧒', label: 'Child', supportsSkinTone: true },
    { base: '👼', label: 'Angel', supportsSkinTone: true },
    { base: '🤴', label: 'Prince', supportsSkinTone: true },
    { base: '🦁', label: 'Lion', supportsSkinTone: false },
    { base: '🚀', label: 'Rocket', supportsSkinTone: false },
    { base: '⚽', label: 'Soccer', supportsSkinTone: false },
  ],
  girl: [
    { base: '👧', label: 'Girl', supportsSkinTone: true },
    { base: '👶', label: 'Baby', supportsSkinTone: true },
    { base: '🧒', label: 'Child', supportsSkinTone: true },
    { base: '👼', label: 'Angel', supportsSkinTone: true },
    { base: '👸', label: 'Princess', supportsSkinTone: true },
    { base: '🦋', label: 'Butterfly', supportsSkinTone: false },
    { base: '🌸', label: 'Blossom', supportsSkinTone: false },
    { base: '🎀', label: 'Ribbon', supportsSkinTone: false },
  ],
};

export const applySkintone = (baseEmoji, skinToneModifier) => {
  if (!skinToneModifier) return baseEmoji;
  return baseEmoji + skinToneModifier;
};

export const normalizeGenderList = (gender, genders, babyCount = 1) => {
  if (Array.isArray(genders) && genders.length > 0) {
    return genders.map(g => (g === 'girl' ? 'girl' : 'boy'));
  }
  if (gender === 'mixed') {
    return babyCount === 3 ? ['boy', 'girl', 'boy'] : ['boy', 'girl'];
  }
  const single = gender === 'girl' ? 'girl' : 'boy';
  return Array.from({ length: Math.max(1, babyCount) }, () => single);
};

export const summarizeGenderOutcome = (genders) => {
  const list = Array.isArray(genders) && genders.length ? genders : ['boy'];
  const boys = list.filter(g => g === 'boy').length;
  const girls = list.filter(g => g === 'girl').length;

  if (list.length === 1) {
    return {
      outcome: boys === 1 ? 'boy' : 'girl',
      eyebrow: "It's a",
      headline: boys === 1 ? 'BOY!' : 'GIRL!',
      shortLabel: boys === 1 ? 'Boy' : 'Girl',
    };
  }
  if (list.length === 2) {
    if (boys === 2) return { outcome: 'boy', eyebrow: "It's Twin", headline: 'BOYS!', shortLabel: 'Twin Boys' };
    if (girls === 2) return { outcome: 'girl', eyebrow: "It's Twin", headline: 'GIRLS!', shortLabel: 'Twin Girls' };
    return { outcome: 'mixed', eyebrow: "It's Twins!", headline: 'BOY & GIRL!', shortLabel: 'Boy & Girl Twins' };
  }
  if (boys === 3) return { outcome: 'boy', eyebrow: "It's Triplet", headline: 'BOYS!', shortLabel: 'Triplet Boys' };
  if (girls === 3) return { outcome: 'girl', eyebrow: "It's Triplet", headline: 'GIRLS!', shortLabel: 'Triplet Girls' };
  return {
    outcome: 'mixed',
    eyebrow: "It's Triplets!",
    headline: `${boys} ${boys === 1 ? 'BOY' : 'BOYS'} & ${girls} ${girls === 1 ? 'GIRL' : 'GIRLS'}!`,
    shortLabel: `${boys}B & ${girls}G Triplets`,
  };
};

export const DEFAULT_PREFERENCES = {
  theme: 'classic',
  countdownDuration: 5,
  animationIntensity: 'medium',
  soundEnabled: true,
  customMessage: '',
  boyEmoji: '👦',
  girlEmoji: '👧',
  skinTone: '',
  babyCount: 1,
  hideMultiplesBeforeReveal: null,
  syncedReveal: false,
  revealMode: 'individual',
  scheduledAt: null,
  revealStyle: 'balloons',
  eventTitle: '',
  votingEnabled: true,
};
