// Water for Dawnlight Angler: the surface and everything under it — sun and moon glitter,
// caustic light rays, depth bands with the fish that hold them, species-coloured fish
// under the surface, the pending fish swimming to the bait, spot scenery and splash rings.
// One clear job: the water and what lives in it.

import { DEPTH_BANDS, DOCK_X, SPECIES, VIEW, WATERLINE } from './config.js';
import { clamp, lerp } from './random.js';
import { MODE, approachOf, currentBait, currentRod, currentSpot, dayFraction, depthBandAt } from './world.js';
import { drawFishBody } from './render-fish.js';
import { skyFor } from './render-sky.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

function drawGlitterPath(ctx, game, sky) {
  // Sun glitter by day, a broken moon road by night.
  const night = sky.key === 'night';
  const lightX = night ? VIEW.width - 240 : lerp(180, VIEW.width - 180, dayFraction(game));
  for (let i = 0; i < 30; i += 1) {
    const y = WATERLINE + 10 + i * 8;
    const spread = 30 + i * 6;
    ctx.fillStyle = night ? `rgba(205, 222, 255, ${0.2 - i * 0.004})` : `rgba(255, 235, 170, ${0.16 - i * 0.003})`;
    for (let j = 0; j < 3; j += 1) {
      const w = 12 + ((i * 7 + j * 13) % 22);
      const x = lightX + Math.sin(game.time * 1.6 + i * 2.3 + j * 4.1) * spread * 0.5 - w / 2;
      ctx.fillRect(x, y, w, 2.4);
    }
  }
}

function drawCaustics(ctx, game, sky) {
  // Light rays slanting through the water, swaying slowly; lantern shafts at the wreck.
  const night = sky.key === 'night';
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, WATERLINE, VIEW.width, VIEW.height - WATERLINE);
  ctx.clip();
  for (let i = 0; i < 7; i += 1) {
    const x = 340 + i * 140 + Math.sin(game.time * 0.5 + i * 1.9) * 18;
    const w = 46 + (i % 3) * 22;
    const grad = ctx.createLinearGradient(x, WATERLINE, x + 90, VIEW.height);
    grad.addColorStop(0, night ? 'rgba(255, 214, 130, 0.10)' : 'rgba(190, 240, 255, 0.13)');
    grad.addColorStop(1, 'rgba(190, 240, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, WATERLINE);
    ctx.lineTo(x + w, WATERLINE);
    ctx.lineTo(x + w + 110, VIEW.height);
    ctx.lineTo(x + 70, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Surface sparkle: brief bright flecks riding the swell.
  ctx.fillStyle = night ? 'rgba(220, 232, 255, 0.5)' : 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 211 + Math.floor(game.time * 1.4) * 37) % VIEW.width;
    const y = WATERLINE + 5 + ((i * 53) % 60);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(game.time * 2.2 + i * 1.3));
    ctx.globalAlpha = tw * 0.7;
    ctx.fillRect(x, y, 5 + (i % 4) * 2, 1.6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function bandEdgesX(game) {
  // Pixel x where each depth band starts, from the spot's own depth profile.
  const rod = currentRod(game);
  const profile = currentSpot(game).depthProfile;
  return {
    midX: DOCK_X + profile.mid * (rod.reach + 120),
    deepX: DOCK_X + profile.deep * (rod.reach + 120),
  };
}

function drawDepthBands(ctx, game) {
  // While aiming, the water shows its three bands and the fish that hold each one.
  if (game.mode !== MODE.AIM) return;
  const { midX, deepX } = bandEdgesX(game);
  const bands = [
    { from: DOCK_X + 60, to: midX, tint: 'rgba(140, 220, 255, 0.10)' },
    { from: midX, to: deepX, tint: 'rgba(80, 160, 220, 0.10)' },
    { from: deepX, to: VIEW.width - 8, tint: 'rgba(30, 80, 160, 0.14)' },
  ];
  bands.forEach((band, index) => {
    ctx.fillStyle = band.tint;
    ctx.fillRect(band.from, WATERLINE + 2, band.to - band.from, VIEW.height - WATERLINE - 2);
    ctx.strokeStyle = 'rgba(240, 252, 255, 0.35)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(band.from, WATERLINE + 4);
    ctx.lineTo(band.from, VIEW.height - 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(DEPTH_BANDS[index].name.toUpperCase(), (band.from + band.to) / 2, WATERLINE + 24);
    // Two residents of this band, drawn small at their holding depth.
    const residents = SPECIES.filter((s) => s.depth === index && (currentSpot(game).pool[s.id] ?? 0) > 0.5).slice(0, 2);
    residents.forEach((species, i) => {
      const gx = (band.from + band.to) / 2 + (i === 0 ? -44 : 44);
      const gy = WATERLINE + 52 + index * 58 + Math.sin(game.time * 2 + i * 2.4) * 3;
      drawFishBody(ctx, species, gx, gy, 54, i === 0 ? 1 : -1, { underwater: true, alpha: 0.9, time: game.time });
    });
  });
}

function drawUnderwaterFish(ctx, game) {
  // Ambient fish keep their species colours under a wash of water — readable, not silhouettes.
  for (const shadow of game.shadows) {
    drawFishBody(ctx, shadow.species, shadow.x, shadow.y + Math.sin(shadow.wobble) * 3, shadow.size, shadow.dir, {
      underwater: true, alpha: 0.62 + shadow.interest * 0.3, time: game.time,
    });
  }
}

function drawBaitAndPendingFish(ctx, game) {
  if (!game.bobber || game.mode !== MODE.WAITING) return;
  const bob = game.bobber;
  const bait = currentBait(game);
  const baitX = bob.x;
  const baitY = WATERLINE + 34 + bob.dip * 8;
  // The bait hangs below the bobber on a short dropper line.
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(baitX, WATERLINE + 2 + bob.dip * 10);
  ctx.lineTo(baitX, baitY);
  ctx.stroke();
  if (bait.id === 'grub') {
    const glow = ctx.createRadialGradient(baitX, baitY, 1, baitX, baitY, 26);
    glow.addColorStop(0, 'rgba(190, 255, 170, 0.8)');
    glow.addColorStop(1, 'rgba(190, 255, 170, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(baitX, baitY, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = bait.id === 'lure' ? '#e8c766' : bait.id === 'worm' ? '#d98a7a' : bait.id === 'grub' ? '#c9ffb0' : '#f2e3c2';
  ctx.beginPath();
  ctx.arc(baitX, baitY, bait.id === 'lure' ? 4.5 : 3.6, 0, Math.PI * 2);
  ctx.fill();
  // The fish that will bite swims in as the wait runs down — watch it close on the bait.
  if (game.pendingFish) {
    const approach = approachOf(game);
    const fish = game.pendingFish.species;
    const fx = baitX + game.approachDir * (1 - approach) * 200;
    const fy = WATERLINE + 44 + (1 - approach) * 30 + Math.sin(game.time * 3) * 3;
    const size = 40 + game.pendingFish.kg * 22;
    drawFishBody(ctx, fish, fx, fy, size, game.approachDir > 0 ? -1 : 1, { underwater: true, alpha: 0.95, time: game.time });
    if (approach > 0.75 && game.biteWindow <= 0) {
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(`${fish.name} is circling the bait…`, clamp(baitX, 170, VIEW.width - 170), WATERLINE + 96);
    }
  }
}

function drawSpotScenery(ctx, game) {
  const spot = currentSpot(game);
  if (spot.scenery === 'marsh') {
    ctx.strokeStyle = '#3d6b3a';
    ctx.lineWidth = 3;
    const clumps = [70, 150, 1080, 1160, 1230, 640];
    for (let c = 0; c < clumps.length; c += 1) {
      for (let i = 0; i < 5; i += 1) {
        const x = clumps[c] + i * 9 - 18 + Math.sin(i * 7.3 + c) * 5;
        const sway = Math.sin(game.time * 1.4 + i + c * 2) * 4;
        const tall = 44 + ((i * 13 + c * 7) % 30);
        ctx.beginPath();
        ctx.moveTo(x, WATERLINE + 20);
        ctx.quadraticCurveTo(x + sway, WATERLINE - tall * 0.5, x + sway * 1.6, WATERLINE - tall);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.fillStyle = '#7a5a33';
          ctx.fillRect(x + sway * 1.6 - 2.5, WATERLINE - tall - 12, 5, 13);
        }
      }
    }
  } else if (spot.scenery === 'ledge') {
    ctx.fillStyle = '#46586a';
    for (let i = 0; i < 5; i += 1) {
      const x = VIEW.width - 90 - i * 130;
      ctx.beginPath();
      ctx.ellipse(x, WATERLINE + 6, 52 - i * 4, 16, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20, 44, 62, 0.5)';
    ctx.beginPath();
    ctx.moveTo(VIEW.width - 420, VIEW.height);
    ctx.lineTo(VIEW.width - 180, WATERLINE + 60);
    ctx.lineTo(VIEW.width, WATERLINE + 60);
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.closePath();
    ctx.fill();
  } else if (spot.scenery === 'wreck') {
    // The drowned hull on the bottom, mast broken, portholes glowing in the lantern light.
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#1c2f42';
    ctx.beginPath();
    ctx.moveTo(760, VIEW.height - 34);
    ctx.quadraticCurveTo(900, VIEW.height - 118, 1060, VIEW.height - 96);
    ctx.lineTo(1140, VIEW.height - 40);
    ctx.lineTo(1120, VIEW.height - 18);
    ctx.lineTo(790, VIEW.height - 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#142636';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(930, VIEW.height - 100);
    ctx.lineTo(962, WATERLINE + 84);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(952, WATERLINE + 120);
    ctx.lineTo(1018, WATERLINE + 152);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 214, 130, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(830 + i * 62, VIEW.height - 58 - (i % 2) * 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Kelp strands rising from the hull.
    ctx.strokeStyle = 'rgba(46, 110, 84, 0.8)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const x = 800 + i * 58;
      const sway = Math.sin(game.time * 1.1 + i * 1.8) * 7;
      ctx.beginPath();
      ctx.moveTo(x, VIEW.height - 40);
      ctx.quadraticCurveTo(x + sway, VIEW.height - 110, x + sway * 1.7, VIEW.height - 168);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSplashRings(ctx, game) {
  for (const ring of game.rings) {
    const maxR = ring.big ? 86 : 46;
    ctx.strokeStyle = `rgba(240, 252, 255, ${(1 - ring.t) * 0.75})`;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i += 1) {
      const r = ring.t * maxR + i * 13;
      if (r <= 0) continue;
      ctx.beginPath();
      ctx.ellipse(ring.x, WATERLINE + 4, r, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function drawWater(ctx, game) {
  const sky = skyFor(game);
  const grad = ctx.createLinearGradient(0, WATERLINE, 0, VIEW.height);
  grad.addColorStop(0, sky.water[0]);
  grad.addColorStop(1, sky.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATERLINE, VIEW.width, VIEW.height - WATERLINE);
  drawGlitterPath(ctx, game, sky);
  drawCaustics(ctx, game, sky);
  drawSpotScenery(ctx, game);
  drawDepthBands(ctx, game);
  drawUnderwaterFish(ctx, game);
  drawBaitAndPendingFish(ctx, game);
  // Surface waves.
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 8) {
    const y = WATERLINE + Math.sin(x * 0.03 + game.time * 2.4) * 2.4 + Math.sin(x * 0.008 - game.time * 1.1) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  drawSplashRings(ctx, game);
  if (game.weather.rain > 0) {
    ctx.strokeStyle = 'rgba(235, 250, 255, 0.55)';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 173 + Math.floor(game.time * 2) * 61) % VIEW.width;
      const r = 3 + ((game.time * 14 + i * 7) % 12);
      ctx.beginPath();
      ctx.ellipse(x, WATERLINE + 6 + (i % 4) * 7, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export { depthBandAt };
