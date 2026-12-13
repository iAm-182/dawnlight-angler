// Daily quests for Dawnlight Angler: three rotating goals per day, dealt from the seeded
// stream at dawn, tracked against every catch, paid in coins the moment they complete.
// One clear job: quest dealing, progress and rewards — drawing lives in render-panels.js.

import { SPECIES } from './config.js';
import { range } from './random.js';

// Quest kinds the harbor board deals. Each knows how to label itself, how a catch moves it,
// and what it pays. Species quests name a fish the spot can actually produce.
const QUEST_KINDS = [
  {
    kind: 'species',
    deal(rng) {
      const pool = SPECIES.filter((s) => s.rarity >= 3 && s.rarity <= 16);
      const species = pool[Math.floor(rng() * pool.length)];
      const need = rng() < 0.5 ? 2 : 3;
      return { speciesId: species.id, need, reward: need * 55 };
    },
    label(q) {
      const species = SPECIES.find((s) => s.id === q.speciesId);
      return `Catch ${q.need} ${species.name} before nightfall`;
    },
    progress(q, caught) { return caught.species.id === q.speciesId ? 1 : 0; },
  },
  {
    kind: 'count',
    deal(rng) { const need = 4 + Math.floor(rng() * 3); return { need, reward: need * 22 }; },
    label(q) { return `Land ${q.need} fish today`; },
    progress() { return 1; },
  },
  {
    kind: 'weight',
    deal(rng) { const need = Math.round(range(rng, 4, 8)); return { need, reward: need * 18 }; },
    label(q) { return `Haul ${q.need} kg of fish in total`; },
    progress(q, caught) { return caught.kg; },
  },
  {
    kind: 'deep',
    deal(rng) { const need = 2; return { need, reward: 120 }; },
    label(q) { return `Catch ${q.need} fish from deep water`; },
    progress(q, caught) { return caught.band === 2 ? 1 : 0; },
  },
  {
    kind: 'streak',
    deal() { return { need: 3, reward: 110 }; },
    label(q) { return `Land ${q.need} fish in a row without losing one`; },
    progress(q, caught, game) { return game.streak >= q.need ? q.need : 0; },
  },
  {
    kind: 'rare',
    deal() { return { need: 1, reward: 150 }; },
    label() { return 'Catch a rare fish (★★★ or better)'; },
    progress(q, caught) { return caught.species.rarity <= 5 ? 1 : 0; },
  },
];

export function makeDailyQuests(rng) {
  // Three distinct kinds a day, weighted so the board mixes easy and ambitious goals.
  const kinds = [...QUEST_KINDS];
  const quests = [];
  while (quests.length < 3 && kinds.length > 0) {
    const index = Math.floor(rng() * kinds.length);
    const [kind] = kinds.splice(index, 1);
    const dealt = kind.deal(rng);
    quests.push({
      kind: kind.kind,
      speciesId: dealt.speciesId || null,
      need: dealt.need,
      reward: dealt.reward,
      done: 0,
      complete: false,
    });
  }
  return quests;
}

export function questLabel(quest) {
  const kind = QUEST_KINDS.find((k) => k.kind === quest.kind);
  return kind ? kind.label(quest) : 'A harbor errand';
}

// Short board labels for narrow panels, where the full sentence would collide
// with the progress figure.
export function questShortLabel(quest) {
  if (quest.kind === 'species') {
    const species = SPECIES.find((s) => s.id === quest.speciesId);
    return `Catch ${quest.need} ${species.name}`;
  }
  if (quest.kind === 'count') return `Land ${quest.need} fish today`;
  if (quest.kind === 'weight') return `Haul ${quest.need} kg total`;
  if (quest.kind === 'deep') return `Catch ${quest.need} deep-water fish`;
  if (quest.kind === 'streak') return `Land ${quest.need} in a row`;
  if (quest.kind === 'rare') return 'Catch a rare fish ★★★+';
  return questLabel(quest);
}

export function questProgressText(quest) {
  if (quest.complete) return `done · +${quest.reward}◉`;
  const shown = quest.kind === 'weight' ? quest.done.toFixed(1) : Math.floor(quest.done);
  return `${shown}/${quest.need} · +${quest.reward}◉`;
}

// Feed one landed fish into today's quests. Returns the quests this catch completed,
// paying their rewards into the purse immediately.
export function applyCatchToQuests(game, caught) {
  const completed = [];
  for (const quest of game.quests) {
    if (quest.complete) continue;
    const kind = QUEST_KINDS.find((k) => k.kind === quest.kind);
    if (!kind) continue;
    const gained = kind.progress(quest, caught, game);
    if (gained > 0) quest.done = Math.min(quest.need, quest.done + gained);
    if (quest.done >= quest.need) {
      quest.complete = true;
      game.coins += quest.reward;
      game.lifetimeCoins += quest.reward;
      completed.push(quest);
    }
  }
  return completed;
}

export function questsDoneCount(game) {
  return game.quests.filter((q) => q.complete).length;
}

// Tomorrow's board, previewed in the shop: dealt from a side stream so peeking at it
// never disturbs the day's own randomness.
export function previewTomorrowQuests(rng, day) {
  const side = () => {
    let t = (day * 2654435761 + Math.floor(rng() * 0)) >>> 0;
    return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), t | 1); r ^= r + Math.imul(r ^ (r >>> 7), r | 61); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  };
  return makeDailyQuests(side());
}
