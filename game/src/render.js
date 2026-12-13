// Drawing Dawnlight Angler: sky and weather, water, fish bodies shaped per species, the angler
// and bending rod, the HUD, and the catch card, log and shop panels. Canvas 2D only, no assets.

import { BAITS, CREEL_UPGRADES, DOCK_X, FIGHT, GOAL_COINS, PHASES, RODS, SPECIES, SPOTS, VIEW, WATERLINE } from './config.js';
import { clamp, lerp } from './random.js';
import { MODE, creelSlots, currentBait, currentRod, currentSpot, dayFraction, phaseAt } from './world.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

const SKIES = {
  dawn: { top: '#3b4a7a', mid: '#c86b8a', low: '#ffb36b', sun: '#ffd98a', sunY: 0.72, water: ['#2e6f8e', '#17455e'], glow: 0.9 },
  day: { top: '#4fa8e0', mid: '#8fd0f2', low: '#dff4ff', sun: '#fff3b0', sunY: 0.2, water: ['#2f9db8', '#16607e'], glow: 0.35 },
  dusk: { top: '#2c2a55', mid: '#8a4a72', low: '#ff9a5c', sun: '#ffbe78', sunY: 0.8, water: ['#275d7d', '#123a52'], glow: 1.0 },
};

function skyFor(game) {
  const f = dayFraction(game);
  if (f < 0.2) return { ...SKIES.dawn, t: f / 0.2 };
  if (f > 0.82) return { ...SKIES.dusk, t: (f - 0.82) / 0.18 };
  return { ...SKIES.day, t: 0.5 };
}

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

export function drawFishBody(ctx, species, x, y, length, dir, opts = {}) {
  const h = length / species.body;
  const [main, dark, light] = species.colors;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.shadow) {
    ctx.fillStyle = 'rgba(8, 34, 48, 0.55)';
  }
  // Tail
  const tailW = length * 0.17 * species.tail + 5;
  ctx.beginPath();
  ctx.moveTo(-length / 2 + 4, 0);
  ctx.lineTo(-length / 2 - tailW, -h * 0.55);
  ctx.quadraticCurveTo(-length / 2 - tailW * 0.4, 0, -length / 2 - tailW, h * 0.55);
  ctx.closePath();
  ctx.fillStyle = opts.shadow ? ctx.fillStyle : dark;
  ctx.fill();
  // Body
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.quadraticCurveTo(-length * 0.1, -h * 0.62, length * 0.28, -h * 0.4);
  ctx.quadraticCurveTo(length / 2, -h * 0.12, length / 2, 0);
  ctx.quadraticCurveTo(length / 2, h * 0.16, length * 0.26, h * 0.42);
  ctx.quadraticCurveTo(-length * 0.12, h * 0.6, -length / 2, 0);
  ctx.closePath();
  if (!opts.shadow) {
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, dark);
    grad.addColorStop(0.45, main);
    grad.addColorStop(1, light);
    ctx.fillStyle = grad;
  }
  ctx.fill();
  if (!opts.shadow) {
    // Dorsal fin
    ctx.beginPath();
    ctx.moveTo(-length * 0.18, -h * 0.42);
    ctx.quadraticCurveTo(length * 0.02, -h * (0.42 + species.fin * 0.55), length * 0.2, -h * 0.36);
    ctx.closePath();
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Pectoral fin
    ctx.beginPath();
    ctx.ellipse(length * 0.16, h * 0.22, length * 0.1, h * 0.14, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = dark;
    ctx.fill();
    // Pattern
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-length / 2, 0);
    ctx.quadraticCurveTo(-length * 0.1, -h * 0.62, length * 0.28, -h * 0.4);
    ctx.quadraticCurveTo(length / 2, -h * 0.12, length / 2, 0);
    ctx.quadraticCurveTo(length / 2, h * 0.16, length * 0.26, h * 0.42);
    ctx.quadraticCurveTo(-length * 0.12, h * 0.6, -length / 2, 0);
    ctx.closePath();
    ctx.clip();
    if (species.pattern === 'stripe') {
      ctx.fillStyle = light;
      ctx.fillRect(-length / 2, -h * 0.08, length, h * 0.16);
    } else if (species.pattern === 'band') {
      ctx.fillStyle = dark;
      ctx.globalAlpha = 0.55;
      for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * length * 0.18 - 3, -h / 2, 7, h);
      ctx.globalAlpha = 1;
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = dark;
      ctx.globalAlpha = 0.5;
      const spots = [[-0.3, -0.1], [-0.12, 0.12], [0.02, -0.18], [0.14, 0.05], [-0.22, 0.2], [0.24, -0.08]];
      for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(sx * length, sy * h, length * 0.045 + 1.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else if (species.pattern === 'glow') {
      ctx.fillStyle = light;
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(-length * 0.3 + i * length * 0.15, 0, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // Gill and eye
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(length * 0.3, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10202e';
    ctx.beginPath();
    ctx.arc(length * 0.38, -h * 0.1, Math.max(2, length * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(length * 0.39, -h * 0.13, Math.max(0.8, length * 0.013), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSky(ctx, game) {
  const sky = skyFor(game);
  const grad = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, WATERLINE);
  // Sun with glow, travelling across the day
  const sunX = lerp(180, VIEW.width - 180, dayFraction(game));
  const sunY = lerp(WATERLINE - 60, 70, Math.sin(dayFraction(game) * Math.PI));
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 230, 160, 0.85)');
  glow.addColorStop(1, 'rgba(255, 230, 160, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + game.time * (4 + game.weather.wind * 9)) % (VIEW.width + 240)) - 120;
    const cy = 118 + (i % 3) * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 42, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38, cy + 6, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills
  ctx.fillStyle = mixColor(sky.top, '#2c4a5e', 0.55);
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, WATERLINE - 34 - Math.sin(x * 0.004 + 2) * 26 - Math.sin(x * 0.011) * 10);
  }
  ctx.lineTo(VIEW.width, WATERLINE);
  ctx.closePath();
  ctx.fill();
  // Rain
  if (game.weather.rain > 0) {
    ctx.strokeStyle = 'rgba(220, 240, 255, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const drops = Math.floor(90 * game.weather.rain);
    for (let i = 0; i < drops; i += 1) {
      const x = (i * 149 + game.time * 260) % VIEW.width;
      const y = (i * 97 + game.time * 520) % WATERLINE;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 13);
    }
    ctx.stroke();
  }
}

function drawWater(ctx, game) {
  const sky = skyFor(game);
  const grad = ctx.createLinearGradient(0, WATERLINE, 0, VIEW.height);
  grad.addColorStop(0, sky.water[0]);
  grad.addColorStop(1, sky.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATERLINE, VIEW.width, VIEW.height - WATERLINE);
  // Sun glitter path: short broken dashes, wider and fainter with depth
  const sunX = lerp(180, VIEW.width - 180, dayFraction(game));
  for (let i = 0; i < 30; i += 1) {
    const y = WATERLINE + 10 + i * 8;
    const spread = 30 + i * 6;
    ctx.fillStyle = `rgba(255, 235, 170, ${0.16 - i * 0.003})`;
    for (let j = 0; j < 3; j += 1) {
      const w = 12 + ((i * 7 + j * 13) % 22);
      const x = sunX + Math.sin(game.time * 1.6 + i * 2.3 + j * 4.1) * spread * 0.5 - w / 2;
      ctx.fillRect(x, y, w, 2.4);
    }
  }
  // Underwater fish shadows
  for (const shadow of game.shadows) {
    drawFishBody(ctx, shadow.species, shadow.x, shadow.y + Math.sin(shadow.wobble) * 3, shadow.size, shadow.dir, { shadow: true });
  }
  // Surface waves
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 8) {
    const y = WATERLINE + Math.sin(x * 0.03 + game.time * 2.4) * 2.4 + Math.sin(x * 0.008 - game.time * 1.1) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Reeds and rocks per spot scenery
  const spot = currentSpot(game);
  if (spot.scenery === 'marsh') {
    // Reed clumps at the edges and one mid-water island, never a fence across the cast lane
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
  }
  // Rain rings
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

function drawDockAndAngler(ctx, game) {
  const tension = game.fight ? game.fight.tension : game.charging ? game.castPower * 30 : 8;
  const bend = clamp(tension / 100, 0, 1);
  // Dock planks
  ctx.fillStyle = '#7a5a3d';
  ctx.fillRect(0, WATERLINE - 6, DOCK_X + 120, 12);
  ctx.fillStyle = '#5f452d';
  for (let x = 8; x < DOCK_X + 116; x += 34) ctx.fillRect(x, WATERLINE - 6, 3, 12);
  ctx.fillStyle = '#4e3a26';
  ctx.fillRect(30, WATERLINE + 4, 14, 66);
  ctx.fillRect(DOCK_X + 86, WATERLINE + 4, 14, 66);
  // Lantern post
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(26, WATERLINE - 118, 7, 114);
  const lit = dayFraction(game) < 0.18 || dayFraction(game) > 0.8;
  ctx.fillStyle = lit ? '#ffd98a' : '#8a97a3';
  ctx.beginPath();
  ctx.arc(30, WATERLINE - 126, 9, 0, Math.PI * 2);
  ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(30, WATERLINE - 126, 2, 30, WATERLINE - 126, 70);
    glow.addColorStop(0, 'rgba(255, 217, 138, 0.5)');
    glow.addColorStop(1, 'rgba(255, 217, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-40, WATERLINE - 196, 140, 140);
  }
  // Angler: boots, coat, hat, arm holding the rod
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
  // Rod: a curve that bends harder as tension climbs
  const handX = ax + 36;
  const handY = ay - 64 + bend * 8;
  const tipX = handX + 168 - bend * 46;
  const tipY = handY - 128 + bend * 66;
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(handX - 14, handY + 10);
  ctx.quadraticCurveTo(handX + 92, handY - 84 + bend * 30, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.arc(handX + 4, handY + 6, 6, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY };
}

function drawLineAndBobber(ctx, game, tip) {
  ctx.strokeStyle = 'rgba(245, 250, 255, 0.9)';
  ctx.lineWidth = 1.7;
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
    const sag = game.fight ? 4 : 34;
    ctx.quadraticCurveTo((tip.tipX + bob.x) / 2, Math.max(tip.tipY, by) + sag, bob.x, by);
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
    // Bobber: red top, white base, tip flag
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
    const leapY = fight.leap > 0 ? Math.sin(fight.leap * Math.PI) * 58 : 0;
    const fy = fight.leap > 0 ? WATERLINE - 8 - leapY : fight.fishY;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + fight.fishX) / 2, Math.min(tip.tipY, fy) + 10, fight.fishX, fy);
    ctx.stroke();
    const size = 54 + fight.kg * 26;
    drawFishBody(ctx, fight.species, fight.fishX, fy, size, fight.runDir > 0 ? 1 : -1, {
      angle: fight.leap > 0 ? -0.5 + fight.leap * 0.9 : Math.sin(game.time * 3) * 0.08,
      shadow: fight.leap <= 0,
    });
    if (fight.leap > 0) drawFishBody(ctx, fight.species, fight.fishX, fy, size, fight.runDir > 0 ? 1 : -1, { angle: -0.5 + fight.leap * 0.9 });
  }
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(16, 34, 50, 0.92)';
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(title, x + 18, y + 32);
  }
}

function drawHud(ctx, game) {
  const { phase } = phaseAt(dayFraction(game));
  const spot = currentSpot(game);
  ctx.fillStyle = 'rgba(10, 26, 40, 0.88)';
  ctx.beginPath();
  ctx.roundRect(14, 12, VIEW.width - 28, 58, 12);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = `900 25px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('DAWNLIGHT ANGLER', 28, 38);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${spot.name} · ${game.weather.name}`, 28, 60);
  // Day clock arc
  const cx = 430;
  const cy = 41;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffb36b';
  ctx.beginPath();
  ctx.arc(cx, cy, 17, Math.PI, Math.PI + dayFraction(game) * Math.PI);
  ctx.stroke();
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Day ${game.day} · ${phase.name}`, 458, 48);
  // Coins, creel, bait, rod
  const creelKg = game.creel.reduce((s, f) => s + f.kg, 0);
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`◉ ${game.coins} coins`, 700, 38);
  ctx.fillStyle = '#cfeeff';
  ctx.font = `700 16px ${FONT}`;
  ctx.fillText(`Creel ${game.creel.length}/${creelSlots(game)} fish · ${creelKg.toFixed(2)} kg · worth ${game.creel.reduce((s, f) => s + f.value, 0)}`, 700, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 16px ${FONT}`;
  const bait = currentBait(game);
  ctx.fillText(`${currentRod(game).name}`, 1010, 38);
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(bait.id === 'crumb' ? `${bait.name} · endless` : `${bait.name} · ${game.baitLeft} casts`, 1010, 60);
  // Goal progress
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(28, 76, 300, 7);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(28, 76, 300 * clamp(game.lifetimeCoins / GOAL_COINS, 0, 1), 7);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Harbor Master goal: ${game.lifetimeCoins} / ${GOAL_COINS} lifetime coins`, 28, 97);
}

function drawFightMeter(ctx, game) {
  if (!game.fight) return;
  const fight = game.fight;
  const rod = currentRod(game);
  const greenLow = FIGHT.greenLow - (rod.control - 1) * 14;
  const greenHigh = FIGHT.greenHigh + (rod.control - 1) * 14;
  const x = VIEW.width - 108;
  const y = 120;
  const h = 380;
  const w = 34;
  panel(ctx, x - 58, y - 46, w + 116, h + 142, '');
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TENSION', x + w / 2, y - 18);
  // Track: red top, green band, blue slack
  const yOf = (t) => y + h - (t / 100) * h;
  ctx.fillStyle = '#7db8d9';
  ctx.fillRect(x, yOf(greenLow), w, y + h - yOf(greenLow));
  ctx.fillStyle = '#57c96b';
  ctx.fillRect(x, yOf(greenHigh), w, yOf(greenLow) - yOf(greenHigh));
  ctx.fillStyle = '#e63946';
  ctx.fillRect(x, y, w, yOf(greenHigh) - y);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 4, yOf(fight.tension) - 3, w + 8, 6);
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(fight.tension)}`, x + w / 2, yOf(fight.tension) - 10);
  // Fish stamina + line progress
  ctx.textAlign = 'center';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${fight.species.name}`, x + w / 2, y + h + 26);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x - 46, y + h + 34, w + 92, 9);
  ctx.fillStyle = '#ff9a5c';
  ctx.fillRect(x - 46, y + h + 34, (w + 92) * clamp(fight.stamina / fight.maxStamina, 0, 1), 9);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x - 46, y + h + 48, w + 92, 9);
  ctx.fillStyle = '#57c96b';
  ctx.fillRect(x - 46, y + h + 48, (w + 92) * fight.line, 9);
  if (fight.surgeWarn > 0) {
    ctx.font = `900 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('SURGE!', x + w / 2, y - 58);
  }
  ctx.font = `700 13.5px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('HOLD to reel', x + w / 2, y + h + 68);
  ctx.fillText('ease off in red', x + w / 2, y + h + 84);
}

function drawAimHint(ctx, game) {
  if (game.mode === MODE.AIM) {
    ctx.textAlign = 'center';
    ctx.font = `800 21px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(15,35,55,0.75)';
    ctx.lineWidth = 5;
    const text = game.charging ? 'Release to cast — farther reaches deeper water' : 'Hold mouse / Space to charge the cast';
    ctx.strokeText(text, VIEW.width / 2 + 120, WATERLINE - 196);
    ctx.fillText(text, VIEW.width / 2 + 120, WATERLINE - 196);
    if (game.charging) {
      const x = VIEW.width / 2 - 40;
      const y = WATERLINE - 176;
      ctx.fillStyle = 'rgba(10,26,40,0.75)';
      ctx.beginPath();
      ctx.roundRect(x, y, 320, 22, 11);
      ctx.fill();
      const grad = ctx.createLinearGradient(x, 0, x + 320, 0);
      grad.addColorStop(0, '#57c96b');
      grad.addColorStop(0.6, '#ffd94d');
      grad.addColorStop(1, '#e63946');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, 314 * game.castPower, 16, 8);
      ctx.fill();
      const rod = currentRod(game);
      const targetX = DOCK_X + 90 + rod.reach * (0.18 + game.castPower * 0.82);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(targetX, WATERLINE - 26);
      ctx.lineTo(targetX, WATERLINE + 26);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (game.messageTimer > 0 && game.message) {
    ctx.font = `800 20px ${FONT}`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(game.message).width + 36;
    ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
    ctx.beginPath();
    ctx.roundRect(VIEW.width / 2 - w / 2, VIEW.height - 58, w, 38, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(game.message, VIEW.width / 2, VIEW.height - 33);
  }
}

function starsFor(species) {
  if (species.rarity <= 1) return '★★★★★ LEGENDARY';
  if (species.rarity <= 2.5) return '★★★★ RARE';
  if (species.rarity <= 5) return '★★★ UNCOMMON';
  if (species.rarity <= 10) return '★★ FINE';
  return '★ COMMON';
}

function drawCatchCard(ctx, game) {
  const caught = game.lastCatch;
  if (!caught) return;
  ctx.fillStyle = 'rgba(6, 18, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 330;
  const y = 120;
  const w = 620;
  const h = 440;
  panel(ctx, x, y, w, h, 'CAUGHT!');
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(caught.species.name, x + w / 2, y + 84);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(starsFor(caught.species), x + w / 2, y + 112);
  // The fish, big and proud, over a water disc
  ctx.fillStyle = 'rgba(47, 157, 184, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 208, 230, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFishBody(ctx, caught.species, x + w / 2, y + 204, 300, 1, { angle: Math.sin(game.time * 2) * 0.04 });
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${caught.kg.toFixed(2)} kg   ·   worth ${caught.value} coins`, x + w / 2, y + 322);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  const record = game.records[caught.species.id];
  ctx.fillText(caught.newRecord ? `New personal record for ${caught.species.name}!` : `Your best ${caught.species.name}: ${record ? record.toFixed(2) : '—'} kg`, x + w / 2, y + 352);
  ctx.fillText(caught.released ? 'Creel full — released with thanks.' : `Creel: ${game.creel.length}/${creelSlots(game)} · total worth ${game.creel.reduce((s, f) => s + f.value, 0)} coins`, x + w / 2, y + 380);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Click / Space to keep fishing', x + w / 2, y + 416);
  drawLogPanel(ctx, game, 968, 120, 292, 440);
}

function drawLogPanel(ctx, game, x, y, w, h) {
  panel(ctx, x, y, w, h, "Today's catch log");
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  const todays = game.log.filter((f) => f.day === game.day);
  let ly = y + 64;
  if (todays.length === 0) {
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('Nothing yet — the day is young.', x + 18, ly);
  }
  for (const fish of todays.slice(0, 9)) {
    drawFishBody(ctx, fish.species, x + 44, ly - 5, 52, 1, {});
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fish.species.name, x + 84, ly);
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'right';
    ctx.fillText(`${fish.kg.toFixed(2)}kg · ${fish.value}◉`, x + w - 16, ly);
    ctx.textAlign = 'left';
    ly += 34;
  }
  const total = todays.reduce((s, f) => s + f.value, 0);
  ctx.strokeStyle = 'rgba(255,217,138,0.6)';
  ctx.beginPath();
  ctx.moveTo(x + 16, y + h - 64);
  ctx.lineTo(x + w - 16, y + h - 64);
  ctx.stroke();
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Day's worth so far: ${total} coins`, x + 18, y + h - 34);
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(`${game.totalCaught} caught · ${game.escaped} escaped · ${game.snapped} snapped`, x + 18, y + h - 14);
}

function shopRow(ctx, x, y, w, title, detail, right, accent) {
  ctx.fillStyle = accent ? 'rgba(255, 217, 138, 0.16)' : 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 38, 9);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, x + 14, y + 17);
  ctx.font = `600 12.5px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(detail, x + 14, y + 32);
  ctx.textAlign = 'right';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(right, x + w - 14, y + 24);
  ctx.textAlign = 'left';
}

function shopHeader(ctx, x, y, text) {
  ctx.textAlign = 'left';
  ctx.font = `900 17px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(text, x, y);
}

export function drawShop(ctx, game) {
  ctx.fillStyle = 'rgba(6, 18, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = 90;
  const y = 86;
  const w = 1100;
  const h = 556;
  panel(ctx, x, y, w, h, '');
  const summary = game.daySummary;
  ctx.textAlign = 'left';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(summary ? `Day ${summary.day} sold — the harbor shop` : 'The harbor shop', x + 24, y + 40);
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  if (summary) ctx.fillText(`Sold ${summary.count} fish · ${summary.weight.toFixed(2)} kg · +${summary.sold} coins`, x + 24, y + 70);
  ctx.fillStyle = '#ffd94d';
  ctx.textAlign = 'right';
  ctx.fillText(`◉ ${game.coins} coins`, x + w - 24, y + 40);
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(`Lifetime ${game.lifetimeCoins} / ${GOAL_COINS} — ${game.lifetimeCoins >= GOAL_COINS ? 'Harbor Master! Keep fishing for records.' : 'reach it to become Harbor Master.'}`, x + 24, y + 94);

  const colW = 520;
  const rowStep = 43;
  let ly = y + 116;
  shopHeader(ctx, x + 24, ly, 'RODS — reach deeper, hold tension');
  ly += 8;
  RODS.forEach((rod, i) => {
    ly += rowStep;
    shopRow(ctx, x + 24, ly - 36, colW, `${i + 1}. ${rod.name}${game.rodIndex === i ? '  ✓ equipped' : ''}`, rod.note, game.ownedRods[i] ? (game.rodIndex === i ? '—' : 'equip') : `${rod.price} ◉`, game.rodIndex === i);
  });
  ly += 26;
  shopHeader(ctx, x + 24, ly, 'BAIT — bite rate and rare fish');
  ly += 8;
  BAITS.forEach((bait, i) => {
    ly += rowStep;
    shopRow(ctx, x + 24, ly - 36, colW, `${i + 5}. ${bait.name}${game.baitIndex === i ? '  ✓' : ''}`, bait.note, bait.price === 0 ? 'free' : `${bait.price} ◉ / ${bait.pack}`, game.baitIndex === i);
  });

  let ry = y + 116;
  shopHeader(ctx, x + 580, ry, 'SPOTS — where tomorrow happens');
  ry += 8;
  SPOTS.forEach((spot, i) => {
    ry += rowStep;
    shopRow(ctx, x + 580, ry - 36, colW, `${'QWE'[i]}. ${spot.name}${game.spotIndex === i ? '  ✓ tomorrow' : ''}`, spot.note, game.ownedSpots[i] ? (game.spotIndex === i ? '—' : 'choose') : `${spot.price} ◉`, game.spotIndex === i);
  });
  ry += 26;
  shopHeader(ctx, x + 580, ry, 'CREEL — fish kept per day');
  ry += 8;
  CREEL_UPGRADES.forEach((creel, i) => {
    ry += rowStep;
    shopRow(ctx, x + 580, ry - 36, colW, `${'ASD'[i]}. ${creel.name} · ${creel.slots} fish`, i <= game.creelIndex ? 'Owned.' : 'More room for a big day.', i <= game.creelIndex ? '✓' : `${creel.price} ◉`, game.creelIndex === i);
  });
  ry += 28;
  shopHeader(ctx, x + 580, ry, 'Species records');
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  const known = SPECIES.filter((s) => game.records[s.id]);
  if (known.length === 0) ctx.fillText('No records yet — catch something!', x + 580, ry + 20);
  known.sort((a, b) => game.records[b.id] - game.records[a.id]).slice(0, 4).forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawFishBody(ctx, s, x + 604 + col * 262, ry + 22 + row * 26, 40, 1, {});
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${s.name} ${game.records[s.id].toFixed(2)}kg`, x + 632 + col * 262, ry + 27 + row * 26);
  });
  ctx.font = `900 20px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER to start the next day', x + w / 2, y + h - 20);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 18, 30, 0.35)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 72px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(20,50,80,0.8)';
  ctx.lineWidth = 10;
  ctx.strokeText('DAWNLIGHT ANGLER', VIEW.width / 2, 190);
  ctx.fillText('DAWNLIGHT ANGLER', VIEW.width / 2, 190);
  ctx.font = `800 23px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Cast far. Read the bite. Hold the green band.', VIEW.width / 2, 232);
  panel(ctx, VIEW.width / 2 - 330, 262, 660, 250, '');
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const lines = [
    'Hold mouse / Space to charge a cast, release to throw.',
    'Farther casts reach deeper water and heavier fish.',
    'Wait for the BIG dip and splash — nibbles are traps.',
    'Reel to keep tension in the green; ease off in the red.',
    'Sell the day’s catch, buy gear, unlock new spots.',
    `Earn ${GOAL_COINS} lifetime coins to become Harbor Master.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 306 + i * 32));
  ctx.font = `900 26px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Click or press ENTER to fish', VIEW.width / 2, 560);
}

export function drawScene(ctx, game) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, game);
  drawWater(ctx, game);
  const tip = drawDockAndAngler(ctx, game);
  drawLineAndBobber(ctx, game, tip);
  // Particles
  for (const p of game.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, game);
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

export { PHASES, SPOTS };
