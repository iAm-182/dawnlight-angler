// Dawnlight Angler — every table the game runs on: fish species with their own body plans,
// fishing spots with their own depth profiles, rods, bait, the day clock and fight tuning.
// One clear job: data the other modules read, never draw.

export const VIEW = { width: 1280, height: 720 };
export const WATERLINE = 452; // y of the surface in view pixels
export const DOCK_X = 238; // where the angler stands
export const DAY_SECONDS = 170; // one fishing day, dawn through nightfall
export const GOAL_COINS = 4000; // lifetime earnings that earn the Harbor Master title

// Phases of the day: name, start fraction, bite-rate multiplier, sky key for the renderer.
// Night falls at the end of every day: the lantern comes on and night fish rise.
export const PHASES = [
  { name: 'Dawn', from: 0.0, bite: 1.35, sky: 'dawn' },
  { name: 'Morning', from: 0.22, bite: 1.0, sky: 'day' },
  { name: 'Midday', from: 0.45, bite: 0.7, sky: 'day' },
  { name: 'Afternoon', from: 0.65, bite: 1.05, sky: 'day' },
  { name: 'Dusk', from: 0.85, bite: 1.45, sky: 'dusk' },
  { name: 'Night', from: 0.93, bite: 1.5, sky: 'night' },
];

// Weather fronts roll across the harbor during the day: each front carries a bite
// multiplier, visible rain and wind, and a forecast line the HUD shows before it lands.
// Species with a `rain` affinity bite far more often while a wet front is overhead.
export const WEATHERS = [
  { name: 'Clear', bite: 1.0, rain: 0, wind: 0.2, front: 'glass-calm water, honest bites' },
  { name: 'Breeze', bite: 1.12, rain: 0, wind: 0.8, front: 'a working breeze ruffles the surface' },
  { name: 'Light rain', bite: 1.3, rain: 0.55, wind: 0.4, front: 'rain rings wake the shallows' },
  { name: 'Downpour', bite: 1.45, rain: 1.0, wind: 1.0, front: 'a downpour — storm fish rise' },
];

// The boss of the Sunken Wreck: a multi-phase fight. Each phase fights with a different
// pattern, so the angler must re-read the tell twice before the fish tires.
export const BOSS = {
  speciesId: 'bellback',
  spotId: 'wreck',
  chance: 0.16, // share of deep night bites at the wreck that are the boss
  phases: [
    { until: 0.66, pattern: 'dive', shout: 'PHASE 1 — IT DIVES' },
    { until: 0.33, pattern: 'surge', shout: 'PHASE 2 — IT SURGES' },
    { until: 0.0, pattern: 'zigzag', shout: 'FINAL PHASE — IT THRASHES' },
  ],
};

// Species: rarity weight in the pick, weight range in kg, coins per kg, preferred depth band
// (0 shallow, 1 mid, 2 deep), favourite phase index, fight strength and fight pattern
// (steady, surge, dive, zigzag — each with its own readable tell), plus a body plan the
// renderer draws: body (length/height), tail (fork size), fin (dorsal height), jaw shape
// (pointed, long, round, eel), whiskers, pattern (stripe, band, spots, blotch, glow, sail)
// and body colours. nightOnly species bite only at night or at the lantern-lit wreck.
export const SPECIES = [
  { id: 'minnow', name: 'Glass Minnow', rarity: 30, kg: [0.05, 0.3], price: 14, depth: 0, phase: 1, fight: 0.25, fightPattern: 'steady', body: 2.6, tail: 0.5, fin: 0.25, jaw: 'pointed', whiskers: false, pattern: 'stripe', colors: ['#bfe3ea', '#7fb6c9', '#e8f7fa'] },
  { id: 'sunperch', name: 'Sunperch', rarity: 24, kg: [0.2, 0.9], price: 22, depth: 0, phase: 2, fight: 0.4, fightPattern: 'steady', body: 1.9, tail: 0.6, fin: 0.55, jaw: 'round', whiskers: false, pattern: 'band', colors: ['#f2b04e', '#d97e2b', '#ffe3a8'] },
  { id: 'tetra', name: 'Pearl Tetra', rarity: 16, kg: [0.1, 0.5], price: 34, depth: 1, phase: 0, fight: 0.35, fightPattern: 'steady', body: 2.2, tail: 0.55, fin: 0.3, jaw: 'pointed', whiskers: false, pattern: 'spots', colors: ['#e9d8f2', '#a98fd0', '#ffffff'] },
  { id: 'sailfin', name: 'Sailfin Darter', rarity: 12, kg: [0.3, 1.1], price: 40, depth: 0, phase: 3, fight: 0.55, fightPattern: 'zigzag', body: 2.1, tail: 0.6, fin: 1.15, jaw: 'pointed', whiskers: false, pattern: 'sail', colors: ['#7fd6c2', '#2f8f7a', '#e2fff5'] },
  { id: 'mudwhisker', name: 'Mudwhisker', rarity: 14, kg: [0.6, 2.4], price: 30, depth: 2, phase: 4, fight: 0.55, fightPattern: 'dive', body: 2.4, tail: 0.5, fin: 0.2, jaw: 'round', whiskers: true, pattern: 'none', colors: ['#8a7a5c', '#5d4f38', '#c9b98f'] },
  { id: 'pike', name: 'Marsh Pike', rarity: 10, kg: [0.8, 3.2], price: 44, depth: 1, phase: 3, fight: 0.75, fightPattern: 'surge', body: 3.1, tail: 0.6, fin: 0.35, jaw: 'long', whiskers: false, pattern: 'spots', colors: ['#6f9e57', '#40663a', '#cfe8a8'] },
  { id: 'stonejaw', name: 'Stonejaw', rarity: 8, kg: [1.2, 4.5], price: 52, depth: 2, phase: 2, fight: 0.85, fightPattern: 'surge', body: 1.7, tail: 0.55, fin: 0.5, jaw: 'round', whiskers: false, pattern: 'band', colors: ['#7d8a99', '#4c5a68', '#c7d3de'] },
  { id: 'eel', name: 'Ribbon Eel', rarity: 6, kg: [0.4, 1.6], price: 68, depth: 2, phase: 4, fight: 0.7, fightPattern: 'dive', body: 4.2, tail: 0.35, fin: 0.15, jaw: 'eel', whiskers: false, pattern: 'stripe', colors: ['#5ec8b4', '#2b7f74', '#d2fff2'] },
  { id: 'moonfin', name: 'Moonfin', rarity: 4, kg: [0.5, 1.8], price: 96, depth: 1, phase: 0, fight: 0.65, fightPattern: 'zigzag', body: 2.0, tail: 0.9, fin: 0.7, jaw: 'pointed', whiskers: false, pattern: 'glow', colors: ['#aebfff', '#5f74d6', '#eef1ff'] },
  { id: 'lantern', name: 'Lantern Goby', rarity: 3.4, kg: [0.4, 1.4], price: 120, depth: 2, phase: 5, fight: 0.6, fightPattern: 'dive', body: 2.3, tail: 0.5, fin: 0.4, jaw: 'round', whiskers: false, pattern: 'lantern', nightOnly: true, colors: ['#ffd9a0', '#8a6a3a', '#fff6da'] },
  { id: 'koi', name: 'Ember Koi', rarity: 2.2, kg: [1.0, 3.6], price: 150, depth: 1, phase: 4, fight: 0.9, fightPattern: 'zigzag', body: 2.3, tail: 0.8, fin: 0.4, jaw: 'round', whiskers: true, pattern: 'blotch', colors: ['#ff8a4d', '#d63c2a', '#fff3e0'] },
  { id: 'bramble', name: 'Golden Bramblefish', rarity: 0.8, kg: [2.0, 6.0], price: 260, depth: 2, phase: 0, fight: 1.15, fightPattern: 'surge', body: 2.1, tail: 0.85, fin: 0.65, jaw: 'round', whiskers: false, pattern: 'glow', colors: ['#ffd94d', '#c98f12', '#fff3b0'] },
  { id: 'copperfin', name: 'Copperfin', rarity: 18, kg: [0.3, 1.3], price: 28, depth: 1, phase: 3, fight: 0.5, fightPattern: 'steady', body: 2.0, tail: 0.7, fin: 0.45, jaw: 'round', whiskers: false, pattern: 'band', colors: ['#d98a4b', '#9c5a2e', '#ffe0bd'] },
  { id: 'stormtrout', name: 'Storm Trout', rarity: 7, kg: [0.7, 2.8], price: 58, depth: 1, phase: 1, fight: 0.8, fightPattern: 'zigzag', rain: 3.2, body: 2.5, tail: 0.65, fin: 0.4, jaw: 'pointed', whiskers: false, pattern: 'spots', colors: ['#8fb7c9', '#4a7086', '#e6f4fa'] },
  { id: 'ghostgill', name: 'Ghostgill', rarity: 2.6, kg: [0.6, 2.2], price: 135, depth: 2, phase: 5, fight: 0.72, fightPattern: 'dive', nightOnly: true, body: 2.2, tail: 0.95, fin: 0.5, jaw: 'round', whiskers: false, pattern: 'glow', colors: ['#d9e6dd', '#7d9b8a', '#f4fff8'] },
  { id: 'bellback', name: 'Old Bellback', rarity: 0.5, kg: [8.0, 14.0], price: 320, depth: 2, phase: 5, fight: 1.35, fightPattern: 'dive', nightOnly: true, boss: true, body: 2.0, tail: 0.75, fin: 0.6, jaw: 'round', whiskers: true, pattern: 'blotch', colors: ['#5a6b4f', '#33402c', '#cfe0b8'] },
];

// Spots: unlock price, which species live there (multiplier per species id), scenery key and
// a depth profile — where along the cast the mid and deep bands begin, so each spot fishes
// differently. The Sunken Wreck is fished by lantern light: night rules apply there all day.
export const SPOTS = [
  { id: 'pier', name: 'Misty Pier', price: 0, scenery: 'pier', depthProfile: { mid: 0.38, deep: 0.72 }, note: 'Calm shallows. Perch and minnows all day.', pool: { minnow: 1.4, sunperch: 1.4, tetra: 0.8, sailfin: 1.0, mudwhisker: 0.6, pike: 0.5, stonejaw: 0.3, eel: 0.2, moonfin: 0.3, lantern: 0.5, koi: 0.4, bramble: 0.1, copperfin: 1.1, stormtrout: 0.5, ghostgill: 0.3, bellback: 0 } },
  { id: 'marsh', name: 'Reed Marsh', price: 220, scenery: 'marsh', depthProfile: { mid: 0.52, deep: 0.86 }, note: 'Reeds and still pools. Pike hunt at dusk.', pool: { minnow: 0.8, sunperch: 1.0, tetra: 1.2, sailfin: 1.3, mudwhisker: 1.2, pike: 1.6, stonejaw: 0.6, eel: 1.0, moonfin: 0.8, lantern: 0.4, koi: 1.2, bramble: 0.4, copperfin: 1.0, stormtrout: 1.3, ghostgill: 0.5, bellback: 0 } },
  { id: 'ledge', name: 'Deep Ledge', price: 650, scenery: 'ledge', depthProfile: { mid: 0.3, deep: 0.55 }, note: 'A rocky drop-off. Heavy fish, hard fights.', pool: { minnow: 0.4, sunperch: 0.5, tetra: 0.7, sailfin: 0.6, mudwhisker: 1.3, pike: 0.9, stonejaw: 1.7, eel: 1.3, moonfin: 1.2, lantern: 0.8, koi: 0.8, bramble: 1.2, copperfin: 0.7, stormtrout: 0.9, ghostgill: 1.0, bellback: 0 } },
  { id: 'wreck', name: 'Sunken Wreck', price: 900, scenery: 'wreck', night: true, depthProfile: { mid: 0.44, deep: 0.74 }, note: 'Lantern light on a drowned hull. Night fish rise.', pool: { minnow: 0.5, sunperch: 0.4, tetra: 0.9, sailfin: 0.5, mudwhisker: 1.4, pike: 0.8, stonejaw: 1.2, eel: 1.6, moonfin: 1.5, lantern: 2.2, koi: 0.7, bramble: 1.0, copperfin: 0.5, stormtrout: 0.6, ghostgill: 1.8, bellback: 1.0 } },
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

// Fight tuning: tension 0..100, the green band keeps the fish tiring; every species pattern
// telegraphs first — surge spikes tension, dive pulls line away, zigzag shakes the needle.
export const FIGHT = {
  greenLow: 38,
  greenHigh: 74,
  reelGain: 46, // tension per second while reeling
  slackLoss: 34, // tension per second while not reeling
  surgeGain: 34, // extra tension per second during a surge
  diveLineLoss: 0.09, // line given back per second while a fish dives
  zigzagSwing: 26, // tension swing per second while a fish zigzags
  breakAt: 100,
  breakGrace: 0.55, // seconds at max tension before the line snaps
  escapeGrace: 2.2, // seconds of near-zero tension before the fish shakes free
  staminaDrain: 7.5, // per second in the green band, scaled by fish strength
  staminaRegen: 2.4, // per second outside the band
  lineGain: 0.11, // line recovered per second in the band
  lineLoss: 0.055, // line given back per second while the fish runs
  streakBonusRate: 0.08, // +8% value per consecutive catch, up to five deep
};

// The readable tell for each fight pattern: what the panel shouts and what the hands do.
export const FIGHT_TELLS = {
  steady: { shout: 'STEADY', advice: 'Hold the green' },
  surge: { shout: 'SURGE!', advice: 'Ease off!' },
  dive: { shout: 'DIVING!', advice: 'Reel steady!' },
  zigzag: { shout: 'ZIGZAG!', advice: 'Short taps!' },
};

// Depth bands the cast can land in, and what lives there — shown on the water while aiming.
export const DEPTH_BANDS = [
  { name: 'Shallows', note: 'small fish, quick bites' },
  { name: 'Mid water', note: 'a mixed bag' },
  { name: 'Deep', note: 'heavy fish, slow bites' },
];
