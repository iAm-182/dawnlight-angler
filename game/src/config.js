// Dawnlight Angler — every table the game runs on: fish species, fishing spots, rods, bait,
// the day clock and the fight tuning. One clear job: data the other modules read, never draw.

export const VIEW = { width: 1280, height: 720 };
export const WATERLINE = 452; // y of the surface in view pixels
export const DOCK_X = 238; // where the angler stands
export const DAY_SECONDS = 170; // one fishing day, dawn to dusk
export const GOAL_COINS = 4000; // lifetime earnings that earn the Harbor Master title

// Phases of the day: name, start fraction, bite-rate multiplier, sky key for the renderer.
export const PHASES = [
  { name: 'Dawn', from: 0.0, bite: 1.35, sky: 'dawn' },
  { name: 'Morning', from: 0.22, bite: 1.0, sky: 'day' },
  { name: 'Midday', from: 0.45, bite: 0.7, sky: 'day' },
  { name: 'Afternoon', from: 0.65, bite: 1.05, sky: 'day' },
  { name: 'Dusk', from: 0.85, bite: 1.45, sky: 'dusk' },
];

export const WEATHERS = [
  { name: 'Clear', bite: 1.0, rain: 0, wind: 0.2 },
  { name: 'Breeze', bite: 1.12, rain: 0, wind: 0.8 },
  { name: 'Light rain', bite: 1.3, rain: 0.55, wind: 0.4 },
  { name: 'Downpour', bite: 1.45, rain: 1.0, wind: 1.0 },
];

// Species: rarity weight in the pick, weight range in kg, coins per kg, preferred depth band
// (0 shallow, 1 mid, 2 deep), favourite phase index, fight strength, body colours and shape.
// shape: body (length/height), tail (fork size), fin (dorsal height), pattern (none, stripe,
// spots, band, glow).
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', rarity: 30, kg: [0.05, 0.3], price: 14, depth: 0, phase: 1, fight: 0.25, body: 2.6, tail: 0.5, fin: 0.25, pattern: 'stripe', colors: ['#bfe3ea', '#7fb6c9', '#e8f7fa'] },
  { id: 'sunperch', name: 'Sunperch', rarity: 24, kg: [0.2, 0.9], price: 22, depth: 0, phase: 2, fight: 0.4, body: 1.9, tail: 0.6, fin: 0.55, pattern: 'band', colors: ['#f2b04e', '#d97e2b', '#ffe3a8'] },
  { id: 'tetra', name: 'Pearl Tetra', rarity: 16, kg: [0.1, 0.5], price: 34, depth: 1, phase: 0, fight: 0.35, body: 2.2, tail: 0.55, fin: 0.3, pattern: 'spots', colors: ['#e9d8f2', '#a98fd0', '#ffffff'] },
  { id: 'mudwhisker', name: 'Mudwhisker', rarity: 14, kg: [0.6, 2.4], price: 30, depth: 2, phase: 4, fight: 0.55, body: 2.4, tail: 0.5, fin: 0.2, pattern: 'none', colors: ['#8a7a5c', '#5d4f38', '#c9b98f'] },
  { id: 'pike', name: 'Marsh Pike', rarity: 10, kg: [0.8, 3.2], price: 44, depth: 1, phase: 3, fight: 0.75, body: 3.1, tail: 0.6, fin: 0.35, pattern: 'spots', colors: ['#6f9e57', '#40663a', '#cfe8a8'] },
  { id: 'stonejaw', name: 'Stonejaw', rarity: 8, kg: [1.2, 4.5], price: 52, depth: 2, phase: 2, fight: 0.85, body: 1.7, tail: 0.55, fin: 0.5, pattern: 'band', colors: ['#7d8a99', '#4c5a68', '#c7d3de'] },
  { id: 'eel', name: 'Ribbon Eel', rarity: 6, kg: [0.4, 1.6], price: 68, depth: 2, phase: 4, fight: 0.7, body: 4.2, tail: 0.35, fin: 0.15, pattern: 'stripe', colors: ['#5ec8b4', '#2b7f74', '#d2fff2'] },
  { id: 'moonfin', name: 'Moonfin', rarity: 4, kg: [0.5, 1.8], price: 96, depth: 1, phase: 0, fight: 0.65, body: 2.0, tail: 0.9, fin: 0.7, pattern: 'glow', colors: ['#aebfff', '#5f74d6', '#eef1ff'] },
  { id: 'koi', name: 'Ember Koi', rarity: 2.2, kg: [1.0, 3.6], price: 150, depth: 1, phase: 4, fight: 0.9, body: 2.3, tail: 0.8, fin: 0.4, pattern: 'spots', colors: ['#ff8a4d', '#d63c2a', '#ffd9a0'] },
  { id: 'bramble', name: 'Golden Bramblefish', rarity: 0.8, kg: [2.0, 6.0], price: 260, depth: 2, phase: 0, fight: 1.15, body: 2.1, tail: 0.85, fin: 0.65, pattern: 'glow', colors: ['#ffd94d', '#c98f12', '#fff3b0'] },
];

// Spots: unlock price, which species live there (multiplier per species id), scenery key.
export const SPOTS = [
  { id: 'pier', name: 'Misty Pier', price: 0, scenery: 'pier', note: 'Calm shallows. Perch and minnows all day.', pool: { minnow: 1.4, sunperch: 1.4, tetra: 0.8, mudwhisker: 0.6, pike: 0.5, stonejaw: 0.3, eel: 0.2, moonfin: 0.3, koi: 0.4, bramble: 0.1 } },
  { id: 'marsh', name: 'Reed Marsh', price: 220, scenery: 'marsh', note: 'Reeds and still pools. Pike hunt at dusk.', pool: { minnow: 0.8, sunperch: 1.0, tetra: 1.2, mudwhisker: 1.2, pike: 1.6, stonejaw: 0.6, eel: 1.0, moonfin: 0.8, koi: 1.2, bramble: 0.4 } },
  { id: 'ledge', name: 'Deep Ledge', price: 650, scenery: 'ledge', note: 'A rocky drop-off. Heavy fish, hard fights.', pool: { minnow: 0.4, sunperch: 0.5, tetra: 0.7, mudwhisker: 1.3, pike: 0.9, stonejaw: 1.7, eel: 1.3, moonfin: 1.2, koi: 0.8, bramble: 1.2 } },
];

// Rods: cast reach in pixels past the dock, tension control (wider green zone), reel speed.
export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, reach: 560, control: 1.0, reel: 1.0, note: 'A bent branch and hope.' },
  { id: 'cane', name: 'Cane Rod', price: 140, reach: 700, control: 1.18, reel: 1.12, note: 'Longer casts, steadier line.' },
  { id: 'carbon', name: 'Carbon Rod', price: 420, reach: 840, control: 1.38, reel: 1.28, note: 'Feather light, forgiving tip.' },
  { id: 'master', name: 'Harbor Master Rod', price: 1100, reach: 980, control: 1.6, reel: 1.45, note: 'Built for the bramblefish.' },
];

// Bait: bite-rate multiplier, rarity pull (multiplies rare species), price per pack of 10 casts.
export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0, pack: 999, bite: 1.0, rare: 1.0, note: 'Free. The minnows love it.' },
  { id: 'worm', name: 'Garden Worm', price: 30, pack: 10, bite: 1.25, rare: 1.15, note: 'A classic. Everything bites.' },
  { id: 'grub', name: 'Glow Grub', price: 80, pack: 10, bite: 1.4, rare: 1.5, note: 'Shines at dawn and dusk.' },
  { id: 'lure', name: 'Brass Lure', price: 200, pack: 10, bite: 1.55, rare: 2.1, note: 'Predators cannot resist.' },
];

export const CREEL_UPGRADES = [
  { name: 'Woven Creel', price: 0, slots: 6 },
  { name: 'Deep Creel', price: 180, slots: 10 },
  { name: 'Harbor Chest', price: 500, slots: 16 },
];

// Fight tuning: tension 0..100, the green band keeps the fish tiring; surges telegraph first.
export const FIGHT = {
  greenLow: 38,
  greenHigh: 74,
  reelGain: 46, // tension per second while reeling
  slackLoss: 34, // tension per second while not reeling
  surgeGain: 30,
  breakAt: 100,
  breakGrace: 0.55, // seconds at max tension before the line snaps
  escapeGrace: 2.2, // seconds of near-zero tension before the fish shakes free
  staminaDrain: 7.5, // per second in the green band, scaled by fish strength
  staminaRegen: 2.4, // per second outside the band
  lineGain: 0.11, // line recovered per second in the band
  lineLoss: 0.055, // line given back per second while the fish runs
};
