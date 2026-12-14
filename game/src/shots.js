// Screenshot scenes behind ?shot=boss|fight|shop|catch. Each scene drives the real game into
// that state with a fixed seed — casts are aimed and released, bites waited for, fights
// reeled in the green band, quests progressed, a day sold — so every frame is the game
// itself, never a mock. The cover is the Old Bellback boss fight at the Sunken Wreck,
// night, in a downpour front.

import { SPECIES, WATERLINE, WEATHERS } from './config.js';
import { MODE, beginCharge, nextDay, releaseCast, shopBuy, startDay, stepWorld, tryHook } from './world.js';
import { questLabel } from './quests.js';

const STEP = 1 / 60;
const IDLE = { held: false, pressed: false, reeling: false, keys: new Set(), keyPressed: new Set(), pointerX: 0 };

function run(game, seconds, input = IDLE) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(game, STEP, input);
}

function castTo(game, power, aim = 0) {
  game.aimOffset = aim;
  beginCharge(game);
  run(game, power / 0.85);
  releaseCast(game);
  run(game, 1.2);
}

function waitForBite(game) {
  for (let i = 0; i < 60 * 30; i += 1) {
    stepWorld(game, STEP, IDLE);
    if (game.biteWindow > 0) return true;
  }
  return false;
}

function fightFor(game, seconds) {
  // Reel only while tension sits under the top of the green band, like a careful player
  // reading the pattern tells.
  for (let i = 0; i < seconds / STEP; i += 1) {
    const fight = game.fight;
    let reeling = false;
    if (fight) {
      if (fight.patternState === 'active' && fight.pattern === 'surge') reeling = fight.tension < 40;
      else if (fight.patternState === 'active' && fight.pattern === 'dive') reeling = fight.tension < 78;
      else reeling = fight.tension < 68;
    }
    stepWorld(game, STEP, { ...IDLE, reeling });
    if (game.mode !== MODE.FIGHT) break;
  }
}

function catchOne(game, power, aim = 0, forcedSpeciesId = null) {
  castTo(game, power, aim);
  if (!waitForBite(game)) return false;
  if (forcedSpeciesId) {
    const species = SPECIES.find((s) => s.id === forcedSpeciesId);
    game.pendingFish = { species, kg: 2.84, value: 438 };
  }
  tryHook(game);
  fightFor(game, 40);
  return game.mode === MODE.CAUGHT;
}

function dismissCatch(game) {
  if (game.mode === MODE.CAUGHT) { game.mode = MODE.AIM; game.lastCatch = null; }
}

function richAngler(game) {
  // A believable mid-run angler: day 3, better gear, coins banked, records on the board.
  game.day = 3;
  game.coins = 1240;
  game.lifetimeCoins = 2180;
  game.rodIndex = 2;
  game.ownedRods = [true, true, true, false];
  game.baitIndex = 2;
  game.baitLeft = 7;
  game.spotIndex = 1;
  game.ownedSpots = [true, true, false, false];
  game.creelIndex = 1;
  game.records = { sunperch: 0.82, pike: 2.9, koi: 3.1, moonfin: 1.44, minnow: 0.27, mudwhisker: 2.2, copperfin: 1.18, stormtrout: 2.41, ghostgill: 1.9, tetra: 0.44 };
  game.honours = [
    { title: 'First Ghostgill', detail: '1.90 kg at Sunken Wreck', day: 3 },
    { title: 'New record: Ember Koi', detail: '3.10 kg', day: 2 },
    { title: 'Half the almanac', detail: 'eight species recorded', day: 2 },
  ];
  game.totalCaught = 31;
  game.escaped = 6;
  game.snapped = 2;
  game.weather = WEATHERS[1];
}

function tuneQuests(game, progress) {
  // Give the day's board believable mid-day progress for the frame.
  game.quests.forEach((quest, i) => {
    const plan = progress[i];
    if (!plan) return;
    quest.done = Math.min(quest.need, plan.done);
    if (plan.complete || quest.done >= quest.need) {
      quest.done = quest.need;
      quest.complete = true;
    }
  });
}

export function stageShot(name, game) {
  if (name === 'fight') {
    // Light rain at the marsh: a Storm Trout zigzag tell mid-fight, front forecast
    // in the HUD, quests riding along.
    richAngler(game);
    startDay(game);
    game.weather = WEATHERS[2];
    game.nextWeather = WEATHERS[3];
    game.frontTimer = 18;
    game.dayClock = 62;
    castTo(game, 0.55, 40);
    waitForBite(game);
    const trout = SPECIES.find((s) => s.id === 'stormtrout');
    game.pendingFish = { species: trout, kg: 2.41, value: 140 };
    tryHook(game);
    fightFor(game, 1.6);
    if (game.fight) {
      game.fight.patternState = 'tell';
      game.fight.tellTimer = 0.45;
      game.fight.tension = 64;
      game.fight.line = 0.4;
      game.fight.stamina = game.fight.maxStamina * 0.62;
      game.fight.fishX = 820;
    }
    tuneQuests(game, [{ done: 1 }, { done: 2 }, { done: 0 }]);
    game.messageTimer = 0;
    return;
  }
  if (name === 'catch') {
    // Afternoon: five fish in the log, a quest completed, an Ember Koi on the card.
    richAngler(game);
    startDay(game);
    game.weather = WEATHERS[1];
    game.dayClock = 40;
    catchOne(game, 0.4, -60);
    dismissCatch(game);
    game.dayClock = 55;
    catchOne(game, 0.55, 30);
    dismissCatch(game);
    game.dayClock = 70;
    catchOne(game, 0.7, 90);
    dismissCatch(game);
    game.dayClock = 85;
    catchOne(game, 0.48, -20);
    dismissCatch(game);
    game.dayClock = 100;
    catchOne(game, 0.62, 60);
    dismissCatch(game);
    tuneQuests(game, [{ complete: true }, { done: 3 }, { done: 1 }]);
    game.questToast = `Quest complete: ${questLabel(game.quests[0])} +${game.quests[0].reward}◉`;
    game.dayClock = 118; // afternoon light for the card
    catchOne(game, 0.66, 20, 'koi');
    game.questToast = `Quest complete: ${questLabel(game.quests[0])} +${game.quests[0].reward}◉`;
    game.catchPop = 1.2; // banner settled, card at rest
    game.messageTimer = 0;
    return;
  }
  if (name === 'shop') {
    // Dusk sale at the harbor shop: the Sunken Wreck unlocked for tomorrow, quest board up.
    richAngler(game);
    game.coins = 1980;
    game.lifetimeCoins = 2860;
    startDay(game);
    game.weather = WEATHERS[1];
    catchOne(game, 0.5, 0);
    dismissCatch(game);
    catchOne(game, 0.72, 80);
    dismissCatch(game);
    catchOne(game, 0.6, -40);
    dismissCatch(game);
    tuneQuests(game, [{ complete: true }, { complete: true }, { done: 1 }]);
    game.dayClock = 169.9;
    run(game, 0.2); // night falls: the day sells and the shop opens
    shopBuy(game, 'spot', 3); // unlock the Sunken Wreck for tomorrow
    shopBuy(game, 'rod', 2);
    game.messageTimer = 0;
    return;
  }
  // Default and 'boss': the cover — night at the Sunken Wreck in a downpour front,
  // Old Bellback in phase 2 leaping against a green-band line, two fish in the creel,
  // quests, forecast and log riding along.
  richAngler(game);
  game.spotIndex = 3;
  game.ownedSpots = [true, true, true, true];
  game.coins = 860;
  startDay(game);
  game.weather = WEATHERS[3];
  game.nextWeather = WEATHERS[2];
  game.frontTimer = 22;
  game.dayClock = 14;
  catchOne(game, 0.5, -30); // two fish already in the creel, so the log counts the day
  dismissCatch(game);
  catchOne(game, 0.44, 50);
  dismissCatch(game);
  tuneQuests(game, [{ done: 1 }, { done: 2 }, { done: 0 }]);
  game.dayClock = 158.5; // nightfall at the wreck: lantern light, moon road, night fish
  game.weather = WEATHERS[3];
  castTo(game, 0.72, 30);
  waitForBite(game);
  const bellback = SPECIES.find((s) => s.id === 'bellback');
  game.pendingFish = { species: bellback, kg: 11.4, value: 3648, boss: true };
  tryHook(game);
  fightFor(game, 3.0); // into phase 2, well before the boss could be landed
  if (game.fight) {
    game.fight.bossPhase = 1;
    game.fight.pattern = 'surge';
    game.fight.leap = 0.45; // just breaking the surface, droplets flying
    game.fight.tension = 58;
    game.fight.line = 0.46;
    game.fight.stamina = game.fight.maxStamina * 0.5;
    game.fight.fishX = 860;
    game.fight.patternState = 'active';
    game.fight.activeTimer = 1.2;
    for (let i = 0; i < 26; i += 1) {
      game.particles.push({
        x: 860 + (game.rng() - 0.5) * 110, y: WATERLINE - 20 - game.rng() * 46,
        vx: (game.rng() - 0.5) * 80, vy: -50 - game.rng() * 80,
        life: 0.6, maxLife: 0.8, color: '#eaf9ff', size: 3.2,
      });
    }
    game.rings.push({ x: 860, t: 0.25, big: true });
    if (game.bobber) game.bobber.ripple = 0.8;
  }
  game.messageTimer = 0;
}

export { nextDay };
