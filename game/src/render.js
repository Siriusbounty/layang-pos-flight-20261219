// render.js — pseudo-3D chase view: perspective projection of the rooftop
// town, river, hills, lantern rings and runway, with the courier kite large
// in frame and its string trailing back to the spool roof.

import { riverCenterX } from './world.js';
import { LANTERN_RINGS, LANDING_PAD } from './missions.js';
import { drawTopHud, drawInstrumentPanel } from './hud.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const FOCAL = 760;

export function createCamera(kite) {
  return {
    x: kite.x - Math.sin(kite.heading) * 26,
    y: kite.y + 11,
    z: kite.z - Math.cos(kite.heading) * 26,
    heading: kite.heading,
    horizon: VIEW_H * 0.40 + kite.pitch * 46,
  };
}

export function projectPoint(camera, x, y, z) {
  const dx = x - camera.x;
  const dz = z - camera.z;
  const sin = Math.sin(camera.heading);
  const cos = Math.cos(camera.heading);
  const forward = dx * sin + dz * cos;
  const right = dx * cos - dz * sin;
  if (forward < 3) return null;
  return {
    x: VIEW_W / 2 + (right / forward) * FOCAL,
    y: camera.horizon - ((y - camera.y) / forward) * FOCAL,
    scale: FOCAL / forward,
    forward,
  };
}

function polygon(ctx, points, fill) {
  if (points.some((p) => !p)) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return `rgb(${r},${g},${b})`;
}

function drawSky(ctx, camera, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.72);
  grad.addColorStop(0, '#2b1a4d');
  grad.addColorStop(0.34, '#6d2a5e');
  grad.addColorStop(0.58, '#c94f4f');
  grad.addColorStop(0.78, '#f08a3c');
  grad.addColorStop(1, '#ffc46b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun, drifting with heading so turns feel real.
  const sunX = VIEW_W / 2 - Math.sin(camera.heading) * 420 + 300;
  const sunY = camera.horizon - 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 240);
  glow.addColorStop(0, 'rgba(255,236,180,0.95)');
  glow.addColorStop(0.22, 'rgba(255,190,100,0.55)');
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9b0'; ctx.fill();
  // Clouds: flat sunset bands scrolling against the heading.
  ctx.fillStyle = 'rgba(255,190,150,0.5)';
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 263 - camera.heading * 640 - time * 4) % 1500 + 1500) % 1500 - 110;
    const cy = 46 + (i % 5) * 42 + Math.sin(i * 2.7) * 10;
    const w = 130 + (i % 4) * 55;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, 13 + (i % 3) * 5, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + w * 0.28, cy - 9, w / 3.2, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Early stars up top.
  ctx.fillStyle = 'rgba(255,246,227,0.8)';
  for (let i = 0; i < 46; i++) {
    const sx = (i * 173) % VIEW_W;
    const sy = (i * 61) % 150;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Swallows heading home across the sunset.
  ctx.strokeStyle = 'rgba(43,26,61,0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 211 - camera.heading * 520 + time * 26) % 1400 + 1400) % 1400 - 60;
    const by = 120 + (i % 4) * 34 + Math.sin(time * 2 + i * 1.7) * 7;
    const flap = Math.sin(time * 9 + i * 2.3) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, camera, town) {
  const sorted = [...town.hills].sort((a, b) => {
    const da = Math.hypot(a.x - camera.x, a.z - camera.z);
    const db = Math.hypot(b.x - camera.x, b.z - camera.z);
    return db - da;
  });
  for (const hill of sorted) {
    const peak = projectPoint(camera, hill.x, hill.h, hill.z);
    const left = projectPoint(camera, hill.x - hill.r, 0, hill.z);
    const right = projectPoint(camera, hill.x + hill.r, 0, hill.z);
    if (!peak || !left || !right || peak.forward < 430) continue;
    if (right.x < -80 || left.x > VIEW_W + 80) continue;
    const grad = ctx.createLinearGradient(0, peak.y, 0, Math.max(left.y, right.y));
    grad.addColorStop(0, '#5b3468');
    grad.addColorStop(1, '#3a2247');
    polygon(ctx, [left, peak, right], grad);
    // A few lit windows / lantern dots on the slope.
    ctx.fillStyle = 'rgba(255,205,120,0.85)';
    for (let i = 0; i < 5; i++) {
      const t = 0.25 + i * 0.14;
      const lx = left.x + (peak.x - left.x) * t + Math.sin(hill.x + i * 9) * 16;
      const ly = left.y + (peak.y - left.y) * t + 8;
      ctx.fillRect(lx, ly, 3, 3);
    }
  }
}

function drawGroundAndRiver(ctx, camera, kite) {
  const groundGrad = ctx.createLinearGradient(0, camera.horizon, 0, VIEW_H);
  groundGrad.addColorStop(0, '#7a4a52');
  groundGrad.addColorStop(0.35, '#5d3a44');
  groundGrad.addColorStop(1, '#33202f');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, camera.horizon, VIEW_W, VIEW_H - camera.horizon);
  // River ribbon, far to near, catching the sunset.
  const zStart = Math.floor((kite.z - 80) / 40) * 40;
  for (let z = zStart + 1280; z >= zStart; z -= 40) {
    const cx1 = riverCenterX(z), cx2 = riverCenterX(z + 40);
    const p1 = projectPoint(camera, cx1 - 34, 0.4, z);
    const p2 = projectPoint(camera, cx1 + 34, 0.4, z);
    const p3 = projectPoint(camera, cx2 + 34, 0.4, z + 40);
    const p4 = projectPoint(camera, cx2 - 34, 0.4, z + 40);
    if (!p1 || !p2 || !p3 || !p4) continue;
    const shimmer = 0.5 + 0.5 * Math.sin(z * 0.05);
    polygon(ctx, [p1, p2, p3, p4], shimmer > 0.6 ? '#3f7f96' : '#356b84');
    const g1 = projectPoint(camera, cx1 - 8, 0.6, z);
    const g2 = projectPoint(camera, cx1 + 10, 0.6, z);
    const g3 = projectPoint(camera, cx2 + 10, 0.6, z + 40);
    const g4 = projectPoint(camera, cx2 - 8, 0.6, z + 40);
    if (g1 && g2 && g3 && g4) polygon(ctx, [g1, g2, g3, g4], 'rgba(255,178,102,0.4)');
  }
}

function drawHouse(ctx, camera, house) {
  const hw = house.w / 2, hd = house.d / 2, h = house.h;
  const c = [
    projectPoint(camera, house.x - hw, h, house.z - hd),
    projectPoint(camera, house.x + hw, h, house.z - hd),
    projectPoint(camera, house.x + hw, h, house.z + hd),
    projectPoint(camera, house.x - hw, h, house.z + hd),
  ];
  if (c.some((p) => !p) || c[0].forward < 16) return;
  const midX = (c[0].x + c[2].x) / 2;
  if (midX < -260 || midX > VIEW_W + 260) return;
  const g = [
    projectPoint(camera, house.x - hw, 0, house.z - hd),
    projectPoint(camera, house.x + hw, 0, house.z - hd),
    projectPoint(camera, house.x + hw, 0, house.z + hd),
    projectPoint(camera, house.x - hw, 0, house.z + hd),
  ];
  // Walls: near face and whichever side faces the camera.
  polygon(ctx, [c[0], c[1], g[1], g[0]], shade(house.wall, 0.82));
  if (camera.x < house.x) polygon(ctx, [c[3], c[0], g[0], g[3]], shade(house.wall, 0.62));
  else polygon(ctx, [c[1], c[2], g[2], g[1]], shade(house.wall, 0.7));
  // Pitched terracotta roof with a lit ridge.
  const ridgeL = projectPoint(camera, house.x - hw * 0.94, h + house.w * 0.24, house.z);
  const ridgeR = projectPoint(camera, house.x + hw * 0.94, h + house.w * 0.24, house.z);
  if (ridgeL && ridgeR) {
    polygon(ctx, [c[0], c[1], ridgeR, ridgeL], shade(house.roof, 1.06));
    polygon(ctx, [c[3], c[2], ridgeR, ridgeL], shade(house.roof, 0.78));
    ctx.strokeStyle = 'rgba(255,214,150,0.65)';
    ctx.lineWidth = Math.max(1, c[0].scale * 0.55);
    ctx.beginPath(); ctx.moveTo(ridgeL.x, ridgeL.y); ctx.lineTo(ridgeR.x, ridgeR.y); ctx.stroke();
  } else {
    polygon(ctx, c, house.roof);
  }
  if (house.chimney && c[0].scale > 2.2) {
    const top = projectPoint(camera, house.x + hw * 0.45, h + house.w * 0.24 + 5, house.z);
    const base = projectPoint(camera, house.x + hw * 0.45, h + house.w * 0.2, house.z);
    if (top && base) {
      ctx.strokeStyle = '#6e4a3a';
      ctx.lineWidth = Math.max(2, c[0].scale * 1.6);
      ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    }
  }
  // Warm windows on the near wall.
  if (c[0].scale > 1.7) {
    ctx.fillStyle = 'rgba(255,205,110,0.95)';
    const cols = 3, rows = 2;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (((house.seed * 97 + i * 7 + j * 13) % 1) < 0.35) continue;
        const wx = c[0].x + (c[1].x - c[0].x) * (0.22 + i * 0.28);
        const wy = c[0].y + (g[0].y - c[0].y) * (0.3 + j * 0.34);
        const s = Math.max(2, c[0].scale * 1.5);
        ctx.fillRect(wx - s / 2, wy - s / 2, s, s * 1.35);
      }
    }
  }
  if (house.lantern && c[0].scale > 1.2) {
    const lx = (c[0].x + c[1].x) / 2;
    const ly = Math.min(c[0].y, c[1].y) - c[0].scale * 3;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, c[0].scale * 7);
    glow.addColorStop(0, 'rgba(255,190,90,0.85)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, c[0].scale * 7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTowers(ctx, camera, town) {
  const wt = town.waterTower;
  const top = projectPoint(camera, wt.x, wt.h, wt.z);
  const base = projectPoint(camera, wt.x, 0, wt.z);
  if (top && base && top.x > -120 && top.x < VIEW_W + 120) {
    ctx.strokeStyle = '#4a2c3d';
    ctx.lineWidth = Math.max(2, top.scale * 1.1);
    for (const off of [-9, 9]) {
      const legTop = projectPoint(camera, wt.x + off * 0.6, wt.h - 12, wt.z);
      const legBase = projectPoint(camera, wt.x + off, 0, wt.z);
      if (legTop && legBase) { ctx.beginPath(); ctx.moveTo(legBase.x, legBase.y); ctx.lineTo(legTop.x, legTop.y); ctx.stroke(); }
    }
    const tankR = 13 * top.scale;
    ctx.fillStyle = '#7a4a4a';
    ctx.beginPath(); ctx.ellipse(top.x, top.y, tankR, tankR * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d3636';
    ctx.beginPath();
    ctx.moveTo(top.x - tankR, top.y - tankR * 0.3);
    ctx.lineTo(top.x, top.y - tankR * 1.25);
    ctx.lineTo(top.x + tankR, top.y - tankR * 0.3);
    ctx.closePath(); ctx.fill();
  }
  const ct = town.clockTower;
  const cTop = projectPoint(camera, ct.x, ct.h, ct.z);
  const cBase = projectPoint(camera, ct.x, 0, ct.z);
  if (cTop && cBase && cTop.x > -120 && cTop.x < VIEW_W + 120) {
    const w = 11 * cTop.scale;
    ctx.fillStyle = '#8a6a58';
    ctx.fillRect(cTop.x - w / 2, cTop.y, w, cBase.y - cTop.y);
    ctx.fillStyle = '#a8432f';
    ctx.beginPath();
    ctx.moveTo(cTop.x - w * 0.72, cTop.y);
    ctx.lineTo(cTop.x, cTop.y - w * 1.15);
    ctx.lineTo(cTop.x + w * 0.72, cTop.y);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(cTop.x, cTop.y + w * 0.85, w * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9b0'; ctx.fill();
    ctx.strokeStyle = '#4a2c3d'; ctx.lineWidth = Math.max(1.4, w * 0.06); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cTop.x, cTop.y + w * 0.85);
    ctx.lineTo(cTop.x + w * 0.2, cTop.y + w * 0.68);
    ctx.moveTo(cTop.x, cTop.y + w * 0.85);
    ctx.lineTo(cTop.x - w * 0.12, cTop.y + w * 0.62);
    ctx.stroke();
  }
}

function drawLandingPad(ctx, camera, mission, time) {
  const pad = LANDING_PAD;
  const hw = pad.w / 2, hd = pad.d / 2;
  const corners = [
    projectPoint(camera, pad.x - hw, pad.y, pad.z - hd),
    projectPoint(camera, pad.x + hw, pad.y, pad.z - hd),
    projectPoint(camera, pad.x + hw, pad.y, pad.z + hd),
    projectPoint(camera, pad.x - hw, pad.y, pad.z + hd),
  ];
  if (corners.some((p) => !p) || corners[0].forward > 1050) return;
  const ground = [
    projectPoint(camera, pad.x - hw, 0, pad.z - hd),
    projectPoint(camera, pad.x + hw, 0, pad.z - hd),
    projectPoint(camera, pad.x + hw, 0, pad.z + hd),
    projectPoint(camera, pad.x - hw, 0, pad.z + hd),
  ];
  polygon(ctx, [corners[0], corners[1], ground[1], ground[0]], '#9a7c5e');
  polygon(ctx, [corners[1], corners[2], ground[2], ground[1]], '#7d6249');
  polygon(ctx, corners, '#3d3a4d');
  // Runway strip with centreline and threshold marks.
  const strip = [
    projectPoint(camera, pad.x - 13, pad.y + 0.3, pad.z - hd + 6),
    projectPoint(camera, pad.x + 13, pad.y + 0.3, pad.z - hd + 6),
    projectPoint(camera, pad.x + 13, pad.y + 0.3, pad.z + hd - 6),
    projectPoint(camera, pad.x - 13, pad.y + 0.3, pad.z + hd - 6),
  ];
  polygon(ctx, strip, '#2c2a3a');
  ctx.strokeStyle = '#ffe9b0';
  for (let i = 0; i < 7; i++) {
    const z = pad.z - hd + 16 + i * 19;
    const a = projectPoint(camera, pad.x, pad.y + 0.5, z);
    const b = projectPoint(camera, pad.x, pad.y + 0.5, z + 9);
    if (a && b) {
      ctx.lineWidth = Math.max(1.6, a.scale * 0.9);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Edge lanterns, pulsing when the pad is the active target.
  const active = mission.nextRing >= LANTERN_RINGS.length;
  for (let i = 0; i <= 8; i++) {
    const z = pad.z - hd + (i / 8) * pad.d;
    for (const side of [-1, 1]) {
      const p = projectPoint(camera, pad.x + side * (hw - 3), pad.y + 1.6, z);
      if (!p) continue;
      const pulse = active ? 1 + 0.35 * Math.sin(time * 5 + i) : 1;
      const r = Math.max(2, p.scale * 1.15) * pulse;
      const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 4.2);
      glow.addColorStop(0, 'rgba(140,255,190,0.9)');
      glow.addColorStop(1, 'rgba(80,255,160,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9ffd9';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  const label = projectPoint(camera, pad.x, pad.y + 17, pad.z - hd);
  if (label && label.forward < 950) {
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.max(13, Math.min(30, label.scale * 4.6))}px Georgia, serif`;
    ctx.fillStyle = 'rgba(24,12,34,0.65)';
    const text = active ? '▼ LAND HERE · ROOFTOP RUNWAY ▼' : 'ROOFTOP RUNWAY';
    const w = ctx.measureText(text).width + 22;
    ctx.beginPath(); ctx.roundRect(label.x - w / 2, label.y - 24, w, 32, 9); ctx.fill();
    ctx.fillStyle = '#c9ffd9';
    ctx.fillText(text, label.x, label.y);
  }
}

function drawRing(ctx, camera, ring, state, time) {
  const centre = projectPoint(camera, ring.x, ring.y, ring.z);
  if (!centre || centre.forward > 1150) return;
  const r = ring.r * centre.scale;
  if (r < 4) return;
  const isNext = state === 'next';
  const done = state === 'done';
  const pulse = isNext ? 1 + 0.045 * Math.sin(time * 4.2) : 1;
  // Glow halo.
  const glow = ctx.createRadialGradient(centre.x, centre.y, r * 0.55, centre.x, centre.y, r * 1.55);
  glow.addColorStop(0, 'rgba(255,160,60,0)');
  glow.addColorStop(0.72, done ? 'rgba(120,220,150,0.16)' : 'rgba(255,150,50,0.34)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(centre.x, centre.y, r * 1.55 * pulse, 0, Math.PI * 2); ctx.fill();
  // Ring body: double stroke, bamboo-dark under warm lantern orange.
  ctx.beginPath(); ctx.arc(centre.x, centre.y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = done ? '#5da873' : '#8a4a1f';
  ctx.lineWidth = Math.max(3, r * 0.11);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(centre.x, centre.y, r * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = done ? '#8fe3a8' : (isNext ? '#ffb35c' : 'rgba(255,170,90,0.75)');
  ctx.lineWidth = Math.max(2, r * 0.07);
  ctx.stroke();
  // Lanterns strung around the ring.
  const lanterns = 14;
  for (let i = 0; i < lanterns; i++) {
    const a = (i / lanterns) * Math.PI * 2 + time * (isNext ? 0.35 : 0.08);
    const lx = centre.x + Math.cos(a) * r * pulse;
    const ly = centre.y + Math.sin(a) * r * pulse;
    const lr = Math.max(2.2, r * 0.075);
    ctx.fillStyle = i % 2 ? '#ff7b3f' : '#ffd166';
    ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.82, lr * 1.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,227,0.9)';
    ctx.beginPath(); ctx.arc(lx, ly, lr * 0.34, 0, Math.PI * 2); ctx.fill();
  }
  if (isNext && centre.forward < 800) {
    ctx.textAlign = 'center';
    ctx.font = `800 ${Math.max(14, Math.min(27, r * 0.24))}px Georgia, serif`;
    ctx.fillStyle = 'rgba(24,12,34,0.62)';
    const w = ctx.measureText(ring.name).width + 24;
    ctx.beginPath(); ctx.roundRect(centre.x - w / 2, centre.y - r * pulse - 44, w, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(ring.name, centre.x, centre.y - r * pulse - 20);
    // Guiding chevron under the ring.
    ctx.fillStyle = '#ffb35c';
    const bob = Math.sin(time * 4.2) * 5;
    ctx.beginPath();
    ctx.moveTo(centre.x - 13, centre.y + r * pulse + 12 + bob);
    ctx.lineTo(centre.x + 13, centre.y + r * pulse + 12 + bob);
    ctx.lineTo(centre.x, centre.y + r * pulse + 30 + bob);
    ctx.closePath(); ctx.fill();
  }
}

function drawCourierKite(ctx, kite, time) {
  const sway = Math.sin(kite.swayPhase) * 10;
  const cx = VIEW_W * 0.415 + sway - kite.bank * 46;
  const cy = VIEW_H * 0.585 + Math.sin(kite.swayPhase * 1.4) * 6 - kite.pitch * 16;
  const w = 268; // wingspan on screen, offset left so the ring stays visible
  const h = 178;
  const shake = kite.tension > 88 ? Math.sin(time * 55) * 2.4 : 0;

  // String trailing down-left to the spool, sagging when slack.
  const sag = (100 - kite.tension) * 1.15;
  ctx.strokeStyle = kite.tension > 88 ? '#ff8a7a' : 'rgba(255,246,227,0.92)';
  ctx.lineWidth = kite.tension > 70 ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.moveTo(cx, cy + h * 0.18);
  ctx.quadraticCurveTo(cx - 220, cy + 130 + sag, 92, VIEW_H - 150);
  ctx.stroke();
  // Spool on its rooftop corner.
  ctx.save();
  ctx.translate(92, VIEW_H - 150);
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff6e3'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(0, 0, 5 + i * 3, 0.4, Math.PI * 1.5); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPOOL', 92, VIEW_H - 180);

  ctx.save();
  ctx.translate(cx + shake, cy);
  ctx.rotate(-kite.bank * 0.38 + Math.sin(kite.swayPhase * 0.8) * 0.035);
  const top = [0, -h / 2], right = [w / 2, -h * 0.06], bottom = [0, h / 2], left = [-w / 2, -h * 0.06];
  const centre = [0, -h * 0.06];
  // Four sail panels: crimson, teal, cream, deep red.
  polygon(ctx, [top, right, centre].map(([x, y]) => ({ x, y })), '#d64541');
  polygon(ctx, [top, centre, left].map(([x, y]) => ({ x, y })), '#1f9e94');
  polygon(ctx, [left, centre, bottom].map(([x, y]) => ({ x, y })), '#f3e3bd');
  polygon(ctx, [centre, right, bottom].map(([x, y]) => ({ x, y })), '#a83232');
  // Painted sun medallion.
  ctx.beginPath(); ctx.arc(0, -h * 0.1, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.strokeStyle = '#8a4a1f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -h * 0.1, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#f08a3c'; ctx.fill();
  // Bamboo spars.
  ctx.strokeStyle = '#5d3a22';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(bottom[0], bottom[1]); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(left[0], left[1]); ctx.lineTo(right[0], right[1]); ctx.stroke();
  ctx.strokeStyle = 'rgba(93,58,34,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]); ctx.lineTo(right[0], right[1]);
  ctx.lineTo(bottom[0], bottom[1]); ctx.lineTo(left[0], left[1]);
  ctx.closePath(); ctx.stroke();
  // Wingtip lanterns.
  for (const tip of [left, right]) {
    const glow = ctx.createRadialGradient(tip[0], tip[1] + 16, 2, tip[0], tip[1] + 16, 34);
    glow.addColorStop(0, 'rgba(255,200,100,0.95)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(tip[0], tip[1] + 16, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath(); ctx.ellipse(tip[0], tip[1] + 16, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Ribbon tail with bows, waving behind.
  ctx.lineCap = 'round';
  for (let ribbon = 0; ribbon < 3; ribbon++) {
    const colors = ['#d64541', '#1f9e94', '#ffd166'];
    ctx.strokeStyle = colors[ribbon];
    ctx.lineWidth = 5 - ribbon;
    ctx.beginPath();
    const startX = cx + (ribbon - 1) * 16;
    const startY = cy + h / 2 - 6;
    ctx.moveTo(startX, startY);
    for (let s = 1; s <= 5; s++) {
      const wave = Math.sin(time * 5.2 - s * 1.15 + ribbon * 1.4) * (12 + s * 7);
      ctx.lineTo(startX + wave + (ribbon - 1) * s * 9, startY + s * 19);
    }
    ctx.stroke();
  }
  // Parcel hanging under the kite on two cords, swinging gently.
  const swing = Math.sin(kite.swayPhase * 1.25) * 14 - kite.bank * 22;
  const px = cx + swing;
  const py = cy + h / 2 + 46;
  ctx.strokeStyle = 'rgba(255,246,227,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + h * 0.3); ctx.lineTo(px - 20, py - 18);
  ctx.moveTo(cx + 26, cy + h * 0.3); ctx.lineTo(px + 20, py - 18);
  ctx.stroke();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(swing * 0.006);
  ctx.fillStyle = '#c98d4e';
  ctx.beginPath(); ctx.roundRect(-34, -20, 68, 44, 5); ctx.fill();
  ctx.fillStyle = '#a8743a';
  ctx.fillRect(-34, -20, 68, 10);
  ctx.strokeStyle = '#7a5226'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-34, 2); ctx.lineTo(34, 2); ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('POS', 0, 17);
  ctx.restore();
}

function drawMessage(ctx, mission) {
  if (mission.elapsed > mission.messageUntil || !mission.message) return;
  ctx.textAlign = 'center';
  ctx.font = '800 27px Georgia, serif';
  const w = ctx.measureText(mission.message).width + 44;
  ctx.fillStyle = 'rgba(24,12,34,0.78)';
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - w / 2, 94, w, 44, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(mission.message, VIEW_W / 2, 124);
}

export function renderScene(ctx, state) {
  const { town, kite, mission, wind, time } = state;
  const camera = createCamera(kite);
  drawSky(ctx, camera, time);
  drawHills(ctx, camera, town);
  drawGroundAndRiver(ctx, camera, kite);
  const visible = town.houses
    .map((house) => ({ house, d: Math.hypot(house.x - camera.x, house.z - camera.z) }))
    .filter((entry) => entry.d < 1450)
    .sort((a, b) => b.d - a.d);
  drawTowers(ctx, camera, town);
  for (const entry of visible) drawHouse(ctx, camera, entry.house);
  drawLandingPad(ctx, camera, mission, time);
  const ringsFarToNear = LANTERN_RINGS
    .map((ring, index) => ({ ring, index, d: Math.hypot(ring.x - camera.x, ring.z - camera.z) }))
    .sort((a, b) => b.d - a.d);
  for (const { ring, index } of ringsFarToNear) {
    drawRing(ctx, camera, ring, index < mission.nextRing ? 'done' : (index === mission.nextRing ? 'next' : 'later'), time);
  }
  drawCourierKite(ctx, kite, time);
  drawTopHud(ctx, VIEW_W, kite, mission, wind);
  drawInstrumentPanel(ctx, VIEW_W, VIEW_H, kite, mission);
  drawMessage(ctx, mission);
}
