// The fishing simulation: aimed casts into depth bands, waiting, bites, per-species
// tension fights with readable tells, catch streaks, daily quests, the day clock, weather
// and the fish swimming under the surface. Pure state and stepping — drawing lives in
// render.js and its render-*.js modules.

import { BAITS, BOSS, CREEL_UPGRADES, DAY_SECONDS, DEPTH_BANDS, DOCK_X, FIGHT, PHASES, RODS, SPECIES, SPOTS, VIEW, WATERLINE, WEATHERS } from './config.js';
import { clamp, makeRng, pickWeighted, range } from './random.js';
import { applyCatchToQuests, makeDailyQuests, questLabel } from './quests.js';

export const MODE = {
  AIM: 'aim', // ready to cast: aim left/right, charge power, release
  CASTING: 'casting', // lure in the air
  WAITING: 'waiting', // bobber on the water, fish may nibble or bite
  FIGHT: 'fight', // hooked: read the pattern, manage tension until the fish tires
  CAUGHT: 'caught', // catch card showing
  SHOP: 'shop', // between days: sell, buy, choose a spot, read the quest board
  TITLE: 'title',
};

export function phaseAt(dayFraction) {
  let phase = PHASES[0];
  let index = 0;
  for (let i = 0; i < PHASES.length; i += 1) {
    if (dayFraction >= PHASES[i].from) { phase = PHASES[i]; index = i; }
  }
  return { phase, index };
}

export function isNightNow(game) {
  const { phase } = phaseAt(dayFraction(game));
  return phase.sky === 'night' || currentSpot(game).night === true;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng,
    seed,
    time: 0, // seconds of animation time, always advancing
    day: 1,
    dayClock: 0, // seconds into the current day
    weather: WEATHERS[0],
    nextWeather: WEATHERS[1], // the front the forecast names, rolling in on frontTimer
    frontTimer: 40, // seconds until the next weather front lands
    honours: [], // almanac honours earned: { title, detail, day }
    bossLanded: 0,
    mode: MODE.TITLE,
    coins: 60,
    lifetimeCoins: 0,
    rodIndex: 0,
    baitIndex: 0,
    baitLeft: BAITS[0].pack,
    spotIndex: 0,
    ownedSpots: [true, false, false, false],
    ownedRods: [true, false, false, false],
    creelIndex: 0,
    creel: [], // today's unsold catch: { species, kg, value, phase, band }
    log: [], // every catch this run, newest first
    records: {}, // speciesId -> heaviest kg
    totalCaught: 0,
    escaped: 0,
    snapped: 0,
    streak: 0, // consecutive catches without a loss — each one pays a bonus
    bestStreak: 0,
    quests: [], // today's three harbor quests, dealt at dawn
    questToast: '', // last quest completion, shown on the catch card
    aimOffset: 0, // cast aim in pixels, -170..170, set by A/D keys or the mouse
    castPower: 0,
    charging: false,
    cast: null, // { x, y, vx, vy, targetX }
    bobber: null, // { x, dip, ripple, bobPhase, band }
    waitTimer: 0,
    waitTotal: 1,
    nibbleTimer: 0,
    biteWindow: 0, // seconds left to hook a real bite
    pendingFish: null,
    approachDir: 1, // side the pending fish swims in from
    fight: null, // { species, kg, value, tension, stamina, line, pattern, patternState, ... }
    lastCatch: null,
    catchPop: 0, // seconds since the catch card appeared, drives its pop-in
    message: '',
    messageTimer: 0,
    shadows: [], // fish under the surface, coloured by species, holding their depth band
    particles: [],
    rings: [], // expanding splash rings on the surface
    daySummary: null,
    shopTab: 0,
    titleGoalShown: false,
  };
  seedShadows(game);
  game.quests = makeDailyQuests(game.rng);
  return game;
}

function depthYFor(species, rng) {
  // Each species holds its own depth band under the surface, so the water itself
  // telegraphs where a cast should land.
  return WATERLINE + 46 + species.depth * 62 + range(rng, -14, 14);
}

function seedShadows(game) {
  game.shadows = [];
  const spot = currentSpot(game);
  const night = isNightNow(game);
  const pool = SPECIES.filter((s) => (spot.pool[s.id] ?? 0) > 0.25 && (night || !s.nightOnly));
  for (let i = 0; i < 8; i += 1) {
    const species = pool[Math.floor(game.rng() * pool.length)] || SPECIES[0];
    game.shadows.push({
      x: range(game.rng, DOCK_X + 120, VIEW.width - 60),
      y: depthYFor(species, game.rng),
      homeY: 0,
      dir: game.rng() < 0.5 ? -1 : 1,
      speed: range(game.rng, 14, 42),
      size: range(game.rng, 26, 62),
      species,
      wobble: range(game.rng, 0, 6.28),
      interest: 0,
    });
    game.shadows[i].homeY = game.shadows[i].y;
  }
}

export function currentRod(game) { return RODS[game.rodIndex]; }
export function currentBait(game) { return BAITS[game.baitIndex]; }
export function currentSpot(game) { return SPOTS[game.spotIndex]; }
export function creelSlots(game) { return CREEL_UPGRADES[game.creelIndex].slots; }
export function dayFraction(game) { return clamp(game.dayClock / DAY_SECONDS, 0, 1); }

export function say(game, text, seconds = 2.6) {
  game.message = text;
  game.messageTimer = seconds;
}

function burst(game, x, y, count, color, speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = range(game.rng, -2.6, -0.5);
    const v = range(game.rng, speed * 0.3, speed);
    game.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      life: range(game.rng, 0.35, 0.8), maxLife: 0.8, color, size: range(game.rng, 1.6, 3.6),
    });
  }
}

export function splash(game, x, big = false) {
  burst(game, x, WATERLINE, big ? 26 : 12, '#dff6ff', big ? 150 : 90);
  game.rings.push({ x, t: 0, big });
  if (game.bobber) game.bobber.ripple = 1;
}

// Weather fronts: the forecast names the next front, the front lands on its timer,
// and the bite table changes with it — wet fronts wake rain-loving species.
export function rollFront(game) {
  game.weather = game.nextWeather;
  game.nextWeather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
  game.frontTimer = range(game.rng, 34, 56);
  say(game, `Front lands: ${game.weather.name} — ${game.weather.front}. Bites ×${game.weather.bite.toFixed(2)}.`, 3.0);
}

export function startDay(game) {
  game.dayClock = 0;
  game.weather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
  game.nextWeather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
  game.frontTimer = range(game.rng, 30, 48);
  game.mode = MODE.AIM;
  game.cast = null;
  game.bobber = null;
  game.fight = null;
  game.lastCatch = null;
  game.quests = makeDailyQuests(game.rng);
  game.questToast = '';
  seedShadows(game);
  say(game, `Day ${game.day} at ${currentSpot(game).name} — ${game.weather.name.toLowerCase()} skies. Three quests on the board. Hold to cast!`, 3.6);
}

export function endDay(game) {
  const sold = game.creel.reduce((sum, fish) => sum + fish.value, 0);
  const weight = game.creel.reduce((sum, fish) => sum + fish.kg, 0);
  const questsDone = game.quests.filter((q) => q.complete).length;
  game.daySummary = { day: game.day, count: game.creel.length, weight, sold, fish: [...game.creel], questsDone };
  game.coins += sold;
  game.lifetimeCoins += sold;
  game.creel = [];
  game.mode = MODE.SHOP;
  game.cast = null;
  game.bobber = null;
  game.fight = null;
}

export function nextDay(game) {
  game.day += 1;
  startDay(game);
}

export function beginCharge(game) {
  if (game.mode !== MODE.AIM) return;
  game.charging = true;
  game.castPower = 0;
}

// Where the cast will land for the current charge and aim, and which depth band that is.
export function castTarget(game) {
  const rod = currentRod(game);
  const power = 0.18 + game.castPower * 0.82;
  const x = clamp(DOCK_X + 90 + rod.reach * power + game.aimOffset, DOCK_X + 70, VIEW.width - 24);
  return { x, band: depthBandAt(game, x) };
}

export function depthBandAt(game, x) {
  const rod = currentRod(game);
  const profile = currentSpot(game).depthProfile;
  const frac = (x - DOCK_X) / (rod.reach + 120);
  return frac < profile.mid ? 0 : frac < profile.deep ? 1 : 2;
}

export function releaseCast(game) {
  if (game.mode !== MODE.AIM || !game.charging) return;
  game.charging = false;
  const targetX = castTarget(game).x;
  // Flight time for vy=-330 under gravity 780 falling 168px back to the surface, so the
  // lure lands on the target the power bar and aim marker promised.
  const flight = (330 + Math.sqrt(330 * 330 + 4 * 390 * 168)) / 780;
  game.cast = {
    x: DOCK_X + 46, y: WATERLINE - 168,
    vx: (targetX - (DOCK_X + 46)) / flight,
    vy: -330,
    targetX,
  };
  game.mode = MODE.CASTING;
  if (game.baitLeft !== BAITS[0].pack) game.baitLeft = Math.max(0, game.baitLeft - 1);
}

function chooseFish(game, band) {
  const spot = currentSpot(game);
  const bait = currentBait(game);
  const { index: phaseIndex } = phaseAt(dayFraction(game));
  const night = isNightNow(game);
  // The boss: deep night water at the Sunken Wreck sometimes holds Old Bellback.
  if (spot.id === BOSS.spotId && night && band === 2 && game.rng() < BOSS.chance) {
    const boss = SPECIES.find((s) => s.id === BOSS.speciesId);
    const kg = Math.round(range(game.rng, boss.kg[0], boss.kg[1]) * 100) / 100;
    return { species: boss, kg, value: Math.round(kg * boss.price), boss: true };
  }
  const entries = SPECIES.map((species) => {
    let weight = species.rarity * (spot.pool[species.id] ?? 0.5);
    if (species.nightOnly && !night) weight = 0; // the Lantern Goby rises only after dark
    if (species.boss) weight = 0; // the boss only comes through the boss roll above
    if (species.depth === band) weight *= 2.4;
    else if (Math.abs(species.depth - band) === 2) weight *= 0.25;
    if (species.phase === phaseIndex) weight *= 1.9;
    if (species.rarity <= 6) weight *= bait.rare;
    if (species.rain && game.weather.rain > 0) weight *= species.rain * game.weather.rain;
    return { value: species, weight };
  }).filter((entry) => entry.weight > 0);
  const species = pickWeighted(game.rng, entries);
  const kg = Math.round(range(game.rng, species.kg[0], species.kg[1]) * 100) / 100;
  const value = Math.max(1, Math.round(kg * species.price * range(game.rng, 0.9, 1.15)));
  return { species, kg, value };
}

function scheduleWait(game) {
  const bait = currentBait(game);
  const { phase } = phaseAt(dayFraction(game));
  const rate = bait.bite * phase.bite * game.weather.bite;
  game.waitTotal = range(game.rng, 2.2, 6.5) / rate;
  game.waitTimer = game.waitTotal;
  game.nibbleTimer = range(game.rng, 0.8, 2.0);
  game.pendingFish = chooseFish(game, game.bobber.band);
  game.approachDir = game.rng() < 0.5 ? -1 : 1;
}

// How close the pending fish has swum to the bait: 0 far off, 1 mouth on the hook.
export function approachOf(game) {
  if (game.mode !== MODE.WAITING) return 0;
  if (game.biteWindow > 0) return 1;
  return clamp(1 - game.waitTimer / Math.max(0.01, game.waitTotal), 0, 1);
}

export function tryHook(game) {
  if (game.mode !== MODE.WAITING) return false;
  if (game.biteWindow > 0 && game.pendingFish) {
    const fish = game.pendingFish;
    game.fight = {
      species: fish.species, kg: fish.kg, value: fish.value,
      boss: fish.boss === true,
      bossPhase: 0,
      tension: 46, stamina: 55 + fish.species.fight * 55, maxStamina: 55 + fish.species.fight * 55,
      line: 0.25,
      pattern: fish.boss ? BOSS.phases[0].pattern : fish.species.fightPattern,
      patternState: 'idle', // idle -> tell (telegraph) -> active -> idle
      patternTimer: range(game.rng, 1.4, 2.6),
      tellTimer: 0,
      activeTimer: 0,
      breakTimer: 0, slackTimer: 0,
      fishX: game.bobber.x, fishY: WATERLINE + 90, leap: 0, runDir: game.rng() < 0.5 ? -1 : 1,
    };
    game.biteWindow = 0;
    game.mode = MODE.FIGHT;
    splash(game, game.bobber.x, true);
    if (fish.boss) say(game, `OLD BELLBACK! ${BOSS.phases[0].shout}. Three phases — re-read the tell each time.`, 3.2);
    else say(game, `${fish.species.name} on the line! ${fish.species.fightPattern === 'steady' ? 'Hold the green band.' : 'Watch for its tell.'}`, 2.4);
    return true;
  }
  // Hooking at a nibble scares the fish away — reading the bite matters.
  if (game.bobber && game.bobber.dip > 0.15) {
    say(game, 'Too soon — that was only a nibble. The fish scattered.', 2.2);
    game.escaped += 1;
    scheduleWait(game);
    game.bobber.dip = 0;
    return false;
  }
  return false;
}

function landFish(game) {
  const fight = game.fight;
  const { phase } = phaseAt(dayFraction(game));
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  const streakBonus = Math.round(fight.value * FIGHT.streakBonusRate * Math.min(game.streak - 1, 5));
  const caught = {
    species: fight.species, kg: fight.kg, value: fight.value + streakBonus,
    baseValue: fight.value, streakBonus, streak: game.streak,
    phase: phase.name, day: game.day, band: game.bobber ? game.bobber.band : 1,
  };
  game.lastCatch = caught;
  game.totalCaught += 1;
  game.log.unshift(caught);
  const firstOfSpecies = !game.records[fight.species.id];
  if (!game.records[fight.species.id] || fight.kg > game.records[fight.species.id]) {
    game.records[fight.species.id] = fight.kg;
    caught.newRecord = true;
  }
  awardHonours(game, caught, firstOfSpecies);
  if (game.creel.length < creelSlots(game)) game.creel.push(caught);
  else caught.released = true;
  const completed = applyCatchToQuests(game, caught);
  game.questToast = completed.length > 0
    ? completed.map((q) => `Quest complete: ${questLabel(q)} +${q.reward}◉`).join('  ·  ')
    : '';
  caught.questsCompleted = completed.length;
  game.fight = null;
  game.bobber = null;
  game.mode = MODE.CAUGHT;
  game.catchPop = 0;
  burst(game, DOCK_X + 120, WATERLINE - 30, 30, '#ffe9a8', 140);
  game.rings.push({ x: DOCK_X + 120, t: 0, big: true });
}

// Almanac honours: the record book the shop page shows — first catches, records,
// streaks, the boss, and the sixteen-species completion line.
function awardHonours(game, caught, firstOfSpecies) {
  const add = (title, detail) => {
    if (!game.honours.some((h) => h.title === title)) game.honours.unshift({ title, detail, day: game.day });
  };
  if (caught.species.boss) {
    game.bossLanded += 1;
    add('Boss landed', `Old Bellback, ${caught.kg.toFixed(2)} kg, all three phases read`);
  }
  if (firstOfSpecies) add(`First ${caught.species.name}`, `${caught.kg.toFixed(2)} kg at ${currentSpot(game).name}`);
  else if (caught.newRecord) add(`New record: ${caught.species.name}`, `${caught.kg.toFixed(2)} kg`);
  if (game.streak === 5) add('Five in a row', 'a streak of five without a loss');
  const known = Object.keys(game.records).length;
  if (known === SPECIES.length) add('Full almanac', `all ${SPECIES.length} species recorded`);
  else if (known === 8) add('Half the almanac', 'eight species recorded');
}

export function almanacSummary(game) {
  return {
    known: Object.keys(game.records).length,
    total: SPECIES.length,
    honours: game.honours.slice(0, 4),
    bossLanded: game.bossLanded,
  };
}

function loseFish(game, reason) {
  game.fight = null;
  game.bobber = null;
  game.mode = MODE.AIM;
  game.streak = 0;
  if (reason === 'snap') { game.snapped += 1; say(game, 'The line snapped! Ease off when it surges. Streak lost.', 2.6); }
  else { game.escaped += 1; say(game, 'It shook free — too much slack. Streak lost.', 2.6); }
}

// Boss phase changes: at each stamina threshold the boss swaps its fight pattern
// and the panel shouts the new phase, so the angler must re-read the tell.
function stepBossPhase(game) {
  const fight = game.fight;
  if (!fight || !fight.boss) return;
  const frac = fight.stamina / fight.maxStamina;
  const next = BOSS.phases.findIndex((p) => frac > p.until);
  const phase = next === -1 ? BOSS.phases.length - 1 : next;
  if (phase !== fight.bossPhase) {
    fight.bossPhase = phase;
    fight.pattern = BOSS.phases[phase].pattern;
    fight.patternState = 'tell';
    fight.tellTimer = 0.6;
    fight.leap = 1;
    splash(game, fight.fishX, true);
    say(game, `${BOSS.phases[phase].shout} — now it ${fight.pattern === 'surge' ? 'surges' : fight.pattern === 'dive' ? 'dives' : 'thrashes'}.`, 2.6);
  }
}

function stepFightPattern(game, dt) {
  // The pattern cycle every species shares, with its own effect while active:
  // tell (0.5s telegraph, panel shouts) -> active (the fish makes its move) -> idle.
  const fight = game.fight;
  if (fight.patternState === 'idle') {
    fight.patternTimer -= dt;
    if (fight.patternTimer <= 0) {
      fight.patternState = 'tell';
      fight.tellTimer = 0.5;
      fight.runDir = game.rng() < 0.5 ? -1 : 1;
    }
    return;
  }
  if (fight.patternState === 'tell') {
    fight.tellTimer -= dt;
    if (fight.tellTimer <= 0) {
      fight.patternState = 'active';
      fight.activeTimer = fight.pattern === 'steady' ? 0.7 : range(game.rng, 0.9, 1.5);
      if (fight.pattern === 'surge' && game.rng() < 0.7) fight.leap = 1;
    }
    return;
  }
  fight.activeTimer -= dt;
  if (fight.pattern === 'surge') {
    fight.tension += FIGHT.surgeGain * fight.species.fight * dt;
  } else if (fight.pattern === 'dive') {
    fight.tension -= 16 * dt; // the dive slackens the line — reel to compensate
    fight.line = clamp(fight.line - FIGHT.diveLineLoss * dt, 0, 1);
  } else if (fight.pattern === 'zigzag') {
    fight.tension += Math.sin(game.time * 9) * FIGHT.zigzagSwing * dt;
  } else {
    fight.tension += 10 * fight.species.fight * dt; // a steady fish pulls gently
  }
  if (fight.activeTimer <= 0) {
    fight.patternState = 'idle';
    fight.patternTimer = range(game.rng, 2.0, 4.2) / fight.species.fight;
  }
}

export function stepWorld(game, dt, input) {
  game.time += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;
  if (game.mode === MODE.CAUGHT) game.catchPop += dt;

  // Particles, rings and ambient fish always drift, whatever the mode.
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const ring of game.rings) ring.t += dt * 1.5;
  game.rings = game.rings.filter((ring) => ring.t < 1);
  for (const shadow of game.shadows) {
    shadow.wobble += dt * 3;
    let target = null;
    if (game.bobber && game.mode === MODE.WAITING) target = game.bobber.x;
    if (target !== null && Math.abs(shadow.x - target) < 210) {
      shadow.interest = Math.min(1, shadow.interest + dt * 0.5);
      shadow.x += Math.sign(target - shadow.x) * shadow.speed * (0.4 + shadow.interest) * dt;
      shadow.y += ((WATERLINE + 44) - shadow.y) * dt * 0.8;
    } else {
      shadow.interest = Math.max(0, shadow.interest - dt * 0.3);
      shadow.x += shadow.dir * shadow.speed * dt;
      shadow.y += (shadow.homeY - shadow.y) * dt * 0.6;
      if (shadow.x < DOCK_X + 60 || shadow.x > VIEW.width - 30) shadow.dir *= -1;
    }
  }

  if (game.mode === MODE.TITLE || game.mode === MODE.SHOP || game.mode === MODE.CAUGHT) return;

  game.dayClock += dt;
  if (game.dayClock >= DAY_SECONDS) { endDay(game); return; }
  game.frontTimer -= dt;
  if (game.frontTimer <= 0) rollFront(game);

  if (game.mode === MODE.AIM) {
    // Aim: A/D keys walk the cast left and right; the mouse points it directly.
    if (input.keys && input.keys.has('KeyA')) game.aimOffset = clamp(game.aimOffset - 240 * dt, -170, 170);
    else if (input.keys && input.keys.has('KeyD')) game.aimOffset = clamp(game.aimOffset + 240 * dt, -170, 170);
    else if (input.pointerX) game.aimOffset += (clamp(input.pointerX - 640, -170, 170) - game.aimOffset) * Math.min(1, dt * 8);
    if (game.charging) game.castPower = clamp(game.castPower + dt * 0.85, 0, 1);
    return;
  }

  if (game.mode === MODE.CASTING && game.cast) {
    const cast = game.cast;
    cast.vy += 780 * dt;
    cast.x += cast.vx * dt;
    cast.y += cast.vy * dt;
    if (cast.y >= WATERLINE - 4 && cast.vy > 0) {
      game.bobber = { x: cast.x, dip: 0, ripple: 1, bobPhase: range(game.rng, 0, 6.28), band: depthBandAt(game, cast.x) };
      game.cast = null;
      game.mode = MODE.WAITING;
      splash(game, game.bobber.x);
      scheduleWait(game);
      const band = DEPTH_BANDS[game.bobber.band];
      say(game, `${band.name} — ${band.note}.`, 1.8);
    }
    return;
  }

  if (game.mode === MODE.WAITING && game.bobber) {
    game.bobber.bobPhase += dt * 2.2;
    if (game.bobber.ripple > 0) game.bobber.ripple = Math.max(0, game.bobber.ripple - dt * 0.5);
    if (game.biteWindow > 0) {
      game.biteWindow -= dt;
      game.bobber.dip = 1;
      if (game.biteWindow <= 0) {
        say(game, 'It took the bait and left. Watch for the big dip!', 2.2);
        game.escaped += 1;
        game.bobber.dip = 0;
        scheduleWait(game);
      }
      return;
    }
    game.bobber.dip = Math.max(0, game.bobber.dip - dt * 2.4);
    game.waitTimer -= dt;
    game.nibbleTimer -= dt;
    if (game.nibbleTimer <= 0 && game.waitTimer > 0.4) {
      game.bobber.dip = range(game.rng, 0.3, 0.55); // a nibble: tempting, but not a bite
      game.nibbleTimer = range(game.rng, 1.0, 2.6);
    }
    if (game.waitTimer <= 0) {
      game.biteWindow = 0.85;
      game.bobber.dip = 1;
      splash(game, game.bobber.x, true);
    }
    return;
  }

  if (game.mode === MODE.FIGHT && game.fight) {
    const fight = game.fight;
    const rod = currentRod(game);
    const greenLow = FIGHT.greenLow - (rod.control - 1) * 14;
    const greenHigh = FIGHT.greenHigh + (rod.control - 1) * 14;

    stepBossPhase(game);
    stepFightPattern(game, dt);

    if (input.reeling) fight.tension += FIGHT.reelGain * rod.reel * dt;
    else fight.tension -= FIGHT.slackLoss * dt;
    fight.tension = clamp(fight.tension, 0, 100);

    const inGreen = fight.tension >= greenLow && fight.tension <= greenHigh;
    if (inGreen) {
      fight.stamina -= (FIGHT.staminaDrain / fight.species.fight) * dt;
      fight.line = clamp(fight.line + FIGHT.lineGain * rod.reel * dt, 0, 1);
    } else {
      fight.stamina = Math.min(fight.maxStamina, fight.stamina + FIGHT.staminaRegen * dt);
      if (fight.patternState === 'active') fight.line = clamp(fight.line - FIGHT.lineLoss * dt, 0, 1);
    }

    if (fight.tension >= FIGHT.breakAt) fight.breakTimer += dt; else fight.breakTimer = 0;
    if (fight.tension <= 4) fight.slackTimer += dt; else fight.slackTimer = 0;
    if (fight.breakTimer >= FIGHT.breakGrace) { loseFish(game, 'snap'); return; }
    if (fight.slackTimer >= FIGHT.escapeGrace) { loseFish(game, 'escape'); return; }

    const shoreX = DOCK_X + 120;
    const farX = game.bobber ? game.bobber.x : VIEW.width - 200;
    const zig = fight.pattern === 'zigzag' && fight.patternState === 'active' ? Math.sin(game.time * 7) * 34 : 0;
    fight.fishX = farX + (shoreX - farX) * fight.line + Math.sin(game.time * 2.1) * 16 + zig;
    const diveDepth = fight.pattern === 'dive' && fight.patternState === 'active' ? 56 : 0;
    fight.fishY = WATERLINE + 70 + Math.sin(game.time * 1.7) * 22 - fight.line * 30 + diveDepth;
    if (fight.leap > 0) {
      fight.leap = Math.max(0, fight.leap - dt * 1.6);
      if (fight.leap > 0.55 && game.rng() < dt * 14) burst(game, fight.fishX, WATERLINE - 26, 3, '#eaf9ff', 70);
    }

    if (fight.line >= 1 || fight.stamina <= 0) landFish(game);
  }
}

export function shopBuy(game, kind, index) {
  if (kind === 'rod') {
    const rod = RODS[index];
    if (game.ownedRods[index]) { game.rodIndex = index; return `Equipped ${rod.name}.`; }
    if (game.coins < rod.price) return `Need ${rod.price} coins for the ${rod.name}.`;
    game.coins -= rod.price; game.ownedRods[index] = true; game.rodIndex = index;
    return `Bought the ${rod.name}!`;
  }
  if (kind === 'bait') {
    const bait = BAITS[index];
    if (game.coins < bait.price) return `Need ${bait.price} coins for ${bait.name}.`;
    game.coins -= bait.price; game.baitIndex = index;
    game.baitLeft = bait.id === 'crumb' ? bait.pack : (game.baitIndex === index ? game.baitLeft + bait.pack : bait.pack);
    return `${bait.name} ready (${game.baitLeft === BAITS[0].pack ? 'endless' : game.baitLeft} casts).`;
  }
  if (kind === 'spot') {
    const spot = SPOTS[index];
    if (game.ownedSpots[index]) { game.spotIndex = index; return `Tomorrow: ${spot.name}.`; }
    if (game.coins < spot.price) return `Need ${spot.price} coins to unlock ${spot.name}.`;
    game.coins -= spot.price; game.ownedSpots[index] = true; game.spotIndex = index;
    return `Unlocked ${spot.name}!`;
  }
  if (kind === 'creel') {
    const next = CREEL_UPGRADES[index];
    if (index <= game.creelIndex) return 'Already owned.';
    if (game.coins < next.price) return `Need ${next.price} coins for the ${next.name}.`;
    game.coins -= next.price; game.creelIndex = index;
    return `${next.name} fitted — ${next.slots} fish a day.`;
  }
  return '';
}
