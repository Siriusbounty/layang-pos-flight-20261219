// world.js — the sunset rooftop town: seeded houses, river, hills, water tower.
// Everything is generated deterministically so every flight crosses the same town.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROOF_COLORS = ['#b5502f', '#c4643a', '#9e452c', '#cd7a45', '#a85a38', '#8f4a3a'];
const WALL_COLORS = ['#e8d3ac', '#dfc49a', '#f0e0bc', '#d9b98c', '#e5cfa8', '#cdb28e'];

export function riverCenterX(z) {
  return 210 * Math.sin(z / 420) + 90 * Math.sin(z / 173 + 1.7) - 40;
}

export function createRooftopTown() {
  const rand = makeSeededRandom(20261219);
  const houses = [];
  for (let gz = -160; gz < 2400; gz += 46) {
    for (let gx = -520; gx <= 520; gx += 52) {
      const x = gx + (rand() - 0.5) * 22;
      const z = gz + (rand() - 0.5) * 20;
      if (Math.abs(x - riverCenterX(z)) < 58) continue; // keep the river clear
      if (Math.abs(x) < 86 && z > 1680) continue; // keep the rooftop runway approach clear
      if (rand() < 0.16) continue; // little courtyards and alleys
      const w = 30 + rand() * 18;
      const d = 30 + rand() * 18;
      const h = 13 + rand() * 21 + (Math.abs(x) < 120 ? rand() * 7 : 0);
      houses.push({
        x, z, w, d, h,
        roof: ROOF_COLORS[Math.floor(rand() * ROOF_COLORS.length)],
        wall: WALL_COLORS[Math.floor(rand() * WALL_COLORS.length)],
        chimney: rand() < 0.45,
        lantern: rand() < 0.3,
        seed: rand(),
      });
    }
  }
  const hills = [];
  for (let i = 0; i < 9; i++) {
    hills.push({ x: -900 + i * 230 + rand() * 80, z: 1500 + rand() * 900, r: 260 + rand() * 220, h: 120 + rand() * 130 });
  }
  for (let i = 0; i < 6; i++) {
    hills.push({ x: (i % 2 ? 1 : -1) * (620 + rand() * 200), z: 200 + i * 380, r: 240 + rand() * 160, h: 90 + rand() * 90 });
  }
  return {
    houses,
    hills,
    waterTower: { x: 168, z: 760, h: 58 },
    clockTower: { x: -196, z: 1240, h: 74 },
    spoolRoof: { x: 0, z: -46, h: 30 },
  };
}

export function roofHeightAt(town, x, z) {
  let best = 0;
  for (const house of town.houses) {
    if (Math.abs(x - house.x) < house.w / 2 && Math.abs(z - house.z) < house.d / 2) {
      if (house.h > best) best = house.h;
    }
  }
  return best;
}

export function nearestRoofClearance(town, x, y, z) {
  let clearance = y;
  for (const house of town.houses) {
    const dx = Math.max(0, Math.abs(x - house.x) - house.w / 2);
    const dz = Math.max(0, Math.abs(z - house.z) - house.d / 2);
    if (dx * dx + dz * dz < 900) clearance = Math.min(clearance, y - house.h);
  }
  return clearance;
}
