// missions.js — the delivery route: five lantern rings, then the rooftop runway.

export const LANTERN_RINGS = [
  { x: 0, y: 58, z: 250, r: 26, name: 'Ring 1 · Pasar Senja' },
  { x: -72, y: 72, z: 560, r: 25, name: 'Ring 2 · Sungai Bengkok' },
  { x: 78, y: 88, z: 880, r: 25, name: 'Ring 3 · Menara Air' },
  { x: -52, y: 66, z: 1200, r: 24, name: 'Ring 4 · Menara Jam' },
  { x: 36, y: 78, z: 1520, r: 24, name: 'Ring 5 · Bukit Lentera' },
];

export const LANDING_PAD = { x: 0, y: 34, z: 1880, w: 64, d: 150, name: 'Rooftop Runway · Kantor Pos' };

export function createMissionState() {
  return {
    nextRing: 0,
    ringsCleared: 0,
    packageIntegrity: 100,
    score: 0,
    elapsed: 0,
    message: 'Antar paket lewat 5 ring lentera!',
    messageUntil: 4,
    finished: false,
  };
}

export function checkRingPassing(mission, kite, previous) {
  const ring = LANTERN_RINGS[mission.nextRing];
  if (!ring) return null;
  const crossedPlane = (previous.z - ring.z) * (kite.z - ring.z) <= 0 && previous.z !== kite.z;
  const dx = kite.x - ring.x;
  const dy = kite.y - ring.y;
  const dist = Math.hypot(dx, dy);
  if (crossedPlane && dist < ring.r) {
    mission.nextRing += 1;
    mission.ringsCleared += 1;
    const centred = Math.max(0, 1 - dist / ring.r);
    const gained = 400 + Math.round(300 * centred);
    mission.score += gained;
    mission.message = mission.nextRing >= LANTERN_RINGS.length
      ? 'Semua ring beres — mendarat di runway atap!'
      : `${ring.name} bersih! +${gained}`;
    mission.messageUntil = mission.elapsed + 3.2;
    return { ring, gained, centred };
  }
  if (crossedPlane && dist < ring.r * 1.7) {
    mission.message = 'Nyaris! Putar balik lewat tengah ring.';
    mission.messageUntil = mission.elapsed + 2.4;
  }
  return null;
}

export function checkLanding(mission, kite) {
  if (mission.nextRing < LANTERN_RINGS.length) return null;
  const overPad = Math.abs(kite.x - LANDING_PAD.x) < LANDING_PAD.w / 2
    && Math.abs(kite.z - LANDING_PAD.z) < LANDING_PAD.d / 2;
  if (!overPad) return null;
  if (kite.y <= LANDING_PAD.y + 3.2) {
    if (kite.verticalSpeed < -9) return 'hard';
    if (kite.speed > 46) return 'fast';
    return 'landed';
  }
  return null;
}

export function finalScore(mission, kite) {
  const integrityBonus = Math.round(mission.packageIntegrity) * 12;
  const stringBonus = Math.round(Math.max(0, 100 - kite.tension)) * 3;
  const timeBonus = Math.max(0, 900 - Math.round(mission.elapsed) * 6);
  return mission.score + integrityBonus + stringBonus + timeBonus;
}
