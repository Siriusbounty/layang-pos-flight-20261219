// kite.js — string-tension flight physics for the courier kite.
// Hold to pull the string: the kite climbs and speeds up, but over-tension
// strains the line until it snaps. Release and it sags, slows and sinks safe.

export function createKite() {
  return {
    x: 0, y: 58, z: 0,
    heading: 0, // radians, 0 = north (+z), positive turns right
    speed: 24, // m/s
    verticalSpeed: 0,
    tension: 42, // 0 slack .. 100 snapping
    overTensionTime: 0,
    bank: 0,
    pitch: 0,
    driftX: 0,
    stringBroken: false,
    swayPhase: 0,
  };
}

export function windAt(elapsed, z) {
  // Gentle crosswind plus periodic gusts that shove the kite sideways.
  const base = 3.2 * Math.sin(elapsed * 0.23 + z * 0.0016);
  const gustCycle = (elapsed % 17) / 17;
  const gustEnvelope = Math.exp(-Math.pow((gustCycle - 0.55) / 0.13, 2));
  const gust = gustEnvelope * 13 * Math.sin(elapsed * 0.9);
  return { cross: base + gust, gustStrength: gustEnvelope };
}

export function stepKitePhysics(kite, controls, dt, elapsed) {
  const previous = { x: kite.x, y: kite.y, z: kite.z };

  // --- string tension: the heart of the game ---
  if (controls.pullString) kite.tension += 46 * dt;
  else kite.tension -= 34 * dt;
  kite.tension = Math.max(0, Math.min(100, kite.tension));
  if (kite.tension > 90) kite.overTensionTime += dt;
  else kite.overTensionTime = Math.max(0, kite.overTensionTime - dt * 1.6);
  if (kite.overTensionTime > 1.25) kite.stringBroken = true;

  // --- steering ---
  const turnRate = 0.62 * (0.55 + kite.tension / 130);
  kite.heading += controls.turn * turnRate * dt;
  kite.bank += ((controls.turn * 0.85) - kite.bank) * Math.min(1, dt * 5);
  kite.pitch += ((controls.pitch * 0.5) - kite.pitch) * Math.min(1, dt * 4);

  // --- speed and climb follow tension and pitch ---
  const targetSpeed = 15 + kite.tension * 0.34 - controls.pitch * 4;
  kite.speed += (targetSpeed - kite.speed) * Math.min(1, dt * 1.4);
  const tensionLift = (kite.tension - 38) * 0.16;
  const targetClimb = tensionLift + controls.pitch * 7.5 - Math.abs(controls.turn) * 1.6;
  kite.verticalSpeed += (targetClimb - kite.verticalSpeed) * Math.min(1, dt * 1.8);

  // --- wind shove, worse when the string is slack ---
  const wind = windAt(elapsed, kite.z);
  const slackFactor = 1.25 - kite.tension / 160;
  kite.driftX += ((wind.cross * slackFactor) - kite.driftX) * Math.min(1, dt * 0.9);

  kite.x += (Math.sin(kite.heading) * kite.speed + kite.driftX) * dt;
  kite.z += Math.cos(kite.heading) * kite.speed * dt;
  kite.y += kite.verticalSpeed * dt;
  kite.swayPhase += dt * (1.6 + kite.speed * 0.05);
  return { previous, wind };
}

export function packageDamageThisStep(kite, controls, roofClearance, wind, dt) {
  // The parcel hates violence: hard turns on a taut string, roof scrapes,
  // and gust hits while over-tensioned all shake it apart.
  let damage = 0;
  if (Math.abs(controls.turn) > 0.7 && kite.tension > 78) damage += 5.5 * dt;
  if (roofClearance < 5 && kite.speed > 26) damage += (5 - roofClearance) * 1.5 * dt;
  if (wind.gustStrength > 0.75 && kite.tension > 82) damage += 4 * dt;
  if (kite.verticalSpeed < -11) damage += 3 * dt;
  return damage;
}

export function headingDegrees(kite) {
  return ((kite.heading * 180 / Math.PI) % 360 + 360) % 360;
}
