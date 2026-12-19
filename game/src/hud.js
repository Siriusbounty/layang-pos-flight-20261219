// hud.js — big readable flight HUD plus the lit instrument panel:
// string-tension dial, altimeter and compass, all drawn on the canvas.

import { headingDegrees } from './kite.js';

function panel(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = 'rgba(24,12,34,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function hudReadout(ctx, x, y, label, value, unit, accent) {
  panel(ctx, x, y, 150, 66, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(label, x + 14, y + 22);
  ctx.fillStyle = accent || '#fff6e3';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText(value, x + 14, y + 56);
  const valueWidth = ctx.measureText(value).width;
  ctx.fillStyle = '#ffcf96';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(unit, x + 20 + valueWidth, y + 56);
}

function tensionBar(ctx, x, y, tension) {
  panel(ctx, x, y, 300, 66, 12);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('STRING TENSION', x + 14, y + 22);
  const barX = x + 14, barY = y + 32, barW = 272, barH = 20;
  ctx.fillStyle = 'rgba(255,246,227,0.16)';
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 9); ctx.fill();
  const danger = tension > 88;
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, '#2ec4b6');
  grad.addColorStop(0.62, '#ffd166');
  grad.addColorStop(0.88, '#ff7b3f');
  grad.addColorStop(1, '#e63946');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(barX, barY, Math.max(10, barW * tension / 100), barH, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,227,0.75)';
  ctx.lineWidth = 2;
  const snapX = barX + barW * 0.9;
  ctx.beginPath(); ctx.moveTo(snapX, barY - 3); ctx.lineTo(snapX, barY + barH + 3); ctx.stroke();
  ctx.fillStyle = danger ? '#ff5d5d' : '#fff6e3';
  ctx.font = '800 19px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(danger ? 'SNAP RISK!' : `${Math.round(tension)}%`, x + 286, y + 22);
}

function drawDial(ctx, cx, cy, r, label, fraction, needleColor, ticks) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#241335';
  ctx.fill();
  ctx.strokeStyle = '#ffb35c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,217,160,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < ticks; i++) {
    const a = Math.PI * 0.75 + (i / (ticks - 1)) * Math.PI * 1.5;
    const inner = r - (i % 2 ? 13 : 18);
    ctx.strokeStyle = i >= ticks - 2 ? '#ff5d5d' : '#ffd9a0';
    ctx.lineWidth = i % 2 ? 2 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
    ctx.stroke();
  }
  const angle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.strokeStyle = needleColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * (r - 16), cy + Math.sin(angle) * (r - 16));
  ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r - 9);
}

function drawCompass(ctx, cx, cy, r, headingDeg) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#241335'; ctx.fill();
  ctx.strokeStyle = '#ffb35c'; ctx.lineWidth = 3; ctx.stroke();
  const points = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [letter, deg] of points) {
    const a = (deg - headingDeg) * Math.PI / 180 - Math.PI / 2;
    ctx.fillStyle = letter === 'N' ? '#ff7b3f' : '#ffe9c4';
    ctx.font = '800 16px Georgia, serif';
    ctx.fillText(letter, cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15));
  }
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 4); ctx.lineTo(cx - 7, cy - r + 17); ctx.lineTo(cx + 7, cy - r + 17);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(`${String(Math.round(headingDeg)).padStart(3, '0')}°`, cx, cy + 5);
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 10px Georgia, serif';
  ctx.fillText('HDG', cx, cy + 24);
}

export function drawInstrumentPanel(ctx, W, H, kite, mission) {
  const panelY = H - 104;
  ctx.fillStyle = 'rgba(20,10,30,0.88)';
  ctx.fillRect(0, panelY, W, 104);
  ctx.fillStyle = '#ffb35c';
  ctx.fillRect(0, panelY, W, 3);
  const cy = panelY + 52;
  drawDial(ctx, 120, cy, 44, 'TENSION', kite.tension / 100, kite.tension > 88 ? '#ff5d5d' : '#ffd166', 11);
  drawDial(ctx, 252, cy, 44, 'ALTIMETER', Math.max(0, Math.min(1, kite.y / 140)), '#2ec4b6', 11);
  drawCompass(ctx, 384, cy, 44, headingDegrees(kite));

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('PACKAGE', 470, panelY + 30);
  ctx.fillStyle = 'rgba(255,246,227,0.16)';
  ctx.beginPath(); ctx.roundRect(470, panelY + 38, 220, 18, 8); ctx.fill();
  ctx.fillStyle = mission.packageIntegrity > 45 ? '#7bd88f' : '#ff5d5d';
  ctx.beginPath(); ctx.roundRect(470, panelY + 38, Math.max(8, 220 * mission.packageIntegrity / 100), 18, 8); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 20px Georgia, serif';
  ctx.fillText(`${Math.round(mission.packageIntegrity)}%`, 700, panelY + 55);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('HOLD SPACE = PULL STRING · RELEASE = SAG SAFE', 470, panelY + 84);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('SCORE', W - 36, panelY + 30);
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText(String(mission.score), W - 36, panelY + 66);
  ctx.fillStyle = '#ffcf96';
  ctx.font = '700 14px Georgia, serif';
  const mins = Math.floor(mission.elapsed / 60);
  const secs = String(Math.floor(mission.elapsed % 60)).padStart(2, '0');
  ctx.fillText(`TIME ${mins}:${secs}`, W - 36, panelY + 90);
}

export function drawTopHud(ctx, W, kite, mission, wind) {
  hudReadout(ctx, 22, 18, 'ALTITUDE', String(Math.max(0, Math.round(kite.y))), 'm');
  hudReadout(ctx, 184, 18, 'SPEED', String(Math.round(kite.speed * 3.6)), 'km/h');
  hudReadout(ctx, 346, 18, 'HEADING', `${String(Math.round(headingDegrees(kite))).padStart(3, '0')}°`, '');
  tensionBar(ctx, W - 322, 18, kite.tension);

  // Ring progress + wind arrow, centre top.
  panel(ctx, W / 2 - 128, 18, 256, 66, 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('LANTERN RINGS', W / 2, 40);
  for (let i = 0; i < 5; i++) {
    const cx = W / 2 - 72 + i * 36;
    ctx.beginPath(); ctx.arc(cx, 62, 13, 0, Math.PI * 2);
    ctx.strokeStyle = i < mission.ringsCleared ? '#7bd88f' : (i === mission.nextRing ? '#ffb35c' : 'rgba(255,217,160,0.45)');
    ctx.lineWidth = i === mission.nextRing ? 5 : 3.4;
    ctx.stroke();
    if (i < mission.ringsCleared) { ctx.fillStyle = '#7bd88f'; ctx.font = '800 14px Georgia, serif'; ctx.fillText('✓', cx, 67); }
  }
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText(`${mission.ringsCleared}/5`, W / 2 + 104, 68);

  if (wind && Math.abs(wind.cross) > 4) {
    const dir = wind.cross > 0 ? 1 : -1;
    const gusty = wind.gustStrength > 0.55;
    ctx.fillStyle = gusty ? 'rgba(230,57,70,0.85)' : 'rgba(24,12,34,0.72)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 118, 146, 236, 34, 10); ctx.fill();
    ctx.fillStyle = '#fff6e3';
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText(`${gusty ? 'GUST' : 'WIND'} ${dir > 0 ? '──▶▶' : '◀◀──'} ${Math.abs(Math.round(wind.cross * 3.6))} km/h`, W / 2, 169);
  }
}
