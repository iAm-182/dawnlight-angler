// Composing Dawnlight Angler: sky, water, dock and angler, line and bobber, particles,
// then the panels — one scene assembled from the render-*.js modules, each with its own
// job (sky, water, fish, panels). Canvas 2D only, no assets.

import { DOCK_X, VIEW, WATERLINE } from './config.js';
import { clamp } from './random.js';
import { MODE, dayFraction } from './world.js';
import { drawSky, skyFor } from './render-sky.js';
import { drawWater } from './render-water.js';
import { drawFishBody } from './render-fish.js';
import { drawAimHint, drawCatchCard, drawFightMeter, drawHud, drawMiniLog, drawShop, drawTitle, tensionColor } from './render-panels.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

function drawDockAndAngler(ctx, game) {
  const tension = game.fight ? game.fight.tension : game.charging ? game.castPower * 30 : 8;
  const bend = clamp(tension / 100, 0, 1);
  // Dock planks.
  ctx.fillStyle = '#7a5a3d';
  ctx.fillRect(0, WATERLINE - 6, DOCK_X + 120, 12);
  ctx.fillStyle = '#5f452d';
  for (let x = 8; x < DOCK_X + 116; x += 34) ctx.fillRect(x, WATERLINE - 6, 3, 12);
  ctx.fillStyle = '#4e3a26';
  ctx.fillRect(30, WATERLINE + 4, 14, 66);
  ctx.fillRect(DOCK_X + 86, WATERLINE + 4, 14, 66);
  // Lantern post: lit at dawn, dusk, night and always at the wreck.
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(26, WATERLINE - 118, 7, 114);
  const sky = skyFor(game);
  const lit = sky.key === 'night' || dayFraction(game) < 0.18 || dayFraction(game) > 0.8;
  ctx.fillStyle = lit ? '#ffd98a' : '#8a97a3';
  ctx.beginPath();
  ctx.arc(30, WATERLINE - 126, 9, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    const flicker = 0.46 + Math.sin(game.time * 7) * 0.05;
    const glow = ctx.createRadialGradient(30, WATERLINE - 126, 2, 30, WATERLINE - 126, 120);
    glow.addColorStop(0, `rgba(255, 217, 138, ${flicker})`);
    glow.addColorStop(1, 'rgba(255, 217, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-90, WATERLINE - 246, 240, 240);
    // Lantern light spilling onto the water by the dock.
    ctx.fillStyle = 'rgba(255, 217, 138, 0.10)';
    ctx.beginPath();
    ctx.ellipse(120, WATERLINE + 40, 150, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Angler: boots, coat, hat, arm holding the rod.
  const ax = DOCK_X - 12;
  const ay = WATERLINE - 6;
  ctx.fillStyle = '#33475c';
  ctx.fillRect(ax - 12, ay - 44, 10, 44);
  ctx.fillRect(ax + 3, ay - 44, 10, 44);
  ctx.fillStyle = '#22303f';
  ctx.fillRect(ax - 15, ay - 6, 16, 6);
  ctx.fillRect(ax + 2, ay - 6, 16, 6);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.roundRect(ax - 16, ay - 96, 34, 56, 9);
  ctx.fill();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(ax + 1, ay - 108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(ax + 1, ay - 117, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ax + 1, ay - 118, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c65b39';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 12, ay - 84);
  ctx.lineTo(ax + 34, ay - 66 + bend * 8);
  ctx.stroke();
  // Rod: the curve bends harder and the tip drops as tension climbs.
  const handX = ax + 36;
  const handY = ay - 64 + bend * 8;
  const tipX = handX + 168 - bend * 64;
  const tipY = handY - 128 + bend * 92;
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 14, handY + 10);
  ctx.quadraticCurveTo(handX + 92, handY - 84 + bend * 48, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 6, 6, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY };
}

function drawLineAndBobber(ctx, game, tip) {
  // The line's colour reports tension at a glance: pale, green, amber, red.
  ctx.strokeStyle = game.fight ? tensionColor(game.fight.tension) : 'rgba(245, 250, 255, 0.9)';
  ctx.lineWidth = game.fight ? 2.1 : 1.7;
  if (game.mode === MODE.CASTING && game.cast) {
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + game.cast.x) / 2, Math.min(tip.tipY, game.cast.y) - 40, game.cast.x, game.cast.y);
    ctx.stroke();
    ctx.fillStyle = '#ff5a4d';
    ctx.beginPath();
    ctx.arc(game.cast.x, game.cast.y, 5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (game.bobber && !game.fight) {
    const bob = game.bobber;
    const dipY = bob.dip * 12 + Math.sin(bob.bobPhase) * 1.6;
    const by = WATERLINE - 2 + dipY;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + bob.x) / 2, Math.max(tip.tipY, by) + 34, bob.x, by);
    ctx.stroke();
    if (bob.ripple > 0) {
      ctx.strokeStyle = `rgba(240, 252, 255, ${0.7 * bob.ripple})`;
      ctx.lineWidth = 2;
      for (let i = 1; i <= 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(bob.x, WATERLINE + 3, (1 - bob.ripple) * 46 + i * 12, ((1 - bob.ripple) * 46 + i * 12) * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bob.x, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.arc(bob.x, by, 7, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bob.x - 1.5, by - 13, 3, 7);
    if (game.biteWindow > 0) {
      const labelX = clamp(bob.x, 150, VIEW.width - 150);
      ctx.font = `900 44px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = '#7a2d12';
      ctx.lineWidth = 6;
      ctx.strokeText('BITE!', labelX, by - 34);
      ctx.fillText('BITE!', labelX, by - 34);
      ctx.font = `700 19px ${FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(20,40,60,0.8)';
      ctx.lineWidth = 4;
      ctx.strokeText('Click / Space to hook!', labelX, by - 66);
      ctx.fillText('Click / Space to hook!', labelX, by - 66);
    } else if (bob.dip > 0.25) {
      ctx.font = `700 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText('nibble… wait for the big dip', bob.x, by - 30);
    }
  }
  if (game.fight) {
    const fight = game.fight;
    const leapY = fight.leap > 0 ? Math.sin(fight.leap * Math.PI) * 62 : 0;
    const fy = fight.leap > 0 ? WATERLINE - 8 - leapY : fight.fishY;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + fight.fishX) / 2, Math.min(tip.tipY, fy) + 10, fight.fishX, fy);
    ctx.stroke();
    const size = 54 + fight.kg * 26;
    if (fight.leap > 0) {
      // Airborne: full colour, arcing, droplets trailing.
      drawFishBody(ctx, fight.species, fight.fishX, fy, size, fight.runDir > 0 ? 1 : -1, {
        angle: -0.55 + fight.leap * 1.0, time: game.time,
      });
    } else {
      // Submerged: the species still reads through the water.
      drawFishBody(ctx, fight.species, fight.fishX, fy, size, fight.runDir > 0 ? 1 : -1, {
        angle: Math.sin(game.time * 3) * 0.08, underwater: true, alpha: 0.92, time: game.time,
      });
    }
  }
}

export function drawScene(ctx, game) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, game);
  drawWater(ctx, game);
  const tip = drawDockAndAngler(ctx, game);
  drawLineAndBobber(ctx, game, tip);
  // Particles: splash droplets, catch sparkles.
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, game);
  drawMiniLog(ctx, game);
  drawFightMeter(ctx, game);
  drawAimHint(ctx, game);
  if (game.mode === MODE.CAUGHT) drawCatchCard(ctx, game);
  if (game.mode === MODE.SHOP) drawShop(ctx, game);
  if (game.mode === MODE.TITLE) drawTitle(ctx, game);
  if (game.mode === MODE.FIGHT && game.fight) {
    ctx.font = `900 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(15,35,55,0.8)';
    ctx.lineWidth = 6;
    const label = `${game.fight.species.name} · ${game.fight.kg.toFixed(2)} kg`;
    ctx.strokeText(label, VIEW.width / 2 + 60, 128);
    ctx.fillText(label, VIEW.width / 2 + 60, 128);
  }
}
