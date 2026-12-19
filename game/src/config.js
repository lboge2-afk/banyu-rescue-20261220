// Banyu Rescue — 16 sorties over a sunset archipelago.
// 64 rescue beacons, 8 harbours, 6 storm fronts, 5 airframes on the roster.
export const WORLD = { width: 36000, depth: 42000 };

export const ISLANDS = [
  { x: -5200, z: 5200, r: 3600, h: 520, name: 'Kala' },
  { x: 4800, z: 7600, r: 4200, h: 680, name: 'Ranu' },
  { x: -900, z: 12800, r: 5200, h: 920, name: 'Banyu Besar' },
  { x: 7200, z: 16400, r: 3400, h: 560, name: 'Seroja' },
  { x: -7600, z: 19800, r: 4600, h: 780, name: 'Tanjung' },
  { x: 1600, z: 24400, r: 5600, h: 1080, name: 'Gunung Api' },
  { x: -4200, z: 30200, r: 4000, h: 640, name: 'Layar' },
  { x: 6800, z: 33600, r: 4800, h: 860, name: 'Purnama' },
  { x: -600, z: 38200, r: 6200, h: 980, name: 'Home Reef' },
];

export const HARBOURS = [
  { x: -2600, z: 3600, name: 'Kala Harbour' },
  { x: 2600, z: 9800, name: 'Ranu Pier' },
  { x: -3600, z: 14200, name: 'Banyu Town' },
  { x: 5200, z: 18800, name: 'Seroja Dock' },
  { x: -5200, z: 22600, name: 'Tanjung Light' },
  { x: 3400, z: 27200, name: 'Api Anchorage' },
  { x: -2200, z: 32600, name: 'Layar Bay' },
  { x: 800, z: 39800, name: 'Home Reef Base' },
];

export const BEACONS = Array.from({ length: 64 }, (_, i) => ({
  x: Math.round(Math.sin(i * 0.62) * 3400 + Math.sin(i * 0.21) * 1400),
  z: 4200 + i * 560,
  alt: 360 + (i % 6) * 95,
  wide: 300 - (i % 3) * 35,
}));

export const STORMS = [
  { x: 2200, z: 11800, r: 2600, name: 'Front Seroja' },
  { x: -3400, z: 17600, r: 3000, name: 'Front Tanjung' },
  { x: 1200, z: 23200, r: 3400, name: 'Front Api' },
  { x: -1800, z: 28800, r: 2800, name: 'Front Layar' },
  { x: 4200, z: 34400, r: 3200, name: 'Front Purnama' },
  { x: 0, z: 39200, r: 3600, name: 'Front Home' },
];

export const SORTIES = [
  { name: 'First Light Run', task: 'Thread 6 beacons to Ranu Pier', kind: 'beacons', count: 6, wind: 4, sky: 'dusk' },
  { name: 'Ferry Crew Out', task: 'Deliver crew to Banyu Town', kind: 'harbour', harbour: 2, wind: 6, sky: 'dusk' },
  { name: 'Storm Wall', task: 'Cross Front Seroja, hull above 70%', kind: 'storm', count: 10, wind: 14, sky: 'storm' },
  { name: 'Night Winch', task: 'Winch 2 survivors off the reef boat', kind: 'rescue', count: 2, wind: 8, sky: 'night' },
  { name: 'Serum Dash', task: 'Serum to Seroja before dark', kind: 'harbour', harbour: 3, wind: 7, sky: 'dusk' },
  { name: 'Crosswind Harbour', task: 'Water-land Tanjung in 16 kt', kind: 'land', harbour: 4, wind: 16, sky: 'dusk' },
  { name: 'Beacon Chain', task: 'Thread 18 beacons without a miss', kind: 'beacons', count: 18, wind: 9, sky: 'dusk' },
  { name: 'Volcano Survey', task: 'Photo pass over Gunung Api crater', kind: 'beacons', count: 24, wind: 11, sky: 'dusk' },
  { name: 'Heavy Cargo', task: 'Generators to Api Anchorage', kind: 'harbour', harbour: 5, wind: 10, sky: 'storm' },
  { name: 'Reef Rescue', task: 'Winch 4 survivors, night, rain', kind: 'rescue', count: 4, wind: 12, sky: 'night' },
  { name: 'Low Fuel Divert', task: 'Divert to Layar Bay on reserve', kind: 'land', harbour: 6, wind: 9, sky: 'dusk' },
  { name: 'Formation Escort', task: 'Escort the mail plane 30 beacons', kind: 'beacons', count: 30, wind: 8, sky: 'dusk' },
  { name: 'Purnama Run', task: 'Night beacons to Purnama', kind: 'beacons', count: 40, wind: 13, sky: 'night' },
  { name: 'Engine-Out Glide', task: 'Dead engine: glide to Home Reef', kind: 'land', harbour: 7, wind: 6, sky: 'dusk' },
  { name: 'Six Fronts', task: 'Cross all 6 storm fronts', kind: 'storm', count: 52, wind: 18, sky: 'storm' },
  { name: 'Banyu Final', task: '64 beacons, winch, land Home Reef', kind: 'final', count: 64, wind: 15, sky: 'dusk' },
];

export const AIRFRAMES = [
  { name: 'Banyu-9 Seaplane', note: 'twin floats, winch, 9 seats' },
  { name: 'Kala-4 Scout', note: 'fast, light, no winch' },
  { name: 'Ranu-12 Freighter', note: 'heavy cargo, slow climb' },
  { name: 'Api-7 Survey', note: 'camera pod, long legs' },
  { name: 'Purnama-9 Night', note: 'searchlight, radar altimeter' },
];

export const REFITS = [
  { name: 'Storm glass', note: 'rain sheds, cockpit stays clear' },
  { name: 'Long-range tanks', note: '+40 min endurance' },
  { name: 'Winch brake', note: 'survivors swing 30% less' },
  { name: 'Reef floats', note: 'rough-water landing, hull -50%' },
];
