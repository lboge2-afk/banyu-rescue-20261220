// Powered seaplane flight model: throttle, fuel, hull, storm turbulence,
// winch load and water landings.
import { islandHeight, stormAt } from './world.js';

export function newPlane(sortie = 0) {
  return {
    x: -1400, z: 1800, alt: 420, hdg: 12, speed: 92, bank: 0, pitch: 0,
    vario: 0, throttle: 0.72, fuel: 86, hull: 100, flaps: 0, sortie,
    beaconsHit: 0, rescued: 0, aboard: 0, landed: null, crashed: false,
    time: 0, distance: 0, sky: 'dusk', scene: 'chase',
  };
}

export function stepPlane(g, input, dt, windKt) {
  if (g.landed || g.crashed) return g;
  g.time += dt;
  const storm = stormAt(g.x, g.z);
  g.bank += (input.bank * 58 - g.bank) * Math.min(1, dt * 3.4);
  g.pitch += (input.pitch - g.pitch) * Math.min(1, dt * 2.8);
  g.flaps += ((input.brake ? 1 : 0) - g.flaps) * Math.min(1, dt * 3);
  if (input.throttleUp) g.throttle = Math.min(1, g.throttle + dt * 0.55);
  if (input.throttleDown) g.throttle = Math.max(0, g.throttle - dt * 0.55);
  if (g.fuel <= 0) g.throttle = 0;
  g.fuel = Math.max(0, g.fuel - dt * (0.22 + g.throttle * 0.85));

  const targetSpeed = 44 + g.throttle * 118 - g.flaps * 16 - g.aboard * 2.2;
  g.speed += (targetSpeed - g.speed) * Math.min(1, dt * 0.7) - g.pitch * 9 * dt;
  g.speed = Math.max(38, Math.min(172, g.speed));
  const turnRate = (Math.tan((g.bank * Math.PI) / 180) * 1091) / Math.max(52, g.speed);
  g.hdg = (g.hdg + turnRate * dt + 360) % 360;

  const climbPower = (g.throttle - 0.42) * 11 - g.flaps * 1.2 - g.aboard * 0.35;
  const turb = storm.strength * Math.sin(g.time * 7.3) * 2.6;
  g.vario = climbPower + g.pitch * 6.5 + turb - Math.max(0, 58 - g.speed) * 0.08;
  g.alt += g.vario * dt;

  const rad = (g.hdg * Math.PI) / 180;
  const mps = (g.speed + windKt * Math.cos(rad)) * 0.514;
  g.x += Math.sin(rad) * mps * dt + storm.strength * Math.sin(g.time * 2.1) * 14 * dt;
  g.z += Math.cos(rad) * mps * dt;
  g.distance += mps * dt;

  if (storm.strength > 0.55 && g.speed > 128) {
    g.hull = Math.max(0, g.hull - dt * 2.4 * storm.strength);
  }
  const ground = Math.max(0, islandHeight(g.x, g.z));
  if (g.alt <= ground + 3) {
    g.alt = ground + 3;
    const onWater = ground <= 4;
    if (g.speed > 96 || Math.abs(g.bank) > 26 || g.vario < -5.2 || (!onWater && g.speed > 64)) {
      g.crashed = true; g.hull = Math.min(g.hull, 18);
    } else {
      g.landed = { speed: g.speed, vario: g.vario, bank: g.bank, water: onWater };
    }
  }
  return g;
}

export function landingGrade(g, harbour) {
  if (g.crashed) return { grade: '—', note: 'hull breached, sortie void' };
  if (!g.landed) return null;
  const d = Math.hypot(g.x - harbour.x, g.z - harbour.z);
  const soft = g.landed.vario > -1.6, slow = g.landed.speed < 74;
  if (d < 900 && soft && slow && g.landed.water) return { grade: 'S', note: 'glass-water arrival at the pier' };
  if (d < 1600 && soft) return { grade: 'A', note: 'clean harbour landing' };
  if (g.landed.water) return { grade: 'B', note: 'safe on the water, long taxi' };
  return { grade: 'C', note: 'beached, crew safe' };
}
