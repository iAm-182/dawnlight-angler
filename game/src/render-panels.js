// Panels for Dawnlight Angler: the HUD with its quest strip, the mini catch log that
// rides along during play, the tension meter with its pattern tell, the catch card,
// the full catch log, the harbor shop with its quest board, and the title screen.
// One clear job: every interface surface, kept at the edges and out of the water.

import { BAITS, BOSS, CREEL_UPGRADES, DEPTH_BANDS, DOCK_X, FIGHT, FIGHT_TELLS, GOAL_COINS, RODS, SPECIES, SPOTS, VIEW, WATERLINE } from './config.js';
import { clamp } from './random.js';
import { MODE, almanacSummary, castTarget, creelSlots, currentBait, currentRod, currentSpot, dayFraction, phaseAt } from './world.js';
import { drawFishBody, drawFishGlyph } from './render-fish.js';
import { questLabel, questProgressText, questShortLabel, questsDoneCount, previewTomorrowQuests } from './quests.js';

const FONT = '"Segoe UI", "Trebuchet MS", Verdana, sans-serif';

export function panel(ctx, x, y, w, h, title) {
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

export function drawHud(ctx, game) {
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
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#9fd8ef';
  ctx.fillText(`front in ${Math.max(0, Math.ceil(game.frontTimer))}s: ${game.nextWeather.name} · bites ×${game.nextWeather.bite.toFixed(2)}`, 458, 66);
  // Day clock arc.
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
  // Coins, creel, bait, rod.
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
  // Goal progress and catch streak.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(28, 76, 300, 7);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(28, 76, 300 * clamp(game.lifetimeCoins / GOAL_COINS, 0, 1), 7);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Harbor Master goal: ${game.lifetimeCoins} / ${GOAL_COINS} lifetime coins`, 28, 97);
  if (game.streak >= 2) {
    ctx.font = `900 16px ${FONT}`;
    ctx.fillStyle = '#ff9a5c';
    ctx.fillText(`STREAK ×${game.streak} — next fish +${Math.min(game.streak, 5) * 8}%`, 350, 97);
  }
  drawQuestStrip(ctx, game);
}

function drawQuestStrip(ctx, game) {
  // Today's three quests as compact progress chips under the HUD bar.
  if (game.mode === MODE.TITLE || game.mode === MODE.SHOP) return;
  const x = 14;
  const y = 106;
  const w = 470;
  const h = 78;
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`TODAY'S QUESTS · ${questsDoneCount(game)}/3 DONE`, x + 12, y + 20);
  game.quests.forEach((quest, i) => {
    const qy = y + 40 + i * 17;
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillStyle = quest.complete ? '#8fe3a0' : '#ffffff';
    ctx.fillText(`${quest.complete ? '✓' : '○'} ${questLabel(quest)}`, x + 12, qy);
    ctx.textAlign = 'right';
    ctx.fillStyle = quest.complete ? '#8fe3a0' : '#ffd94d';
    ctx.fillText(questProgressText(quest), x + w - 12, qy);
    ctx.textAlign = 'left';
  });
}

export function drawMiniLog(ctx, game) {
  // The last catches and the day's worth, riding at the dock edge during play.
  if (game.mode === MODE.TITLE || game.mode === MODE.SHOP || game.mode === MODE.CAUGHT) return;
  const x = 14;
  const y = VIEW.height - 152;
  const w = 330;
  const h = 138;
  ctx.fillStyle = 'rgba(10, 26, 40, 0.82)';
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.font = `900 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  const todays = game.log.filter((f) => f.day === game.day);
  ctx.fillText(`CATCH LOG · DAY ${game.day}`, x + 12, y + 22);
  if (todays.length === 0) {
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('Nothing yet — the day is young.', x + 12, y + 46);
  }
  todays.slice(0, 3).forEach((fish, i) => {
    const ly = y + 48 + i * 26;
    drawFishGlyph(ctx, fish.species, x + 34, ly - 5, 44);
    ctx.font = `700 13.5px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fish.species.name, x + 64, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`${fish.kg.toFixed(2)}kg · ${fish.value}◉`, x + w - 12, ly);
    ctx.textAlign = 'left';
  });
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + h - 26);
  ctx.lineTo(x + w - 12, y + h - 26);
  ctx.stroke();
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Day's worth so far: ${todays.reduce((s, f) => s + f.value, 0)} coins · creel ${game.creel.length}/${creelSlots(game)}`, x + 12, y + h - 9);
}

export function tensionColor(tension) {
  // The line itself reports tension: pale when slack, green in the band, red at the edge.
  if (tension >= 88) return '#ff5a4d';
  if (tension >= 74) return '#ffd94d';
  if (tension >= 38) return '#7fe08a';
  return 'rgba(245, 250, 255, 0.9)';
}

export function drawFightMeter(ctx, game) {
  if (!game.fight) return;
  const fight = game.fight;
  const rod = currentRod(game);
  const greenLow = FIGHT.greenLow - (rod.control - 1) * 14;
  const greenHigh = FIGHT.greenHigh + (rod.control - 1) * 14;
  const x = VIEW.width - 108;
  const y = 120;
  const h = 380;
  const w = 34;
  panel(ctx, x - 58, y - 74, w + 116, h + 170, '');
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TENSION', x + w / 2, y - 20);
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
  ctx.font = `800 15px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`${fight.species.name}`, x + w / 2, y + h + 26);
  if (fight.boss) {
    // Boss phase pips: three phases, lit as each one falls.
    ctx.font = `900 13px ${FONT}`;
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText(BOSS.phases[fight.bossPhase].shout, x + w / 2, y + h + 100);
    for (let i = 0; i < BOSS.phases.length; i += 1) {
      ctx.fillStyle = i <= fight.bossPhase ? '#ff8a7a' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(x + w / 2 - 22 + i * 22, y + h + 112, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x - 46, y + h + 34, w + 92, 9);
  ctx.fillStyle = '#ff9a5c';
  ctx.fillRect(x - 46, y + h + 34, (w + 92) * clamp(fight.stamina / fight.maxStamina, 0, 1), 9);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x - 46, y + h + 48, w + 92, 9);
  ctx.fillStyle = '#57c96b';
  ctx.fillRect(x - 46, y + h + 48, (w + 92) * fight.line, 9);
  // The pattern tell: shouted during the telegraph, advice while the move runs.
  const tell = FIGHT_TELLS[fight.pattern];
  if (fight.patternState === 'tell') {
    ctx.font = `900 21px ${FONT}`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(tell.shout, x + w / 2, y - 46);
  } else if (fight.patternState === 'active') {
    ctx.font = `900 19px ${FONT}`;
    ctx.fillStyle = fight.pattern === 'surge' ? '#ff8a7a' : '#ffd94d';
    ctx.fillText(tell.shout, x + w / 2, y - 46);
  }
  ctx.font = `700 12.5px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(fight.patternState === 'idle' ? 'HOLD to reel' : tell.advice, x + w / 2, y + h + 68);
  ctx.fillText(fight.patternState === 'idle' ? 'ease off in red' : `${fight.pattern} pattern`, x + w / 2, y + h + 84);
}

export function drawAimHint(ctx, game) {
  if (game.mode === MODE.AIM) {
    ctx.textAlign = 'center';
    ctx.font = `800 21px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(15,35,55,0.75)';
    ctx.lineWidth = 5;
    const text = game.charging
      ? 'Release to cast — aim with mouse or A/D'
      : 'Aim with mouse or A/D · hold mouse / Space to charge';
    ctx.strokeText(text, VIEW.width / 2 + 120, WATERLINE - 196);
    ctx.fillText(text, VIEW.width / 2 + 120, WATERLINE - 196);
    // The aim marker: where the cast will land, and which band that is.
    const target = castTarget(game);
    ctx.strokeStyle = 'rgba(255, 217, 138, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(target.x, WATERLINE + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(target.x, WATERLINE - 22);
    ctx.lineTo(target.x, WATERLINE - 6);
    ctx.stroke();
    ctx.font = `800 15px ${FONT}`;
    ctx.fillStyle = '#ffd98a';
    ctx.strokeStyle = 'rgba(15,35,55,0.8)';
    ctx.lineWidth = 4;
    const bandText = DEPTH_BANDS[target.band].name;
    ctx.strokeText(bandText, target.x, WATERLINE - 30);
    ctx.fillText(bandText, target.x, WATERLINE - 30);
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

function popScale(t) {
  // Ease-out-back: the catch banner lands with a visible thump, then settles.
  const u = clamp(t * 3.2, 0, 1);
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
}

export function drawCatchCard(ctx, game) {
  const caught = game.lastCatch;
  if (!caught) return;
  ctx.fillStyle = 'rgba(6, 18, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const scale = popScale(game.catchPop);
  ctx.save();
  ctx.translate(640, 340);
  ctx.scale(scale, scale);
  ctx.translate(-640, -340);
  const x = 330;
  const y = 110;
  const w = 620;
  const h = 460;
  panel(ctx, x, y, w, h, 'CAUGHT!');
  ctx.font = `900 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(caught.species.name, x + w / 2, y + 84);
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(starsFor(caught.species), x + w / 2, y + 112);
  ctx.fillStyle = 'rgba(47, 157, 184, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 208, 230, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFishBody(ctx, caught.species, x + w / 2, y + 204, 300, 1, { angle: Math.sin(game.time * 2) * 0.04, time: game.time });
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${caught.kg.toFixed(2)} kg   ·   worth ${caught.value} coins`, x + w / 2, y + 322);
  ctx.font = `700 18px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  const record = game.records[caught.species.id];
  ctx.fillText(caught.newRecord ? `New personal record for ${caught.species.name}!` : `Your best ${caught.species.name}: ${record ? record.toFixed(2) : '—'} kg`, x + w / 2, y + 350);
  ctx.fillText(caught.released ? 'Creel full — released with thanks.' : `Creel: ${game.creel.length}/${creelSlots(game)} · total worth ${game.creel.reduce((s, f) => s + f.value, 0)} coins`, x + w / 2, y + 376);
  if (caught.streakBonus > 0) {
    ctx.font = `900 18px ${FONT}`;
    ctx.fillStyle = '#ff9a5c';
    ctx.fillText(`Streak ×${caught.streak} bonus: +${caught.streakBonus} coins`, x + w / 2, y + 402);
  }
  if (game.questToast) {
    ctx.font = `800 16px ${FONT}`;
    ctx.fillStyle = '#8fe3a0';
    ctx.fillText(game.questToast, x + w / 2, y + 426);
  }
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Click / Space to keep fishing', x + w / 2, y + h - 16);
  ctx.restore();
  drawLogPanel(ctx, game, 968, 110, 292, 460);
}

export function drawLogPanel(ctx, game, x, y, w, h) {
  panel(ctx, x, y, w, h, "Today's catch log");
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'left';
  const todays = game.log.filter((f) => f.day === game.day);
  let ly = y + 64;
  if (todays.length === 0) {
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('Nothing yet — the day is young.', x + 18, ly);
  }
  for (const fish of todays.slice(0, 6)) {
    drawFishBody(ctx, fish.species, x + 44, ly - 5, 52, 1, { time: game.time });
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fish.species.name, x + 84, ly);
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'right';
    ctx.fillText(`${fish.kg.toFixed(2)}kg · ${fish.value}◉`, x + w - 16, ly);
    ctx.textAlign = 'left';
    ly += 32;
  }
  // Quest progress rides under the entries.
  ly += 6;
  ctx.font = `900 14px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`QUESTS · ${questsDoneCount(game)}/3`, x + 18, ly);
  ly += 8;
  game.quests.forEach((quest) => {
    ly += 18;
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = quest.complete ? '#8fe3a0' : '#ffffff';
    ctx.fillText(`${quest.complete ? '✓' : '○'} ${questShortLabel(quest)}`, x + 18, ly);
    ctx.textAlign = 'right';
    ctx.fillStyle = quest.complete ? '#8fe3a0' : '#ffd94d';
    ctx.fillText(questProgressText(quest), x + w - 16, ly);
    ctx.textAlign = 'left';
  });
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
  ctx.roundRect(x, y, w, 36, 9);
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
  const y = 80;
  const w = 1100;
  const h = 582;
  panel(ctx, x, y, w, h, '');
  const summary = game.daySummary;
  ctx.textAlign = 'left';
  ctx.font = `900 28px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(summary ? `Day ${summary.day} sold — the harbor shop` : 'The harbor shop', x + 24, y + 40);
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  if (summary) ctx.fillText(`Sold ${summary.count} fish · ${summary.weight.toFixed(2)} kg · +${summary.sold} coins · quests ${summary.questsDone}/3`, x + 24, y + 70);
  ctx.fillStyle = '#ffd94d';
  ctx.textAlign = 'right';
  ctx.fillText(`◉ ${game.coins} coins`, x + w - 24, y + 40);
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = '#cfeeff';
  ctx.fillText(`Lifetime ${game.lifetimeCoins} / ${GOAL_COINS} — ${game.lifetimeCoins >= GOAL_COINS ? 'Harbor Master! Keep fishing for records.' : 'reach it to become Harbor Master.'}`, x + 24, y + 94);

  const colW = 520;
  const rowStep = 37;
  let ly = y + 110;
  shopHeader(ctx, x + 24, ly, 'RODS — reach deeper, hold tension');
  ly += 8;
  RODS.forEach((rod, i) => {
    ly += rowStep;
    shopRow(ctx, x + 24, ly - 36, colW, `${i + 1}. ${rod.name}${game.rodIndex === i ? '  ✓ equipped' : ''}`, rod.note, game.ownedRods[i] ? (game.rodIndex === i ? '—' : 'equip') : `${rod.price} ◉`, game.rodIndex === i);
  });
  ly += 22;
  shopHeader(ctx, x + 24, ly, 'BAIT — bite rate and rare fish');
  ly += 8;
  BAITS.forEach((bait, i) => {
    ly += rowStep;
    shopRow(ctx, x + 24, ly - 36, colW, `${i + 5}. ${bait.name}${game.baitIndex === i ? '  ✓' : ''}`, bait.note, bait.price === 0 ? 'free' : `${bait.price} ◉ / ${bait.pack}`, game.baitIndex === i);
  });
  ly += 24;
  const almanac = almanacSummary(game);
  shopHeader(ctx, x + 24, ly, `ALMANAC — ${almanac.known}/${almanac.total} species recorded${almanac.bossLanded > 0 ? ' · boss landed ✓' : ''}`);
  ly += 20;
  ctx.font = `700 13px ${FONT}`;
  const known = SPECIES.filter((s) => game.records[s.id]).sort((a, b) => game.records[b.id] - game.records[a.id]).slice(0, 4);
  if (known.length === 0) {
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('No records yet — catch something!', x + 24, ly);
  }
  known.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawFishBody(ctx, s, x + 48 + col * 262, ly + row * 26, 40, 1, { time: game.time });
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${s.name} ${game.records[s.id].toFixed(2)}kg`, x + 76 + col * 262, ly + 5 + row * 26);
  });
  ly += 52;
  ctx.font = `900 13px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('HONOURS', x + 24, ly);
  ctx.font = `700 12px ${FONT}`;
  if (almanac.honours.length === 0) {
    ctx.fillStyle = '#cfeeff';
    ctx.fillText('No honours yet — first catches and records earn them.', x + 24, ly + 16);
  }
  almanac.honours.slice(0, 3).forEach((honour, i) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`★ ${honour.title} — ${honour.detail} (day ${honour.day})`, x + 24, ly + 16 + i * 15);
  });

  let ry = y + 110;
  shopHeader(ctx, x + 580, ry, 'SPOTS — where tomorrow happens');
  ry += 8;
  SPOTS.forEach((spot, i) => {
    ry += rowStep;
    shopRow(ctx, x + 580, ry - 36, colW, `${'QWER'[i]}. ${spot.name}${game.spotIndex === i ? '  ✓ tomorrow' : ''}`, spot.note, game.ownedSpots[i] ? (game.spotIndex === i ? '—' : 'choose') : `${spot.price} ◉`, game.spotIndex === i);
  });
  ry += 22;
  shopHeader(ctx, x + 580, ry, 'CREEL — fish kept per day');
  ry += 8;
  CREEL_UPGRADES.forEach((creel, i) => {
    ry += rowStep;
    shopRow(ctx, x + 580, ry - 36, colW, `${'ASD'[i]}. ${creel.name} · ${creel.slots} fish`, i <= game.creelIndex ? 'Owned.' : 'More room for a big day.', i <= game.creelIndex ? '✓' : `${creel.price} ◉`, game.creelIndex === i);
  });
  ry += 24;
  shopHeader(ctx, x + 580, ry, "QUEST BOARD — today's results, tomorrow's goals");
  ry += 19;
  ctx.font = `700 12.5px ${FONT}`;
  game.quests.forEach((quest) => {
    ctx.fillStyle = quest.complete ? '#8fe3a0' : '#cfeeff';
    ctx.fillText(`${quest.complete ? '✓' : '○'} ${questLabel(quest)} — ${questProgressText(quest)}`, x + 580, ry);
    ry += 15;
  });
  ry += 2;
  ctx.fillStyle = '#ffd98a';
  ctx.font = `800 12.5px ${FONT}`;
  ctx.fillText('Tomorrow:', x + 580, ry);
  ry += 15;
  ctx.font = `700 12.5px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  previewTomorrowQuests(game.rng, game.day + 1).forEach((quest) => {
    ctx.fillText(`· ${questLabel(quest)} (+${quest.reward}◉)`, x + 580, ry);
    ry += 15;
  });
  ctx.font = `900 20px ${FONT}`;
  ctx.fillStyle = '#ffd98a';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER to start the next day', x + w / 2, y + h - 16);
}

export function drawTitle(ctx, game) {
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
    'Aim with the mouse or A/D, hold to charge, release to throw.',
    'Depth bands hold different fish — watch them swim below.',
    'Wait for the BIG dip and splash — nibbles are traps.',
    'Every species fights its own way: surge, dive or zigzag.',
    'Chain catches for streak bonuses, clear three daily quests.',
    `Earn ${GOAL_COINS} lifetime coins to become Harbor Master.`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 306 + i * 32));
  ctx.font = `900 26px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Click or press ENTER to fish', VIEW.width / 2, 560);
}

export { SPECIES };
