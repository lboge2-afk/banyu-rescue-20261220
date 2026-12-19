// Sortie objectives: beacon chain, harbour delivery, rescue winch, storms.
import { BEACONS, HARBOURS, SORTIES } from './config.js';

export function activeHarbour(g) {
  const s = SORTIES[g.sortie];
  return s.harbour !== undefined ? HARBOURS[s.harbour] : HARBOURS[7];
}

export function checkBeacons(g, prevZ) {
  const b = BEACONS[g.beaconsHit];
  if (!b) return false;
  const crossed = prevZ < b.z && g.z >= b.z;
  const through = Math.abs(g.x - b.x) < b.wide && Math.abs(g.alt - b.alt) < 210;
  if (crossed && through) { g.beaconsHit += 1; return true; }
  if (crossed && !through) { g.beaconsHit += 1; g.missed = (g.missed || 0) + 1; }
  return false;
}

export function sortieDone(g) {
  const s = SORTIES[g.sortie];
  if (s.kind === 'beacons' || s.kind === 'storm' || s.kind === 'final') {
    return g.beaconsHit >= s.count;
  }
  if (s.kind === 'rescue') return g.rescued >= s.count;
  return Boolean(g.landed);
}

export function progressLine(g) {
  const s = SORTIES[g.sortie];
  if (s.kind === 'rescue') return `${g.rescued} / ${s.count} winched`;
  if (s.count) return `${g.beaconsHit} / ${s.count} beacons`;
  return activeHarbour(g).name;
}
