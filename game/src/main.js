// main.js — LAYANG POS: a string-tension kite courier over sunset rooftops.
// Hold SPACE to pull the string and climb; release to sag safe. Thread five
// lantern rings, mind the gusts and the parcel, then land on the rooftop runway.

import { createRooftopTown, roofHeightAt, nearestRoofClearance } from './world.js';
import { createKite, stepKitePhysics, packageDamageThisStep, windAt } from './kite.js';
import { createMissionState, checkRingPassing, checkLanding, finalScore, LANTERN_RINGS } from './missions.js';
import { createInput, readControls } from './input.js';
import { createAudio } from './audio.js';
import { renderScene, VIEW_W, VIEW_H } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const town = createRooftopTown();

const shotParam = new URLSearchParams(window.location.search).get('shot');

let kite;
let mission;
let mode; // 'title' | 'playing' | 'won' | 'lost'
let loseReason = '';
let time = 0;
let lastPluck = 0;
let lastCreak = 0;

function resetFlight() {
  kite = createKite();
  mission = createMissionState();
  mode = 'title';
  loseReason = '';
  time = 0;
}

function startFlight() {
  audio.ensureStarted();
  if (mode === 'title') {
    mode = 'playing';
    mission.message = 'Tahan SPACE buat narik benang — lepas biar aman!';
    mission.messageUntil = mission.elapsed + 3.6;
    audio.pluckString(kite.tension);
  }
}

function loseFlight(reason) {
  mode = 'lost';
  loseReason = reason;
  mission.finished = true;
  audio.thud();
}

function winFlight() {
  mode = 'won';
  mission.finished = true;
  mission.score = finalScore(mission, kite);
  audio.fanfare();
}

function updateFlight(dt) {
  time += dt;
  if (mode !== 'playing') return;
  mission.elapsed += dt;
  const controls = readControls(input);
  const { previous, wind } = stepKitePhysics(kite, controls, dt, mission.elapsed);
  audio.updateWind(kite.speed, kite.tension);

  if (controls.pullString && mission.elapsed - lastPluck > 0.85) {
    lastPluck = mission.elapsed;
    audio.pluckString(kite.tension);
  }
  if (kite.tension > 88 && mission.elapsed - lastCreak > 0.5) {
    lastCreak = mission.elapsed;
    audio.creakWarning();
    mission.message = 'Benang mau putus — lepas SPACE!';
    mission.messageUntil = mission.elapsed + 1.1;
  }

  const clearance = nearestRoofClearance(town, kite.x, kite.y, kite.z);
  mission.packageIntegrity -= packageDamageThisStep(kite, controls, clearance, wind, dt);
  if (mission.packageIntegrity <= 0) {
    mission.packageIntegrity = 0;
    loseFlight('Paket rusak keguncang di jalan. Pelan-pelan di tikungan!');
    return;
  }
  if (kite.stringBroken) {
    loseFlight('Benang putus! Over-tension terlalu lama.');
    return;
  }
  const roof = roofHeightAt(town, kite.x, kite.z);
  if (kite.y < roof + 2.2 && mission.nextRing < LANTERN_RINGS.length) {
    loseFlight('Nyangkut di genteng. Jaga ketinggian di atas atap!');
    return;
  }
  if (kite.y < 4) {
    loseFlight('Layangan jatuh ke sungai. Tarik benangnya!');
    return;
  }
  if (kite.y > 150) kite.y = 150;

  const passed = checkRingPassing(mission, kite, previous);
  if (passed) audio.ringBell(passed.centred);

  const landing = checkLanding(mission, kite);
  if (landing === 'landed') winFlight();
  else if (landing === 'hard') loseFlight('Mendarat terlalu keras, paket penyok.');
  else if (landing === 'fast') loseFlight('Terlalu kencang buat runway atap — kendurkan benang.');
}

function drawTitleOverlay() {
  ctx.fillStyle = 'rgba(20,10,30,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H - 104);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 84px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText('LAYANG POS', VIEW_W / 2, 158);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9c4';
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillText('Kite Courier over the Rooftops', VIEW_W / 2, 198);
  ctx.font = '600 21px Georgia, serif';
  const lines = [
    'Antar paket lewat 5 ring lentera, lalu mendarat di runway atap kantor pos.',
    'TAHAN SPACE / klik — tarik benang: naik + kencang, tapi bisa PUTUS kalau over-tension.',
    'LEPAS — benang kendur: turun pelan dan aman.   A/D belok · W/S pitch · M mute.',
    'Hati-hati gust angin menyamping dan guncangan yang merusak paket.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 248 + i * 34));
  const pulse = 1 + 0.05 * Math.sin(time * 4);
  ctx.save();
  ctx.translate(VIEW_W / 2, 428);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.roundRect(-190, -30, 380, 60, 16); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 27px Georgia, serif';
  ctx.fillText('ENTER / KLIK BUAT TERBANG', 0, 10);
  ctx.restore();
}

function drawEndOverlay() {
  ctx.fillStyle = 'rgba(20,10,30,0.52)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H - 104);
  ctx.textAlign = 'center';
  if (mode === 'won') {
    ctx.fillStyle = '#7bd88f';
    ctx.font = '900 72px Georgia, serif';
    ctx.fillText('PAKET TERKIRIM!', VIEW_W / 2, 190);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '700 27px Georgia, serif';
    ctx.fillText(`Ring ${mission.ringsCleared}/5 · Paket utuh ${Math.round(mission.packageIntegrity)}% · Waktu ${Math.round(mission.elapsed)} detik`, VIEW_W / 2, 244);
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText(`SKOR ${mission.score}`, VIEW_W / 2, 322);
  } else {
    ctx.fillStyle = '#ff7b6b';
    ctx.font = '900 72px Georgia, serif';
    ctx.fillText('PENGIRIMAN GAGAL', VIEW_W / 2, 190);
    ctx.fillStyle = '#ffe9c4';
    ctx.font = '700 27px Georgia, serif';
    ctx.fillText(loseReason, VIEW_W / 2, 246);
    ctx.fillText(`Ring terkumpul ${mission.ringsCleared}/5 · Skor ${mission.score}`, VIEW_W / 2, 292);
  }
  ctx.fillStyle = '#fff6e3';
  ctx.font = '800 26px Georgia, serif';
  ctx.fillText('Tekan R buat terbang lagi', VIEW_W / 2, 392);
}

function applyShotScene(shot) {
  // Deterministic screenshot scenes: same town, same kite, framed moments.
  resetFlight();
  mode = 'playing';
  const scenes = {
    1: { x: -14, y: 62, z: 118, heading: 0.05, tension: 58, speed: 34, rings: 0, integrity: 96, elapsed: 14, score: 0 },
    2: { x: -58, y: 74, z: 452, heading: -0.1, tension: 84, speed: 43, rings: 1, integrity: 91, elapsed: 38, score: 640 },
    3: { x: 42, y: 92, z: 742, heading: 0.14, tension: 47, speed: 31, rings: 2, integrity: 88, elapsed: 63, score: 1290 },
    4: { x: -82, y: 66, z: 1596, heading: 0.1, tension: 36, speed: 27, rings: 5, integrity: 93, elapsed: 118, score: 3380 },
  };
  const scene = scenes[shot] || scenes[1];
  Object.assign(kite, {
    x: scene.x, y: scene.y, z: scene.z, heading: scene.heading,
    tension: scene.tension, speed: scene.speed, bank: shot === 2 ? -0.45 : 0.22,
    pitch: shot === 4 ? -0.22 : 0.16, swayPhase: 1.3,
  });
  mission.nextRing = scene.rings;
  mission.ringsCleared = scene.rings;
  mission.packageIntegrity = scene.integrity;
  mission.elapsed = scene.elapsed;
  mission.score = scene.score;
  mission.message = shot === 4
    ? 'Semua ring beres — mendarat di runway atap!'
    : 'Tahan SPACE = tarik benang · lepas = kendur aman';
  mission.messageUntil = scene.elapsed + 99;
  time = 2.4;
}

resetFlight();
if (shotParam) applyShotScene(parseInt(shotParam, 10) || 1);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (input.muteRequested) { input.muteRequested = false; audio.ensureStarted(); audio.toggleMute(); }
  if (input.restartRequested) {
    input.restartRequested = false;
    if (!shotParam) { resetFlight(); startFlight(); }
  }
  if (input.startRequested) {
    input.startRequested = false;
    if (mode === 'title') startFlight();
    else if (mode === 'won' || mode === 'lost') { resetFlight(); startFlight(); }
  }
  if (!shotParam) updateFlight(dt);
  else time += dt * 0.25; // gentle lantern shimmer, scene stays framed
  const wind = windAt(mission.elapsed, kite.z);
  renderScene(ctx, { town, kite, mission, wind: shotParam === '3' ? { cross: 11, gustStrength: 0.9 } : wind, time });
  if (mode === 'title') drawTitleOverlay();
  if (mode === 'won' || mode === 'lost') drawEndOverlay();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
