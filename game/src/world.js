// The fishing simulation: casting, waiting, bites, the tension fight, the day clock, weather
// and the fish swimming under the surface. Pure state and stepping — drawing lives in render.js.

import { BAITS, CREEL_UPGRADES, DAY_SECONDS, DOCK_X, FIGHT, PHASES, RODS, SPECIES, SPOTS, VIEW, WATERLINE, WEATHERS } from './config.js';
import { clamp, makeRng, pickWeighted, range } from './random.js';

export const MODE = {
  AIM: 'aim', // ready to cast, power charging while held
  CASTING: 'casting', // lure in the air
  WAITING: 'waiting', // bobber on the water, fish may nibble or bite
  FIGHT: 'fight', // hooked: manage tension until the fish tires or escapes
  CAUGHT: 'caught', // catch card showing
  SHOP: 'shop', // between days: sell, buy, choose a spot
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

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng,
    seed,
    time: 0, // seconds of animation time, always advancing
    day: 1,
    dayClock: 0, // seconds into the current day
    weather: WEATHERS[0],
    mode: MODE.TITLE,
    coins: 60,
    lifetimeCoins: 0,
    rodIndex: 0,
    baitIndex: 0,
    baitLeft: BAITS[0].pack,
    spotIndex: 0,
    ownedSpots: [true, false, false],
    ownedRods: [true, false, false, false],
    creelIndex: 0,
    creel: [], // today's unsold catch: { species, kg, value, phase }
    log: [], // every catch this run, newest first
    records: {}, // speciesId -> heaviest kg
    totalCaught: 0,
    escaped: 0,
    snapped: 0,
    castPower: 0,
    charging: false,
    cast: null, // { x, y, vx, vy, targetX }
    bobber: null, // { x, dip, ripple }
    waitTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0, // seconds left to hook a real bite
    pendingFish: null,
    fight: null, // { species, kg, tension, stamina, line, surge, surgeTimer, breakTimer, slackTimer, fishX, fishY, leap }
    lastCatch: null,
    message: '',
    messageTimer: 0,
    shadows: [], // fish silhouettes under the surface
    particles: [],
    daySummary: null,
    shopTab: 0,
    titleGoalShown: false,
  };
  seedShadows(game);
  return game;
}

function seedShadows(game) {
  game.shadows = [];
  for (let i = 0; i < 7; i += 1) {
    game.shadows.push({
      x: range(game.rng, DOCK_X + 120, VIEW.width - 60),
      y: range(game.rng, WATERLINE + 40, VIEW.height - 60),
      dir: game.rng() < 0.5 ? -1 : 1,
      speed: range(game.rng, 14, 42),
      size: range(game.rng, 22, 58),
      species: SPECIES[Math.floor(game.rng() * SPECIES.length)],
      wobble: range(game.rng, 0, 6.28),
      interest: 0,
    });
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
  if (game.bobber) game.bobber.ripple = 1;
}

export function startDay(game) {
  game.dayClock = 0;
  game.weather = WEATHERS[Math.floor(game.rng() * WEATHERS.length)];
  game.mode = MODE.AIM;
  game.cast = null;
  game.bobber = null;
  game.fight = null;
  game.lastCatch = null;
  seedShadows(game);
  say(game, `Day ${game.day} at ${currentSpot(game).name} — ${game.weather.name.toLowerCase()} skies. Hold to cast!`, 3.4);
}

export function endDay(game) {
  const sold = game.creel.reduce((sum, fish) => sum + fish.value, 0);
  const weight = game.creel.reduce((sum, fish) => sum + fish.kg, 0);
  game.daySummary = { day: game.day, count: game.creel.length, weight, sold, fish: [...game.creel] };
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

export function releaseCast(game) {
  if (game.mode !== MODE.AIM || !game.charging) return;
  game.charging = false;
  const rod = currentRod(game);
  const power = 0.18 + game.castPower * 0.82;
  const targetX = DOCK_X + 90 + rod.reach * power;
  // Flight time for vy=-330 under gravity 780 falling 168px back to the surface, so the
  // lure lands on the target the power bar promised.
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

function depthBandAt(game, x) {
  const rod = currentRod(game);
  const frac = (x - DOCK_X) / (rod.reach + 120);
  return frac < 0.38 ? 0 : frac < 0.72 ? 1 : 2;
}

function chooseFish(game, band) {
  const spot = currentSpot(game);
  const bait = currentBait(game);
  const { index: phaseIndex } = phaseAt(dayFraction(game));
  const entries = SPECIES.map((species) => {
    let weight = species.rarity * (spot.pool[species.id] ?? 0.5);
    if (species.depth === band) weight *= 2.4;
    else if (Math.abs(species.depth - band) === 2) weight *= 0.25;
    if (species.phase === phaseIndex) weight *= 1.9;
    if (species.rarity <= 6) weight *= bait.rare;
    return { value: species, weight };
  });
  const species = pickWeighted(game.rng, entries);
  const kg = Math.round(range(game.rng, species.kg[0], species.kg[1]) * 100) / 100;
  const value = Math.max(1, Math.round(kg * species.price * range(game.rng, 0.9, 1.15)));
  return { species, kg, value };
}

function scheduleWait(game) {
  const bait = currentBait(game);
  const { phase } = phaseAt(dayFraction(game));
  const rate = bait.bite * phase.bite * game.weather.bite;
  game.waitTimer = range(game.rng, 2.2, 6.5) / rate;
  game.nibbleTimer = range(game.rng, 0.8, 2.0);
  game.pendingFish = chooseFish(game, depthBandAt(game, game.bobber.x));
}

export function tryHook(game) {
  if (game.mode !== MODE.WAITING) return false;
  if (game.biteWindow > 0 && game.pendingFish) {
    const fish = game.pendingFish;
    game.fight = {
      species: fish.species, kg: fish.kg, value: fish.value,
      tension: 46, stamina: 55 + fish.species.fight * 55, maxStamina: 55 + fish.species.fight * 55,
      line: 0.25, surge: 0, surgeTimer: range(game.rng, 1.6, 3.2), surgeWarn: 0,
      breakTimer: 0, slackTimer: 0,
      fishX: game.bobber.x, fishY: WATERLINE + 90, leap: 0, runDir: game.rng() < 0.5 ? -1 : 1,
    };
    game.biteWindow = 0;
    game.mode = MODE.FIGHT;
    splash(game, game.bobber.x, true);
    say(game, `${fish.species.name} on the line! Reel to hold the green band.`, 2.4);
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
  const caught = { species: fight.species, kg: fight.kg, value: fight.value, phase: phase.name, day: game.day };
  game.lastCatch = caught;
  game.totalCaught += 1;
  game.log.unshift(caught);
  if (!game.records[fight.species.id] || fight.kg > game.records[fight.species.id]) {
    game.records[fight.species.id] = fight.kg;
    caught.newRecord = true;
  }
  if (game.creel.length < creelSlots(game)) game.creel.push(caught);
  else caught.released = true;
  game.fight = null;
  game.bobber = null;
  game.mode = MODE.CAUGHT;
  burst(game, DOCK_X + 120, WATERLINE - 30, 30, '#ffe9a8', 140);
}

function loseFish(game, reason) {
  game.fight = null;
  game.bobber = null;
  game.mode = MODE.AIM;
  if (reason === 'snap') { game.snapped += 1; say(game, 'The line snapped! Ease off when it surges.', 2.6); }
  else { game.escaped += 1; say(game, 'It shook free — too much slack.', 2.6); }
}

export function stepWorld(game, dt, input) {
  game.time += dt;
  if (game.messageTimer > 0) game.messageTimer -= dt;

  // Particles and ambient fish always drift, whatever the mode.
  for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const shadow of game.shadows) {
    shadow.wobble += dt * 3;
    let target = null;
    if (game.bobber && game.mode === MODE.WAITING) target = game.bobber.x;
    if (target !== null && Math.abs(shadow.x - target) < 190) {
      shadow.interest = Math.min(1, shadow.interest + dt * 0.5);
      shadow.x += Math.sign(target - shadow.x) * shadow.speed * (0.4 + shadow.interest) * dt;
      shadow.y += ((WATERLINE + 46) - shadow.y) * dt * 0.8;
    } else {
      shadow.interest = Math.max(0, shadow.interest - dt * 0.3);
      shadow.x += shadow.dir * shadow.speed * dt;
      if (shadow.x < DOCK_X + 60 || shadow.x > VIEW.width - 30) shadow.dir *= -1;
    }
  }

  if (game.mode === MODE.TITLE || game.mode === MODE.SHOP || game.mode === MODE.CAUGHT) return;

  game.dayClock += dt;
  if (game.dayClock >= DAY_SECONDS) { endDay(game); return; }

  if (game.mode === MODE.AIM) {
    if (game.charging) game.castPower = clamp(game.castPower + dt * 0.85, 0, 1);
    return;
  }

  if (game.mode === MODE.CASTING && game.cast) {
    const cast = game.cast;
    cast.vy += 780 * dt;
    cast.x += cast.vx * dt;
    cast.y += cast.vy * dt;
    if (cast.y >= WATERLINE - 4 && cast.vy > 0) {
      game.bobber = { x: cast.x, dip: 0, ripple: 1, bobPhase: range(game.rng, 0, 6.28) };
      game.cast = null;
      game.mode = MODE.WAITING;
      splash(game, game.bobber.x);
      scheduleWait(game);
      const band = depthBandAt(game, game.bobber.x);
      say(game, band === 0 ? 'Shallows. Small fish, quick bites.' : band === 1 ? 'Mid water. A mixed bag down there.' : 'Deep water. Heavy fish, slow bites.', 1.8);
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

    fight.surgeTimer -= dt;
    if (fight.surgeTimer <= 0 && fight.surge <= 0) {
      fight.surge = range(game.rng, 0.7, 1.3);
      fight.surgeWarn = 0.45;
      fight.runDir = game.rng() < 0.5 ? -1 : 1;
      fight.surgeTimer = range(game.rng, 2.0, 4.2) / fight.species.fight;
    }
    if (fight.surgeWarn > 0) fight.surgeWarn -= dt;
    if (fight.surge > 0) fight.surge -= dt;

    if (input.reeling) fight.tension += FIGHT.reelGain * rod.reel * dt;
    else fight.tension -= FIGHT.slackLoss * dt;
    if (fight.surge > 0 && fight.surgeWarn <= 0) fight.tension += FIGHT.surgeGain * fight.species.fight * dt;
    fight.tension = clamp(fight.tension, 0, 100);

    const inGreen = fight.tension >= greenLow && fight.tension <= greenHigh;
    if (inGreen) {
      fight.stamina -= (FIGHT.staminaDrain / fight.species.fight) * dt;
      fight.line = clamp(fight.line + FIGHT.lineGain * rod.reel * dt, 0, 1);
    } else {
      fight.stamina = Math.min(fight.maxStamina, fight.stamina + FIGHT.staminaRegen * dt);
      if (fight.surge > 0) fight.line = clamp(fight.line - FIGHT.lineLoss * dt, 0, 1);
    }

    if (fight.tension >= FIGHT.breakAt) fight.breakTimer += dt; else fight.breakTimer = 0;
    if (fight.tension <= 4) fight.slackTimer += dt; else fight.slackTimer = 0;
    if (fight.breakTimer >= FIGHT.breakGrace) { loseFish(game, 'snap'); return; }
    if (fight.slackTimer >= FIGHT.escapeGrace) { loseFish(game, 'escape'); return; }

    const shoreX = DOCK_X + 120;
    const farX = game.bobber ? game.bobber.x : VIEW.width - 200;
    fight.fishX = farX + (shoreX - farX) * fight.line + Math.sin(game.time * 2.1) * 16;
    fight.fishY = WATERLINE + 70 + Math.sin(game.time * 1.7) * 22 - fight.line * 30;
    if (fight.surge > 0 && game.rng() < dt * 2.2) fight.leap = 1;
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
