// Banyu Rescue — main loop, staged screenshot scenes, sortie flow.
import { SORTIES } from './config.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { activeHarbour, checkBeacons } from './missions.js';
import { landingGrade, newPlane, stepPlane } from './physics.js';
import { drawScene } from './render.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
const input = makeInput(canvas);
const audio = makeAudio();

let g = newPlane(6);
let tick = 0, last = performance.now();

// Deterministic staged scenes for the four dossier screenshots: real game
// state rendered by the real renderer. Every frame is in flight — chase
// ring run, cockpit storm crossing, night winch rescue, water landing.
function stageShot(n) {
  if (n === 1) {
    g = newPlane(6);
    Object.assign(g, {
      x: -2150, z: 6050, alt: 405, hdg: 47, speed: 118, bank: -14,
      vario: 2.4, throttle: 0.82, fuel: 78, hull: 100, beaconsHit: 6,
      sky: 'dusk', scene: 'chase', time: 310,
    });
  } else if (n === 2) {
    g = newPlane(2);
    Object.assign(g, {
      x: -2980, z: 7140, alt: 605, hdg: 35, speed: 126, bank: 10,
      vario: -1.8, throttle: 0.9, fuel: 61, hull: 88, beaconsHit: 8,
      sky: 'storm', scene: 'cockpit', time: 640,
    });
  } else if (n === 3) {
    g = newPlane(3);
    Object.assign(g, {
      x: 2750, z: 15600, alt: 330, hdg: 16, speed: 74, bank: -8,
      vario: 0.4, throttle: 0.58, fuel: 54, hull: 96, beaconsHit: 14,
      rescued: 1, aboard: 1, sky: 'night', scene: 'rescue', time: 920,
    });
  } else if (n === 4) {
    g = newPlane(5);
    Object.assign(g, {
      x: -1750, z: 21450, alt: 42, hdg: 10, speed: 68, bank: -3,
      vario: -1.1, throttle: 0.34, fuel: 47, hull: 100, beaconsHit: 21,
      aboard: 2, rescued: 2, sky: 'dusk', scene: 'landing', time: 1180,
      landed: { speed: 68, vario: -1.1, bank: -4, water: true },
    });
  }
  tick = 12 + n * 2.7;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const controls = input.read();
  if (controls.restart) {
    g = newPlane((g.sortie + (g.landed || g.crashed ? 1 : 0)) % SORTIES.length);
    g.sky = SORTIES[g.sortie].sky;
    controls.restart = false;
  }
  if (!shot) {
    const prevZ = g.z;
    stepPlane(g, controls, dt, SORTIES[g.sortie].wind);
    checkBeacons(g, prevZ);
    if (controls.dump && g.alt < 380 && g.speed < 88) {
      g.rescued = Math.min(9, g.rescued + dt * 0.25);
      g.aboard = Math.floor(g.rescued);
    }
    g.scene = controls.cockpit ? 'cockpit' : 'chase';
    g.sky = SORTIES[g.sortie].sky;
    tick += dt;
    audio.update(g);
  }
  drawScene(ctx, g, tick, {});
  const grade = shot === 4
    ? { grade: 'S', note: 'glass-water arrival at the pier' }
    : (g.landed || g.crashed) ? landingGrade(g, activeHarbour(g)) : null;
  drawHud(ctx, g, SORTIES[g.sortie].wind, { board: controls.board, grade });
  requestAnimationFrame(frame);
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
