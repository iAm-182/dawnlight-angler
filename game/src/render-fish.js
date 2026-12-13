// Fish bodies for Dawnlight Angler: every species drawn from its own body plan —
// the pike's long toothed jaw, the mudwhisker's barbels, the eel's ribbon body,
// the koi's ember blotches, the darter's sail, the goby's glowing lantern.
// One clear job: draw a fish that looks like its species, above or below the surface.

import { clamp } from './random.js';

function bodyPath(ctx, species, length, h) {
  // The shared body outline; jaw shapes bend the head end of it per species.
  ctx.beginPath();
  ctx.moveTo(-length / 2, 0);
  ctx.quadraticCurveTo(-length * 0.1, -h * 0.62, length * 0.28, -h * 0.4);
  if (species.jaw === 'long') {
    // A pike's head runs out into a long flat jaw.
    ctx.quadraticCurveTo(length * 0.52, -h * 0.16, length * 0.62, -h * 0.05);
    ctx.quadraticCurveTo(length * 0.52, h * 0.06, length * 0.34, h * 0.2);
  } else if (species.jaw === 'pointed') {
    ctx.quadraticCurveTo(length * 0.5, -h * 0.18, length * 0.56, 0);
    ctx.quadraticCurveTo(length * 0.5, h * 0.18, length * 0.3, h * 0.34);
  } else {
    ctx.quadraticCurveTo(length / 2, -h * 0.12, length / 2, 0);
    ctx.quadraticCurveTo(length / 2, h * 0.16, length * 0.26, h * 0.42);
  }
  ctx.quadraticCurveTo(-length * 0.12, h * 0.6, -length / 2, 0);
  ctx.closePath();
}

function drawEelBody(ctx, species, length, h, colors, underwater, time) {
  // A ribbon eel is a chain of segments along a travelling sine wave, not a fish outline.
  const [main, dark, light] = colors;
  const segments = 16;
  for (let i = segments; i >= 0; i -= 1) {
    const t = i / segments;
    const x = -length / 2 + t * length;
    const y = Math.sin(t * 5.2 + (time || 0) * 4) * h * 0.32 * (1 - t * 0.4);
    const r = h * (0.16 + 0.3 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = underwater ? main : (i % 3 === 0 ? dark : main);
    ctx.fill();
    if (!underwater && i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(x, y - r * 0.3, r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = light;
      ctx.globalAlpha = 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // Head with a small eye at the front of the ribbon.
  const headY = Math.sin(5.2 + (time || 0) * 4) * h * 0.2;
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.arc(length / 2 - 4, headY - h * 0.12, Math.max(1.8, length * 0.028), 0, Math.PI * 2);
  ctx.fill();
}

function drawPattern(ctx, species, length, h, colors) {
  const [main, dark, light] = colors;
  ctx.save();
  bodyPath(ctx, species, length, h);
  ctx.clip();
  if (species.pattern === 'stripe') {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-length / 2, -h * 0.08, length, h * 0.16);
    ctx.globalAlpha = 1;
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
  } else if (species.pattern === 'blotch') {
    // Koi blotches: big irregular ember patches over a pale ground, never two alike.
    ctx.fillStyle = light;
    ctx.fillRect(-length / 2, -h / 2, length, h);
    ctx.fillStyle = dark;
    const blotches = [[-0.32, -0.08, 0.16], [-0.08, 0.14, 0.2], [0.16, -0.16, 0.15], [0.3, 0.1, 0.11], [-0.2, 0.2, 0.1]];
    for (const [bx, by, br] of blotches) {
      ctx.beginPath();
      ctx.ellipse(bx * length, by * h, br * length, br * length * 0.62, bx * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse((bx + 0.07) * length, (by - 0.12) * h, br * length * 0.55, br * length * 0.4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = main;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-length / 2, -h / 2, length, h * 0.3);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(-length * 0.3 + i * length * 0.15, 0, 2.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 0.35;
    ctx.fillRect(-length / 2, -h * 0.05, length, h * 0.1);
    ctx.globalAlpha = 1;
  } else if (species.pattern === 'sail') {
    ctx.fillStyle = dark;
    ctx.globalAlpha = 0.4;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * length * 0.17, 0, length * 0.035, h * 0.4, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawLanternLure(ctx, length, h, time) {
  // The goby's stalk and glowing lantern, bobbing ahead of its mouth.
  const sway = Math.sin((time || 0) * 2.4) * 3;
  ctx.strokeStyle = 'rgba(60,44,20,0.9)';
  ctx.lineWidth = Math.max(1.4, length * 0.02);
  ctx.beginPath();
  ctx.moveTo(length * 0.3, -h * 0.34);
  ctx.quadraticCurveTo(length * 0.42, -h * 0.62, length * 0.52 + sway, -h * 0.5);
  ctx.stroke();
  const lx = length * 0.52 + sway;
  const ly = -h * 0.5;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, length * 0.3);
  glow.addColorStop(0, 'rgba(255, 230, 150, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 205, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 205, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, length * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(lx, ly, Math.max(2.4, length * 0.045), 0, Math.PI * 2);
  ctx.fill();
}

export function drawFishBody(ctx, species, x, y, length, dir, opts = {}) {
  const h = length / species.body;
  const [main, dark, light] = species.colors;
  const underwater = Boolean(opts.underwater);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.angle) ctx.rotate(opts.angle);
  if (underwater) ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 0.82;

  if (species.jaw === 'eel') {
    drawEelBody(ctx, species, length, h, species.colors, underwater, opts.time);
    ctx.restore();
    return;
  }

  // Tail: forked wide for the moonfin, a flowing fan for the koi.
  const tailW = length * 0.17 * species.tail + 5;
  ctx.beginPath();
  ctx.moveTo(-length / 2 + 4, 0);
  ctx.lineTo(-length / 2 - tailW, -h * 0.58);
  ctx.quadraticCurveTo(-length / 2 - tailW * 0.35, 0, -length / 2 - tailW, h * 0.58);
  ctx.closePath();
  ctx.fillStyle = species.pattern === 'blotch' ? light : dark;
  ctx.globalAlpha *= 0.92;
  ctx.fill();
  ctx.globalAlpha = underwater ? (opts.alpha !== undefined ? opts.alpha : 0.82) : 1;

  // Body with a top-to-belly gradient in the species' own colours.
  bodyPath(ctx, species, length, h);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.45, main);
  grad.addColorStop(1, light);
  ctx.fillStyle = grad;
  ctx.fill();

  // Dorsal fin: a sail on the darter, a crest on the bramblefish, low on the rest.
  ctx.beginPath();
  ctx.moveTo(-length * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(length * 0.0, -h * (0.4 + species.fin * 0.62), length * 0.2, -h * 0.34);
  ctx.closePath();
  ctx.fillStyle = dark;
  ctx.globalAlpha *= 0.88;
  ctx.fill();
  ctx.globalAlpha = underwater ? (opts.alpha !== undefined ? opts.alpha : 0.82) : 1;
  if (species.pattern === 'sail') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-length * 0.16 + i * length * 0.1, -h * 0.42);
      ctx.lineTo(-length * 0.1 + i * length * 0.1, -h * (0.42 + species.fin * 0.5));
      ctx.stroke();
    }
  }
  // Pectoral fin.
  ctx.beginPath();
  ctx.ellipse(length * 0.16, h * 0.22, length * 0.1, h * 0.14, 0.6, 0, Math.PI * 2);
  ctx.fillStyle = dark;
  ctx.fill();

  drawPattern(ctx, species, length, h, species.colors);

  // The pike's teeth: small pale ticks along the long jaw.
  if (species.jaw === 'long') {
    ctx.fillStyle = '#f4f8e8';
    for (let i = 0; i < 5; i += 1) {
      const tx = length * (0.4 + i * 0.045);
      ctx.beginPath();
      ctx.moveTo(tx, -h * 0.03);
      ctx.lineTo(tx + 2.4, h * 0.09);
      ctx.lineTo(tx + 4.6, -h * 0.02);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Whiskers: the mudwhisker's barbels sweep back, the koi's are short and neat.
  if (species.whiskers) {
    ctx.strokeStyle = species.id === 'koi' ? 'rgba(120,40,20,0.85)' : 'rgba(40,32,18,0.9)';
    ctx.lineWidth = Math.max(1.2, length * 0.018);
    const reach = species.id === 'koi' ? 0.1 : 0.3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(length * 0.46, side * h * 0.1);
      ctx.quadraticCurveTo(length * (0.46 + reach * 0.6), side * h * 0.26, length * (0.46 + reach), side * h * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(length * 0.44, side * h * 0.16);
      ctx.quadraticCurveTo(length * (0.44 + reach * 0.5), side * h * 0.38, length * (0.44 + reach * 0.85), side * h * 0.34);
      ctx.stroke();
    }
  }
  if (species.pattern === 'lantern') drawLanternLure(ctx, length, h, opts.time);

  // Gill and eye.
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

  if (underwater) {
    // A wash of water colour over the whole fish: present, coloured, but submerged.
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#1d5f7d';
    bodyPath(ctx, species, length, h);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// A small species glyph for depth-band telegraphs and panels.
export function drawFishGlyph(ctx, species, x, y, length) {
  drawFishBody(ctx, species, x, y, clamp(length, 18, 90), 1, {});
}
