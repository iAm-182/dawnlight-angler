// Sky for Dawnlight Angler: dawn, day, dusk and night over the harbor — sun and moon,
// stars, travelling clouds, distant birds, the harbor silhouette and its lighthouse.
// One clear job: everything above the waterline that is not the dock.

import { VIEW, WATERLINE } from './config.js';
import { lerp } from './random.js';
import { currentSpot, dayFraction, phaseAt } from './world.js';

const SKIES = {
  dawn: { top: '#3b4a7a', mid: '#c86b8a', low: '#ffb36b', sun: '#ffd98a', water: ['#2e6f8e', '#17455e'], glow: 0.9, night: 0 },
  day: { top: '#4fa8e0', mid: '#8fd0f2', low: '#dff4ff', sun: '#fff3b0', water: ['#2f9db8', '#16607e'], glow: 0.35, night: 0 },
  dusk: { top: '#2c2a55', mid: '#8a4a72', low: '#ff9a5c', sun: '#ffbe78', water: ['#275d7d', '#123a52'], glow: 1.0, night: 0.35 },
  night: { top: '#0a1230', mid: '#1d2c56', low: '#3d4a78', sun: '#e8eeff', water: ['#14334e', '#0a2036'], glow: 0.55, night: 1 },
};

export function skyFor(game) {
  // The wreck is fished by lantern light whatever the clock says.
  if (currentSpot(game).night) return { ...SKIES.night, key: 'night' };
  const { phase } = phaseAt(dayFraction(game));
  return { ...SKIES[phase.sky], key: phase.sky };
}

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

function drawStars(ctx, game, night) {
  if (night <= 0) return;
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 173 + 41) % VIEW.width;
    const y = ((i * 97 + 23) % 300) + 8;
    const twinkle = 0.55 + 0.45 * Math.sin(game.time * 1.7 + i * 2.3);
    ctx.fillStyle = `rgba(240, 246, 255, ${night * twinkle * 0.9})`;
    const r = i % 7 === 0 ? 2 : 1.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(ctx, game) {
  const mx = VIEW.width - 240;
  const my = 104;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 150);
  glow.addColorStop(0, 'rgba(210, 224, 255, 0.5)');
  glow.addColorStop(1, 'rgba(210, 224, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 160, my - 160, 320, 320);
  ctx.fillStyle = '#eef2ff';
  ctx.beginPath();
  ctx.arc(mx, my, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9d4ee';
  ctx.beginPath();
  ctx.arc(mx - 9, my - 6, 5.5, 0, Math.PI * 2);
  ctx.arc(mx + 8, my + 9, 4, 0, Math.PI * 2);
  ctx.arc(mx + 12, my - 11, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBirds(ctx, game, night) {
  if (night > 0.6) return;
  ctx.strokeStyle = `rgba(30, 44, 66, ${0.75 - night * 0.4})`;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const bx = ((i * 311 + game.time * (16 + i * 3)) % (VIEW.width + 160)) - 80;
    const by = 92 + (i % 3) * 30 + Math.sin(game.time * 0.9 + i * 1.7) * 6;
    const flap = Math.sin(game.time * 6 + i * 2.1) * 4.5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 3, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawHarborSilhouette(ctx, game, sky) {
  // Far shore: warehouse roofs, masts and a lighthouse, dark against the sky.
  const base = WATERLINE - 26;
  ctx.fillStyle = mixColor(sky.top, '#16283e', 0.72);
  ctx.fillRect(880, base - 34, 150, 34);
  ctx.beginPath();
  ctx.moveTo(872, base - 34);
  ctx.lineTo(955, base - 56);
  ctx.lineTo(1038, base - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(1046, base - 24, 96, 24);
  ctx.beginPath();
  ctx.moveTo(1040, base - 24);
  ctx.lineTo(1094, base - 40);
  ctx.lineTo(1148, base - 24);
  ctx.closePath();
  ctx.fill();
  // Masts with rigging.
  ctx.strokeStyle = mixColor(sky.top, '#101e30', 0.8);
  ctx.lineWidth = 2.4;
  for (const mx of [905, 985, 1075]) {
    ctx.beginPath();
    ctx.moveTo(mx, base);
    ctx.lineTo(mx, base - 78);
    ctx.moveTo(mx, base - 78);
    ctx.lineTo(mx - 26, base - 6);
    ctx.moveTo(mx, base - 78);
    ctx.lineTo(mx + 26, base - 6);
    ctx.stroke();
  }
  // Lighthouse on the point, lit as the light fails.
  const lx = 1196;
  ctx.fillStyle = mixColor(sky.top, '#1a2c44', 0.7);
  ctx.beginPath();
  ctx.moveTo(lx - 11, base + 4);
  ctx.lineTo(lx - 7, base - 62);
  ctx.lineTo(lx + 7, base - 62);
  ctx.lineTo(lx + 11, base + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 10, base - 74, 20, 12);
  if (sky.night > 0.15) {
    const beamAngle = Math.sin(game.time * 0.35) * 0.5;
    ctx.save();
    ctx.translate(lx, base - 68);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, -320, 0);
    beam.addColorStop(0, `rgba(255, 240, 190, ${0.4 * sky.night})`);
    beam.addColorStop(1, 'rgba(255, 240, 190, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-320, -34);
    ctx.lineTo(-320, 30);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffeeb8';
    ctx.beginPath();
    ctx.arc(lx, base - 68, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSky(ctx, game) {
  const sky = skyFor(game);
  const grad = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, WATERLINE);
  drawStars(ctx, game, sky.night);
  if (sky.key === 'night') {
    drawMoon(ctx, game);
  } else {
    // Sun with glow, travelling across the day.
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
  }
  // Clouds, dimmer and thinner after dark.
  ctx.fillStyle = sky.key === 'night' ? 'rgba(150, 168, 210, 0.28)' : 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 263 + game.time * (4 + game.weather.wind * 9)) % (VIEW.width + 240)) - 120;
    const cy = 118 + (i % 3) * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 58, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 42, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38, cy + 6, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBirds(ctx, game, sky.night);
  // Distant hills, then the harbor against them.
  ctx.fillStyle = mixColor(sky.top, '#2c4a5e', 0.55);
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, WATERLINE - 34 - Math.sin(x * 0.004 + 2) * 26 - Math.sin(x * 0.011) * 10);
  }
  ctx.lineTo(VIEW.width, WATERLINE);
  ctx.closePath();
  ctx.fill();
  drawHarborSilhouette(ctx, game, sky);
  // Rain.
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
