// Deterministic archipelago: island heightfield, harbours, storm cells.
import { ISLANDS, STORMS } from './config.js';

export function hash2(x, z) {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function islandHeight(x, z) {
  let h = -26;
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.r, dz = (z - isl.z) / (isl.r * 0.82);
    const d2 = dx * dx + dz * dz;
    if (d2 < 2.6) {
      const cone = Math.max(0, 1 - Math.sqrt(d2));
      const ridge = 0.72 + 0.28 * Math.sin(Math.atan2(dz, dx) * 5 + isl.x * 0.001);
      h = Math.max(h, Math.pow(cone, 1.35) * isl.h * ridge - 18);
    }
  }
  // Reef shelves and chop in the shallows.
  h += Math.sin(x * 0.0011 + z * 0.0007) * 7;
  return h;
}

export function stormAt(x, z) {
  let strength = 0, inside = null;
  for (const s of STORMS) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r) {
      strength = Math.max(strength, 1 - d / s.r);
      inside = s;
    }
  }
  return { strength, inside };
}

// Sunset palette by height and slope; warm light from the west.
export function terrainColor(h, slope, sky) {
  const night = sky === 'night', storm = sky === 'storm';
  const shade = Math.max(0.55, Math.min(1.25, 1 - slope * 0.9));
  let r, g, b;
  if (h < 4) { r = 226; g = 196; b = 148; }            // wet sand
  else if (h < 70) { r = 82; g = 150; b = 88; }        // coastal green
  else if (h < 300) { r = 52; g = 128; b = 74; }       // jungle
  else if (h < 620) { r = 96; g = 104; b = 82; }       // high scrub
  else { r = 128; g = 112; b = 104; }                  // volcanic rock
  if (storm) { r *= 0.62; g *= 0.72; b *= 0.9; }
  if (night) { r *= 0.34; g *= 0.42; b *= 0.62; }
  const warm = night ? 0.9 : 1.08;
  return `rgb(${Math.min(255, r * shade * warm) | 0},${Math.min(255, g * shade) | 0},${Math.min(255, b * shade * (night ? 1.15 : 0.92)) | 0})`;
}
