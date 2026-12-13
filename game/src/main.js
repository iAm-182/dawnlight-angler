// Dawnlight Angler — entry point. Wires input, sound, simulation and drawing into one loop,
// routes presses by game mode (aim, cast, hook, reel, shop, next day), scales the mouse
// into view pixels for aiming, and stages screenshot scenes.

import { VIEW } from './config.js';
import { MODE, beginCharge, createGame, nextDay, releaseCast, shopBuy, splash, startDay, stepWorld, tryHook, say } from './world.js';
import { drawScene } from './render.js';
import { createInput, endFrame } from './input.js';
import { playBite, playCast, playCatch, playCoin, playNibble, playReelClick, playSnap, playSplash, playSurge, startAmbience } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const game = createGame(seed);
const input = createInput(canvas);
const shot = params.get('shot');
const frozen = Boolean(shot);
if (shot) stageShot(shot, game);

let lastMode = game.mode;
let lastBite = false;
let lastDip = 0;
let reelClickTimer = 0;
let announced = '';

function announce(text) {
  if (text !== announced) { announced = text; status.textContent = text; }
}

function shopKeys() {
  const map = [
    ['Digit1', 'rod', 0], ['Digit2', 'rod', 1], ['Digit3', 'rod', 2], ['Digit4', 'rod', 3],
    ['Digit5', 'bait', 0], ['Digit6', 'bait', 1], ['Digit7', 'bait', 2], ['Digit8', 'bait', 3],
    ['KeyQ', 'spot', 0], ['KeyW', 'spot', 1], ['KeyE', 'spot', 2], ['KeyR', 'spot', 3],
    ['KeyA', 'creel', 0], ['KeyS', 'creel', 1], ['KeyD', 'creel', 2],
  ];
  for (const [code, kind, index] of map) {
    if (input.keyPressed.has(code)) {
      const result = shopBuy(game, kind, index);
      say(game, result, 2.4);
      playCoin();
    }
  }
  if (input.keyPressed.has('Enter')) {
    nextDay(game);
    playSplash();
  }
}

function handlePresses() {
  if (input.pressed) {
    startAmbience();
    if (game.mode === MODE.TITLE) {
      startDay(game);
      playSplash();
    } else if (game.mode === MODE.AIM) {
      beginCharge(game);
    } else if (game.mode === MODE.WAITING) {
      const hooked = tryHook(game);
      if (hooked) playBite();
    } else if (game.mode === MODE.CAUGHT) {
      game.mode = MODE.AIM;
      game.lastCatch = null;
    }
  }
  if (!input.held && game.charging) {
    releaseCast(game);
    playCast();
  }
  if (game.mode === MODE.TITLE && input.keyPressed.has('Enter')) {
    startAmbience();
    startDay(game);
  }
  if (game.mode === MODE.SHOP) shopKeys();
  if (game.mode === MODE.CAUGHT && input.keyPressed.has('Enter')) {
    game.mode = MODE.AIM;
    game.lastCatch = null;
  }
}

function soundEvents(dt) {
  const biting = game.biteWindow > 0;
  if (biting && !lastBite) playBite();
  lastBite = biting;
  if (game.bobber && game.bobber.dip > 0.28 && lastDip <= 0.28 && !biting) playNibble();
  lastDip = game.bobber ? game.bobber.dip : 0;
  if (game.mode === MODE.FIGHT && input.reeling) {
    reelClickTimer -= dt;
    if (reelClickTimer <= 0) { playReelClick(); reelClickTimer = 0.09; }
  }
  if (game.fight && game.fight.patternState === 'tell' && game.fight.tellTimer > 0.42) playSurge();
  if (game.mode !== lastMode) {
    if (game.mode === MODE.CAUGHT && game.lastCatch) playCatch(game.lastCatch.species.rarity <= 2.5);
    if (lastMode === MODE.FIGHT && game.mode === MODE.AIM) playSnap();
    if (game.mode === MODE.SHOP) playCoin();
    lastMode = game.mode;
  }
  if (game.mode === MODE.CASTING && game.cast && game.cast.y >= 448) playSplash();
}

function describe() {
  if (game.mode === MODE.TITLE) return 'Dawnlight Angler title screen. Click or press Enter to fish.';
  if (game.mode === MODE.AIM) return `Day ${game.day}. Aim with the mouse or A and D keys, hold to charge a cast. Creel holds ${game.creel.length} fish. Streak ${game.streak}.`;
  if (game.mode === MODE.WAITING) return game.biteWindow > 0 ? 'Bite! Click now to hook.' : 'Bobber on the water. A fish is approaching the bait. Wait for the big dip.';
  if (game.mode === MODE.FIGHT && game.fight) return `Fighting a ${game.fight.species.name}. Tension ${Math.round(game.fight.tension)}. Its pattern is ${game.fight.pattern}${game.fight.patternState === 'tell' ? ' — the tell is showing' : ''}. Keep tension in the green band.`;
  if (game.mode === MODE.CAUGHT && game.lastCatch) return `Caught a ${game.lastCatch.species.name}, ${game.lastCatch.kg.toFixed(2)} kilograms, worth ${game.lastCatch.value} coins.`;
  if (game.mode === MODE.SHOP) return `Harbor shop. You have ${game.coins} coins. Press Enter for the next day.`;
  return 'Dawnlight Angler.';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    handlePresses();
    // The canvas fills the window, so scale the mouse into view pixels for aiming.
    const viewInput = { ...input, pointerX: input.pointerX * (VIEW.width / Math.max(1, canvas.clientWidth)) };
    stepWorld(game, dt, viewInput);
    soundEvents(dt);
    announce(describe());
  } else {
    game.time += dt * 0.12; // near-still water for a crisp screenshot
  }
  drawScene(ctx, game);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the browser console; the game needs nothing from it.
window.dawnlightGame = game;

export { game };
