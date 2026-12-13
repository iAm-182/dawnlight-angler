// Screenshot scenes behind ?shot=fight|bite|catch|shop. Each scene drives the real game into
// that state with a fixed seed — a cast is charged and released, a bite is waited for, a fight
// is reeled in the green band, a day is sold — so every frame is the game itself, never a mock.

import { SPECIES, WATERLINE, WEATHERS } from './config.js';
import { MODE, beginCharge, endDay, nextDay, releaseCast, shopBuy, startDay, stepWorld, tryHook } from './world.js';

const STEP = 1 / 60;
const IDLE = { held: false, pressed: false, reeling: false, keys: new Set(), keyPressed: new Set() };

function run(game, seconds, input = IDLE) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(game, STEP, input);
}

function castTo(game, power) {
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
  // Reel only while tension sits under the top of the green band, like a careful player.
  for (let i = 0; i < seconds / STEP; i += 1) {
    const input = { ...IDLE, reeling: game.fight ? game.fight.tension < 68 : false };
    stepWorld(game, STEP, input);
    if (game.mode !== MODE.FIGHT) break;
  }
}

function catchOne(game, power) {
  castTo(game, power);
  if (!waitForBite(game)) return false;
  tryHook(game);
  fightFor(game, 40);
  return game.mode === MODE.CAUGHT;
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
  game.ownedSpots = [true, true, false];
  game.creelIndex = 1;
  game.records = { sunperch: 0.82, pike: 2.9, koi: 3.1, moonfin: 1.44, minnow: 0.27, mudwhisker: 2.2 };
  game.totalCaught = 31;
  game.escaped = 6;
  game.snapped = 2;
  game.weather = WEATHERS[1];
}

export function stageShot(name, game) {
  if (name === 'bite') {
    richAngler(game);
    startDay(game);
    game.weather = WEATHERS[1]; // breeze, set after startDay rolled its own
    game.dayClock = 62; // late morning light
    castTo(game, 0.5);
    waitForBite(game);
    run(game, 0.12); // freeze inside the bite window, splash still in the air
    game.biteWindow = Math.max(game.biteWindow, 0.6);
    return;
  }
  if (name === 'catch') {
    richAngler(game);
    startDay(game);
    game.weather = WEATHERS[1];
    game.dayClock = 128; // afternoon
    catchOne(game, 0.55);
    if (game.mode === MODE.CAUGHT) { game.mode = MODE.AIM; game.lastCatch = null; }
    catchOne(game, 0.7);
    if (game.mode === MODE.CAUGHT) { game.mode = MODE.AIM; game.lastCatch = null; }
    // Finish on a handsome Ember Koi card: fight one for real, then present it.
    castTo(game, 0.66);
    waitForBite(game);
    const koi = SPECIES.find((s) => s.id === 'koi');
    game.pendingFish = { species: koi, kg: 2.84, value: 438 };
    tryHook(game);
    fightFor(game, 40);
    return;
  }
  if (name === 'shop') {
    richAngler(game);
    startDay(game);
    game.weather = WEATHERS[1];
    catchOne(game, 0.5);
    if (game.mode === MODE.CAUGHT) game.mode = MODE.AIM;
    catchOne(game, 0.72);
    if (game.mode === MODE.CAUGHT) game.mode = MODE.AIM;
    catchOne(game, 0.6);
    if (game.mode === MODE.CAUGHT) game.mode = MODE.AIM;
    game.dayClock = 169.9;
    run(game, 0.2); // dusk falls: the day sells and the shop opens
    shopBuy(game, 'rod', 2);
    return;
  }
  // Default and 'fight': the cover — dawn, a big Ember Koi leaping against the line.
  richAngler(game);
  startDay(game);
  game.weather = WEATHERS[1];
  game.dayClock = 14; // dawn
  catchOne(game, 0.5); // two fish already in the creel, so the HUD counts a catch
  if (game.mode === MODE.CAUGHT) { game.mode = MODE.AIM; game.lastCatch = null; }
  catchOne(game, 0.44);
  if (game.mode === MODE.CAUGHT) { game.mode = MODE.AIM; game.lastCatch = null; }
  game.dayClock = 14; // keep the dawn light for the cover
  castTo(game, 0.6);
  waitForBite(game);
  const koi = SPECIES.find((s) => s.id === 'koi');
  game.pendingFish = { species: koi, kg: 2.84, value: 438 };
  tryHook(game);
  fightFor(game, 2.0); // mid-fight, well before the fish could be landed
  if (game.fight) {
    game.fight.leap = 0.45; // just breaking the surface, droplets flying
    game.fight.tension = 58;
    game.fight.line = 0.46;
    game.fight.stamina = game.fight.maxStamina * 0.55;
    game.fight.fishX = 860;
    game.fight.surgeWarn = 0;
    game.fight.surge = 0.4;
    for (let i = 0; i < 26; i += 1) {
      game.particles.push({
        x: 860 + (game.rng() - 0.5) * 110, y: WATERLINE - 20 - game.rng() * 46,
        vx: (game.rng() - 0.5) * 80, vy: -50 - game.rng() * 80,
        life: 0.6, maxLife: 0.8, color: '#eaf9ff', size: 3.2,
      });
    }
    if (game.bobber) game.bobber.ripple = 0.8;
  }
  game.messageTimer = 0;
}
