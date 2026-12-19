// Banyu Rescue renderer: software-3D archipelago at dusk.
// Heightfield islands over open water, projected through a chase camera;
// harbours, beacon rings, storm fronts and a detailed twin-float seaplane
// share the same projection. Pure canvas 2D, deterministic, no assets.
import { BEACONS, HARBOURS } from './config.js';
import { hash2, islandHeight, terrainColor } from './world.js';

const W = 1280, H = 720;

function skyPalette(sky) {
  if (sky === 'night') return ['#060d2b', '#10265c', '#274b7a', '#7a5a8c'];
  if (sky === 'storm') return ['#1c2733', '#33424f', '#5d6a6e', '#8a7a68'];
  return ['#2a4d8f', '#7a5aa8', '#e2703a', '#ffb347'];
}

export function drawScene(ctx, g, tick, opts = {}) {
  const sky = g.sky || 'dusk';
  const scene = g.scene || 'chase';
  const rad = (g.hdg * Math.PI) / 180;
  const fwd = { x: Math.sin(rad), z: Math.cos(rad) };
  const right = { x: Math.cos(rad), z: -Math.sin(rad) };
  const camAlt = g.alt + (scene === 'landing' ? 26 : 54);
  const horizon = scene === 'cockpit' ? 318 : 302;
  const F = 880;
  const roll = (-g.bank * Math.PI / 180) * 0.32;

  function project(x, z, alt) {
    const dx = x - g.x, dz = z - g.z;
    const f = dx * fwd.x + dz * fwd.z;
    const r = dx * right.x + dz * right.z;
    if (f < 30) return null;
    let sx = W / 2 + (r / f) * F;
    let sy = horizon - ((alt - camAlt) / f) * F;
    const cx = sx - W / 2, cy = sy - H / 2;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    sx = W / 2 + cx * cr - cy * sr;
    sy = H / 2 + cx * sr + cy * cr;
    return { x: sx, y: sy, f, scale: F / f };
  }

  drawSky(ctx, sky, tick, g);
  drawWater(ctx, sky, tick);
  drawTerrain(ctx, g, project, fwd, right, sky);
  drawObjects(ctx, g, project, tick, sky);
  if (scene === 'cockpit') drawCockpit(ctx, g, tick);
  else drawSeaplane(ctx, g, tick, scene);
  if (scene === 'rescue') drawRescue(ctx, g, tick);
  if (scene === 'landing') drawSpray(ctx, tick);
  if (sky === 'storm') drawRain(ctx, tick, 0.5);
  if (sky === 'night') drawRain(ctx, tick, 0.16);
  vignette(ctx);
}

function drawSky(ctx, sky, tick, g) {
  const pal = skyPalette(sky);
  const grad = ctx.createLinearGradient(0, 0, 0, 430);
  grad.addColorStop(0, pal[0]); grad.addColorStop(0.45, pal[1]);
  grad.addColorStop(0.78, pal[2]); grad.addColorStop(1, pal[3]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 440);
  if (sky === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 130; i++) {
      const x = hash2(i, 7) * W, y = hash2(i, 13) * 280;
      ctx.globalAlpha = 0.35 + hash2(i, 21) * 0.65;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon with halo.
    const mg = ctx.createRadialGradient(1030, 108, 8, 1030, 108, 130);
    mg.addColorStop(0, 'rgba(240,246,255,.95)'); mg.addColorStop(0.18, 'rgba(200,220,255,.35)');
    mg.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(1030, 108, 130, 0, 7); ctx.fill();
    ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(1030, 108, 34, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(180,196,226,.7)';
    ctx.beginPath(); ctx.arc(1018, 98, 7, 0, 7); ctx.arc(1044, 122, 5, 0, 7); ctx.fill();
  } else if (sky === 'dusk') {
    const sg = ctx.createRadialGradient(640, 318, 10, 640, 318, 420);
    sg.addColorStop(0, 'rgba(255,236,180,.98)'); sg.addColorStop(0.12, 'rgba(255,180,84,.75)');
    sg.addColorStop(0.45, 'rgba(255,120,60,.22)'); sg.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(640, 318, 420, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(640, 318, 46, 0, 7); ctx.fill();
  } else {
    // Lightning glow inside the front.
    const flash = Math.max(0, Math.sin(tick * 0.7)) ** 18;
    if (flash > 0.02) {
      ctx.fillStyle = `rgba(210,225,255,${flash * 0.35})`;
      ctx.fillRect(0, 0, W, 420);
    }
  }
  if (sky === 'dusk') {
    // Faint early stars up top, crepuscular rays fanning from the sun.
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.12 + hash2(i, 23) * 0.4;
      ctx.fillRect(hash2(i, 29) * W, hash2(i, 43) * 120, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(640, 318);
    for (let i = 0; i < 7; i++) {
      const a = -2.75 + i * 0.24 + Math.sin(tick * 0.3 + i) * 0.008;
      const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * 760, Math.sin(a) * 760);
      grad.addColorStop(0, 'rgba(255,196,120,.16)'); grad.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.045) * 760, Math.sin(a - 0.045) * 760);
      ctx.lineTo(Math.cos(a + 0.045) * 760, Math.sin(a + 0.045) * 760);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // Painterly cumulus: dark flat base, stacked puffs, warm lit rim.
  for (let i = 0; i < 15; i++) {
    const cx = ((hash2(i, 31) * 1600 + tick * (3 + i % 5) - g.x * 0.004) % 1600 + 1600) % 1600 - 160;
    const cy = 34 + hash2(i, 37) * 168;
    const s = 12 + hash2(i, 41) * 30;
    cloud(ctx, cx, cy, s, sky, i);
  }
  // Low horizon cloud bank silhouettes.
  for (let i = 0; i < 9; i++) {
    const cx = hash2(i, 47) * 1400 - 60, s = 34 + hash2(i, 49) * 42;
    ctx.fillStyle = sky === 'dusk' ? 'rgba(122,66,88,.34)' : 'rgba(16,26,42,.5)';
    cloudBank(ctx, cx, 292 + hash2(i, 51) * 22, s);
  }
}

function cloud(ctx, x, y, s, sky, seed) {
  const dark = sky !== 'dusk';
  const puffs = [];
  for (let k = 0; k < 9; k++) {
    puffs.push({
      dx: (k / 8 - 0.5) * s * 2.5 + (hash2(seed * 9 + k, 3) - 0.5) * s * 0.5,
      dy: -Math.sin((k / 8) * Math.PI) * s * 0.52 + (hash2(seed * 9 + k, 5) - 0.5) * s * 0.22,
      r: s * (0.34 + Math.sin((k / 8) * Math.PI) * 0.3 + hash2(seed * 9 + k, 7) * 0.14),
    });
  }
  // Shadow base first, offset down.
  ctx.fillStyle = dark ? 'rgba(18,28,46,.66)' : 'rgba(150,74,96,.42)';
  for (const p of puffs) { ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy + s * 0.2, p.r * 1.25, p.r * 0.62, 0, 0, 7); ctx.fill(); }
  // Lit body.
  ctx.fillStyle = dark ? 'rgba(58,76,102,.72)' : 'rgba(255,205,170,.42)';
  for (const p of puffs) { ctx.beginPath(); ctx.ellipse(x + p.dx, y + p.dy, p.r * 1.18, p.r * 0.72, 0, 0, 7); ctx.fill(); }
  // Bright crowns catching the light.
  ctx.fillStyle = dark ? 'rgba(96,118,150,.5)' : 'rgba(255,240,214,.5)';
  for (const p of puffs) { ctx.beginPath(); ctx.ellipse(x + p.dx - p.r * 0.22, y + p.dy - p.r * 0.34, p.r * 0.72, p.r * 0.4, 0, 0, 7); ctx.fill(); }
}

function cloudBank(ctx, x, y, s) {
  ctx.beginPath();
  for (let k = 0; k < 7; k++) {
    const dx = (k / 6 - 0.5) * s * 3.4;
    ctx.ellipse(x + dx, y - Math.sin((k / 6) * Math.PI) * s * 0.4, s * 0.62, s * 0.3, 0, 0, 7);
  }
  ctx.fill();
}

function drawWater(ctx, sky, tick) {
  const grad = ctx.createLinearGradient(0, 300, 0, H);
  if (sky === 'night') { grad.addColorStop(0, '#1d3d63'); grad.addColorStop(0.4, '#122c4e'); grad.addColorStop(1, '#081a33'); }
  else if (sky === 'storm') { grad.addColorStop(0, '#3d5a63'); grad.addColorStop(0.4, '#2b4750'); grad.addColorStop(1, '#16282f'); }
  else { grad.addColorStop(0, '#e8905a'); grad.addColorStop(0.22, '#2e7d8c'); grad.addColorStop(0.6, '#17617c'); grad.addColorStop(1, '#0b3d5c'); }
  ctx.fillStyle = grad; ctx.fillRect(0, 300, W, H - 300);
  // Sun glitter path down the middle.
  if (sky === 'dusk') {
    for (let i = 0; i < 90; i++) {
      const y = 308 + Math.pow(hash2(i, 53), 1.6) * 390;
      const spread = 26 + (y - 300) * 0.55;
      const x = 640 + (hash2(i, 59) - 0.5) * 2 * spread + Math.sin(tick * 2 + i) * 5;
      const len = 8 + hash2(i, 61) * (10 + (y - 300) * 0.09);
      ctx.strokeStyle = `rgba(255,${190 + (hash2(i, 67) * 50) | 0},110,${0.35 + hash2(i, 71) * 0.5})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }
  // Moon glitter column at night.
  if (sky === 'night') {
    for (let i = 0; i < 70; i++) {
      const y = 312 + Math.pow(hash2(i, 57), 1.5) * 380;
      const spread = 20 + (y - 300) * 0.4;
      const x = 1010 + (hash2(i, 59) - 0.5) * 2 * spread + Math.sin(tick * 2 + i) * 5;
      ctx.strokeStyle = `rgba(200,225,255,${0.2 + hash2(i, 63) * 0.45})`;
      ctx.lineWidth = 1.5;
      const len = 7 + hash2(i, 65) * 16;
      ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
    }
  }
  // Perspective swell bands rolling toward the camera.
  for (let i = 0; i < 16; i++) {
    const t = ((i / 16 + tick * 0.014) % 1);
    const y = 308 + Math.pow(t, 2.1) * 400;
    ctx.strokeStyle = sky === 'storm' ? 'rgba(220,240,245,.16)' : 'rgba(190,235,240,.08)';
    ctx.lineWidth = 1 + t * 3.2;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 64) {
      const yy = y + Math.sin(x * 0.012 + i * 2.4 + tick * 1.2) * (1.5 + t * 5);
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Wave sparkle + whitecap flecks everywhere.
  for (let i = 0; i < 170; i++) {
    const y = 322 + Math.pow(hash2(i, 73), 1.35) * 385;
    const x = hash2(i, 79) * W + Math.sin(tick * 1.4 + i * 2) * 9;
    const len = 5 + (y - 320) * 0.06 + hash2(i, 81) * 12;
    ctx.strokeStyle = sky === 'night' ? `rgba(170,205,255,${0.14 + hash2(i, 85) * 0.3})`
      : `rgba(215,248,255,${0.16 + hash2(i, 85) * 0.34})`;
    ctx.lineWidth = 1 + (y - 320) / 260;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - len * 0.06); ctx.stroke();
  }
  // Dark current patches for depth.
  for (let i = 0; i < 12; i++) {
    const x = hash2(i, 87) * W, y = 380 + hash2(i, 91) * 300;
    const g2 = ctx.createRadialGradient(x, y, 4, x, y, 120 + hash2(i, 93) * 160);
    g2.addColorStop(0, 'rgba(4,34,56,.20)'); g2.addColorStop(1, 'rgba(4,34,56,0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.ellipse(x, y, 190, 44, 0, 0, 7); ctx.fill();
  }
}

function drawTerrain(ctx, g, project, fwd, right, sky) {
  const rows = [];
  for (let i = 0; i <= 48; i++) rows.push(120 * Math.pow(1.112, i));
  const cols = 72;
  const grid = rows.map((f) => {
    const pts = [];
    for (let j = 0; j <= cols; j++) {
      const r = (j / cols - 0.5) * 2.7 * f;
      const x = g.x + fwd.x * f + right.x * r;
      const z = g.z + fwd.z * f + right.z * r;
      const h = islandHeight(x, z);
      pts.push({ p: project(x, z, Math.max(0, h)), h, x, z });
    }
    return pts;
  });
  for (let i = rows.length - 2; i >= 0; i--) {
    for (let j = 0; j < cols; j++) {
      const a = grid[i][j], b = grid[i][j + 1], c = grid[i + 1][j + 1], d = grid[i + 1][j];
      const hAvg = (a.h + b.h + c.h + d.h) / 4;
      if (hAvg < 1.5) continue;
      if (!a.p || !b.p || !c.p || !d.p) continue;
      const slope = Math.abs(c.h - a.h) / Math.max(60, rows[i + 1] - rows[i]);
      // Directional sun: west-facing facets glow, east facets fall to shade.
      const sunFace = (b.h - a.h) / Math.max(40, rows[i] * 0.075);
      const lit = Math.max(-0.55, Math.min(0.55, sunFace * 0.5));
      ctx.fillStyle = terrainColor(hAvg + (hash2(j * 3.1, i * 7.7) - 0.5) * 26, slope - lit, sky);
      ctx.beginPath();
      ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
      ctx.lineTo(c.p.x, c.p.y); ctx.lineTo(d.p.x, d.p.y);
      ctx.closePath(); ctx.fill();
      // Foam edge where land meets water.
      if (hAvg < 9) {
        ctx.strokeStyle = 'rgba(255,250,235,.4)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
    }
  }
  // Jungle canopy texture: thousands of shaded tree crowns on the slopes.
  for (let i = 0; i < 900; i++) {
    const f = 340 + Math.pow(hash2(i, 83), 1.65) * 9200;
    const r = (hash2(i, 89) - 0.5) * 2.3 * f;
    const x = g.x + fwd.x * f + right.x * r;
    const z = g.z + fwd.z * f + right.z * r;
    const h = islandHeight(x, z);
    if (h < 10) continue;
    const p = project(x, z, h + 5);
    if (!p || p.x < -20 || p.x > W + 20) continue;
    const s = Math.min(9, Math.max(0.9, p.scale * 16));
    const tone = hash2(i, 95);
    ctx.fillStyle = sky === 'night' ? `rgba(10,44,40,${0.55 + tone * 0.4})`
      : sky === 'storm' ? `rgba(24,66,52,${0.6 + tone * 0.35})`
      : tone > 0.72 ? 'rgba(140,170,74,.9)' : tone > 0.4 ? 'rgba(38,112,62,.92)' : 'rgba(16,80,48,.94)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, s, s * 0.66, 0, 0, 7); ctx.fill();
    if (s > 2.6 && sky === 'dusk') {
      ctx.fillStyle = 'rgba(255,196,110,.5)';
      ctx.beginPath(); ctx.ellipse(p.x - s * 0.3, p.y - s * 0.3, s * 0.45, s * 0.3, 0, 0, 7); ctx.fill();
    }
  }
  // Palm silhouettes along the shoreline.
  for (let i = 0; i < 90; i++) {
    const f = 600 + hash2(i, 97) * 7000;
    const r = (hash2(i, 99) - 0.5) * 2.1 * f;
    const x = g.x + fwd.x * f + right.x * r;
    const z = g.z + fwd.z * f + right.z * r;
    const h = islandHeight(x, z);
    if (h < 2 || h > 42) continue;
    const p = project(x, z, h + 3);
    if (!p) continue;
    const s = Math.min(15, Math.max(2.4, p.scale * 30));
    ctx.strokeStyle = sky === 'dusk' ? 'rgba(24,66,44,.92)' : 'rgba(8,30,36,.92)';
    ctx.lineWidth = Math.max(1, s * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + s * 0.24, p.y - s * 0.7, p.x + s * 0.42, p.y - s * 1.12); ctx.stroke();
    ctx.lineWidth = Math.max(0.9, s * 0.1);
    for (let fr = 0; fr < 6; fr++) {
      const a = -2.7 + fr * 0.52;
      ctx.beginPath(); ctx.moveTo(p.x + s * 0.42, p.y - s * 1.12);
      ctx.quadraticCurveTo(p.x + s * 0.42 + Math.cos(a) * s * 0.62, p.y - s * 1.12 + Math.sin(a) * s * 0.5 - s * 0.22,
        p.x + s * 0.42 + Math.cos(a) * s * 0.95, p.y - s * 1.12 + Math.sin(a) * s * 0.72 + s * 0.3);
      ctx.stroke();
    }
  }
  // Village lights sprinkled through the coastal green.
  for (let i = 0; i < 170; i++) {
    const f = 700 + hash2(i, 103) * 9000;
    const r = (hash2(i, 107) - 0.5) * 2.2 * f;
    const x = g.x + fwd.x * f + right.x * r;
    const z = g.z + fwd.z * f + right.z * r;
    const h = islandHeight(x, z);
    if (h < 8 || h > 150) continue;
    const p = project(x, z, h + 4);
    if (!p) continue;
    const s = Math.min(2.8, Math.max(0.8, p.scale * 4.4));
    ctx.fillStyle = sky === 'dusk' ? 'rgba(255,214,140,.9)' : 'rgba(255,205,120,.98)';
    ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, 7); ctx.fill();
  }
  // Atmospheric haze sheet over the far islands.
  const hz = ctx.createLinearGradient(0, 250, 0, 430);
  hz.addColorStop(0, sky === 'dusk' ? 'rgba(255,170,110,.20)' : 'rgba(140,170,200,.14)');
  hz.addColorStop(1, 'rgba(255,170,110,0)');
  ctx.fillStyle = hz; ctx.fillRect(0, 250, W, 180);
}

function drawObjects(ctx, g, project, tick, sky) {
  const objs = [];
  for (const h of HARBOURS) objs.push({ kind: 'harbour', ...h });
  const showBeacons = g.scene !== 'rescue' && g.scene !== 'landing';
  for (let i = g.beaconsHit; showBeacons && i < Math.min(64, g.beaconsHit + 3); i++) {
    objs.push({ kind: 'beacon', idx: i, ...BEACONS[i] });
  }
  for (let i = 0; i < 14; i++) {
    objs.push({
      kind: 'boat', x: Math.sin(i * 2.7) * 5200, z: 3000 + i * 2700,
      name: 'boat',
    });
  }
  objs.sort((a, b) => Math.hypot(b.x - g.x, b.z - g.z) - Math.hypot(a.x - g.x, a.z - g.z));
  for (const o of objs) {
    if (o.kind === 'beacon') drawBeacon(ctx, g, project, o, tick);
    else if (o.kind === 'harbour') drawHarbour(ctx, project, o, tick, sky, g);
    else drawBoat(ctx, project, o, tick, sky);
  }
}

function drawBeacon(ctx, g, project, b, tick) {
  const p = project(b.x, b.z, b.alt);
  if (!p || p.f > 12000) return;
  const active = b.idx === g.beaconsHit;
  const r = Math.max(7, (b.wide / p.f) * 880);
  const pulse = 1 + Math.sin(tick * 4) * 0.03;
  ctx.save();
  ctx.shadowColor = active ? '#ffd34d' : '#37e0c8';
  ctx.shadowBlur = active ? 26 : 12;
  ctx.strokeStyle = active ? '#ffd34d' : 'rgba(80,230,210,.85)';
  ctx.lineWidth = Math.max(2, r * 0.055);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = Math.max(1, r * 0.02);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9, r * 0.85, 0, 0, 7); ctx.stroke();
  // Chevrons pointing through the ring.
  ctx.fillStyle = active ? '#ffe89a' : 'rgba(160,255,240,.8)';
  const cs = Math.max(4, r * 0.16);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x + s * r * 0.62, p.y - cs);
    ctx.lineTo(p.x + s * r * 0.62 + cs * 0.9, p.y);
    ctx.lineTo(p.x + s * r * 0.62, p.y + cs);
    ctx.closePath(); ctx.fill();
  }
  // Orbiting light motes + vertical guide pillar through the ring.
  if (r > 18) {
    ctx.strokeStyle = active ? 'rgba(255,211,77,.13)' : 'rgba(80,230,210,.07)';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - r * 2.1); ctx.lineTo(p.x, p.y + r * 2.1); ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const a = tick * 1.6 + i * (Math.PI * 2 / 14);
      const mx = p.x + Math.cos(a) * r * 1.07, my = p.y + Math.sin(a) * r * 1.0;
      ctx.fillStyle = active ? 'rgba(255,227,150,.95)' : 'rgba(160,255,240,.9)';
      ctx.beginPath(); ctx.arc(mx, my, Math.max(1.6, r * 0.028), 0, 7); ctx.fill();
    }
  }
  if (active && r > 26) {
    ctx.font = '700 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,24,38,.78)';
    const label = `BEACON ${b.idx + 1} / 64`;
    const w = ctx.measureText(label).width + 22;
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - r - 34, w, 24, 12); ctx.fill();
    ctx.fillStyle = '#ffe89a'; ctx.fillText(label, p.x, p.y - r - 17);
  }
  ctx.restore();
}

function drawHarbour(ctx, project, h, tick, sky, g) {
  const base = project(h.x, h.z, 0);
  if (!base || base.f > 15000) return;
  const s = base.scale;
  // Pier.
  ctx.strokeStyle = 'rgba(70,48,34,.95)'; ctx.lineWidth = Math.max(1.5, s * 16);
  ctx.beginPath(); ctx.moveTo(base.x - s * 320, base.y + s * 30);
  ctx.lineTo(base.x + s * 380, base.y - s * 10); ctx.stroke();
  // String lights sagging along the pier.
  if (base.f < 9000) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const lx = base.x - s * 320 + t * s * 700;
      const ly = base.y + s * 30 - t * s * 40 + Math.sin(t * Math.PI * 4) * s * 14;
      ctx.fillStyle = i % 2 ? '#ffd98a' : '#ffb347';
      ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.3, s * 7), 0, 7); ctx.fill();
      if (sky !== 'dusk') {
        ctx.fillStyle = 'rgba(255,205,120,.22)';
        ctx.fillRect(lx - 1, ly + 4, 2, Math.max(6, s * 90));
      }
    }
  }
  // Houses with lit windows and roofs.
  for (let i = 0; i < 20; i++) {
    const hx = h.x + (hash2(i, h.z) - 0.5) * 900;
    const hz = h.z + (hash2(i, h.x) - 0.5) * 700;
    const hh = Math.max(6, islandHeight(hx, hz));
    const p = project(hx, hz, hh);
    if (!p) continue;
    const w = Math.max(3, p.scale * 95), bh = Math.max(3, p.scale * (70 + hash2(i, 3) * 90));
    ctx.fillStyle = sky === 'dusk' ? '#f2e3c8' : '#c9d4e4';
    ctx.fillRect(p.x - w / 2, p.y - bh, w, bh);
    ctx.fillStyle = i % 3 ? '#b84a32' : '#14666b';
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - bh); ctx.lineTo(p.x, p.y - bh - w * 0.42);
    ctx.lineTo(p.x + w * 0.62, p.y - bh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    const cols = Math.max(1, Math.floor(w / 9));
    for (let cix = 0; cix < cols; cix++) {
      if (hash2(i * 9 + cix, 5) > 0.45) {
        ctx.fillRect(p.x - w / 2 + 3 + cix * 9, p.y - bh + 5 + (cix % 2) * 10, 3.4, 4.4);
      }
    }
  }
  // Lighthouse + sweeping beam at night.
  const lp = project(h.x + 420, h.z + 260, 0);
  if (lp) {
    const lh = Math.max(8, lp.scale * 300), lw = Math.max(3, lp.scale * 52);
    for (let band = 0; band < 4; band++) {
      ctx.fillStyle = band % 2 ? '#e8eef4' : '#d63a2f';
      ctx.fillRect(lp.x - lw / 2 + band * lw * 0.05, lp.y - lh + band * lh / 4, lw - band * lw * 0.1, lh / 4);
    }
    const glow = ctx.createRadialGradient(lp.x, lp.y - lh, 2, lp.x, lp.y - lh, Math.max(14, lp.scale * 260));
    glow.addColorStop(0, 'rgba(255,240,190,.95)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lp.x, lp.y - lh, Math.max(14, lp.scale * 260), 0, 7); ctx.fill();
    if (sky === 'night') {
      const a = Math.sin(tick * 0.8) * 0.7;
      ctx.fillStyle = 'rgba(255,240,190,.16)';
      ctx.beginPath(); ctx.moveTo(lp.x, lp.y - lh);
      ctx.lineTo(lp.x + Math.cos(a) * 520, lp.y - lh + Math.sin(a) * 180 - 30);
      ctx.lineTo(lp.x + Math.cos(a) * 520, lp.y - lh + Math.sin(a) * 180 + 46);
      ctx.closePath(); ctx.fill();
    }
  }
  if (base.f < 9000 && base.x > 90 && base.x < 1190 && g.scene !== 'landing') {
    ctx.font = '700 14px system-ui'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
    ctx.fillText(h.name.toUpperCase(), base.x, base.y - Math.max(18, s * 360));
    ctx.shadowBlur = 0;
  }
}

function drawBoat(ctx, project, b, tick, sky) {
  const p = project(b.x, b.z, 0);
  if (!p || p.f > 11000) return;
  const s = Math.max(2, p.scale * 130);
  ctx.fillStyle = '#20303e';
  ctx.beginPath();
  ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
  ctx.lineTo(p.x + s * 0.72, p.y + s * 0.34); ctx.lineTo(p.x - s * 0.72, p.y + s * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8eef4'; ctx.fillRect(p.x - s * 0.3, p.y - s * 0.55, s * 0.6, s * 0.55);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(p.x - s * 2.2, p.y + s * 0.42);
  ctx.quadraticCurveTo(p.x, p.y + s * 0.62, p.x + s * 2.2, p.y + s * 0.42); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.72, Math.max(1.6, s * 0.09), 0, 7); ctx.fill();
}

// Detailed twin-float seaplane, rear three-quarter chase view.
function drawSeaplane(ctx, g, tick, scene) {
  const cx = scene === 'landing' ? 560 : 640;
  const cy = scene === 'landing' ? 486 : 468;
  const sc = scene === 'rescue' ? 0.92 : 1.06;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((g.bank * Math.PI / 180) * 0.72);
  ctx.scale(sc, sc);
  // Soft shadow blob on water far below (chase only).
  if (scene === 'chase') {
    ctx.fillStyle = 'rgba(4,30,48,.28)';
    ctx.beginPath(); ctx.ellipse(26, 196, 210, 26, 0, 0, 7); ctx.fill();
  }
  // Tailplane + fin, shaded with rudder hinge and rescue band.
  poly(ctx, [[-126, 30], [-34, 14], [34, 14], [126, 30], [110, 54], [-110, 54]], '#0b4a56');
  poly(ctx, [[-126, 30], [-34, 14], [34, 14], [126, 30], [118, 40], [-118, 40]], '#17707e');
  poly(ctx, [[-126, 30], [-96, 24], [-92, 46], [-110, 54]], '#ff7a3c');
  poly(ctx, [[126, 30], [96, 24], [92, 46], [110, 54]], '#ff7a3c');
  const finGrad = ctx.createLinearGradient(-16, 0, 24, 0);
  finGrad.addColorStop(0, '#d65a28'); finGrad.addColorStop(0.5, '#ff8a4a'); finGrad.addColorStop(1, '#b84a22');
  poly(ctx, [[-16, 28], [-4, -70], [10, -74], [24, 22], [8, 42], [-10, 42]], finGrad);
  ctx.strokeStyle = 'rgba(90,34,14,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, -66); ctx.lineTo(20, 26); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('B9', 1, -14);
  ctx.font = '800 9px system-ui'; ctx.fillText('RESCUE', 1, 2);
  // Main wing, tapered with dihedral, orange tips, panel lines.
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, '#0d5563'); wingGrad.addColorStop(0.5, '#f4f7f5');
  wingGrad.addColorStop(1, '#0d5563');
  // Wing underside shadow slab first, so the wing has thickness.
  poly(ctx, [[-344, -8], [-52, -48], [52, -48], [344, -8], [330, 12], [52, -18], [-52, -18], [-330, 12]], 'rgba(10,44,56,.85)');
  poly(ctx, [[-344, -18], [-52, -62], [52, -62], [344, -18], [330, 2], [52, -30], [-52, -30], [-330, 2]], wingGrad);
  // Sunlit leading edge highlight.
  ctx.strokeStyle = 'rgba(255,214,150,.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-338, -20); ctx.lineTo(-52, -62); ctx.lineTo(52, -62); ctx.lineTo(338, -20); ctx.stroke();
  poly(ctx, [[-344, -18], [-276, -30], [-272, -6], [-330, 2]], '#ff7a3c');
  poly(ctx, [[344, -18], [276, -30], [272, -6], [330, 2]], '#ff7a3c');
  // Aileron/flap hinge lines, spar stripe, rivet rows, walkway.
  ctx.strokeStyle = 'rgba(20,60,74,.4)'; ctx.lineWidth = 2;
  for (const x of [-252, -196, -140, -84, 84, 140, 196, 252]) {
    ctx.beginPath(); ctx.moveTo(x, -56 + Math.abs(x) * 0.06);
    ctx.lineTo(x * 0.98, -20 + Math.abs(x) * 0.035); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(15,95,107,.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-318, -12); ctx.lineTo(-56, -42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(318, -12); ctx.lineTo(56, -42); ctx.stroke();
  ctx.fillStyle = 'rgba(20,60,74,.5)';
  for (let i = 0; i < 26; i++) {
    const x = -312 + i * 25;
    if (Math.abs(x) < 58) continue;
    ctx.beginPath(); ctx.arc(x, -34 + Math.abs(x) * 0.045, 1.7, 0, 7); ctx.fill();
  }
  // Wing struts down to the floats.
  ctx.strokeStyle = '#2a4a56'; ctx.lineWidth = 6;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * 150, -26); ctx.lineTo(s * 88, 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 96, -34); ctx.lineTo(s * 84, 58); ctx.stroke();
  }
  // Navigation lights.
  glowDot(ctx, -330, -22, '#ff4040'); glowDot(ctx, 330, -22, '#38ff88');
  // Fuselage: shaded tube tapering to tail, cheatline, windows.
  const fus = ctx.createLinearGradient(-52, 0, 52, 0);
  fus.addColorStop(0, '#9fb6bd'); fus.addColorStop(0.32, '#ffffff');
  fus.addColorStop(0.62, '#e8f0f0'); fus.addColorStop(1, '#7e99a2');
  poly(ctx, [[-46, -64], [46, -64], [38, 8], [16, 58], [-16, 58], [-38, 8]], fus);
  // Dorsal spine highlight + belly shade for tube volume.
  poly(ctx, [[-13, -64], [13, -64], [9, 40], [-9, 40]], 'rgba(255,255,255,.55)');
  poly(ctx, [[-38, 8], [38, 8], [16, 58], [-16, 58]], 'rgba(70,104,118,.35)');
  poly(ctx, [[-44, -18], [44, -18], [40, 2], [-40, 2]], '#ff7a3c');
  poly(ctx, [[-44, -18], [44, -18], [43, -11], [-43, -11]], '#ffb347');
  // Cabin windows, door outline, rescue cross roundel.
  ctx.fillStyle = 'rgba(23,61,82,.85)';
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.roundRect(s * 34 - 4.5, -50 + i * 12, 9, 6.5, 3); ctx.fill();
    }
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24, 24, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#e23a2e';
  ctx.fillRect(24 - 3, 24 - 9, 6, 18); ctx.fillRect(24 - 9, 24 - 3, 18, 6);
  ctx.fillStyle = '#12303e'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('PK-BNY', 0, -34);
  // Canopy glass with sky reflection.
  const can = ctx.createLinearGradient(-40, -96, 40, -58);
  can.addColorStop(0, '#bfe9ff'); can.addColorStop(0.5, '#2e6d8f'); can.addColorStop(1, '#123a52');
  poly(ctx, [[-40, -58], [-26, -94], [26, -94], [40, -58]], can);
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, -90); ctx.lineTo(-6, -62); ctx.stroke();
  // Engine cowling + spinning prop disc ahead of the nose.
  ctx.fillStyle = '#0f5f6b';
  ctx.beginPath(); ctx.ellipse(0, -104, 34, 22, 0, 0, 7); ctx.fill();
  ctx.save();
  ctx.translate(0, -112);
  ctx.fillStyle = 'rgba(220,235,240,.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,250,.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, 7); ctx.stroke();
  const a = tick * 34;
  ctx.strokeStyle = 'rgba(30,40,48,.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const t = a + i * 2.094;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t) * 112, Math.sin(t) * 27); ctx.stroke();
  }
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
  ctx.restore();
  // Floats on struts.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = '#33525e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(s * 26, 8); ctx.lineTo(s * 86, 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 92, -22); ctx.lineTo(s * 88, 64); ctx.stroke();
    const fg = ctx.createLinearGradient(s * 60, 0, s * 116, 0);
    fg.addColorStop(0, '#0d5563'); fg.addColorStop(0.55, '#f4f7f5'); fg.addColorStop(1, '#ff7a3c');
    poly(ctx, [[s * 48, 62], [s * 128, 54], [s * 138, 72], [s * 118, 90], [s * 58, 88]], fg);
    // Float deck stripe, step, water rudder, cleats.
    poly(ctx, [[s * 52, 64], [s * 124, 57], [s * 126, 63], [s * 54, 70]], '#ff7a3c');
    ctx.strokeStyle = 'rgba(20,60,74,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s * 88, 60); ctx.lineTo(s * 90, 88); ctx.stroke();
    poly(ctx, [[s * 56, 88], [s * 44, 104], [s * 62, 104]], '#0f5f6b');
    ctx.fillStyle = '#33525e';
    ctx.beginPath(); ctx.arc(s * 108, 60, 3, 0, 7); ctx.arc(s * 70, 63, 3, 0, 7); ctx.fill();
  }
  // Rescue hoist arm on the right side.
  if (scene === 'rescue') {
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(38, -34); ctx.lineTo(150, -18); ctx.stroke();
  }
  ctx.restore();
}

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

function glowDot(ctx, x, y, color) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, 22);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
}

function drawCockpit(ctx, g, tick) {
  // Windshield pillars.
  ctx.fillStyle = '#101c26';
  poly(ctx, [[0, 720], [0, 90], [150, 720]], '#101c26');
  poly(ctx, [[1280, 720], [1280, 90], [1130, 720]], '#101c26');
  ctx.fillRect(0, 0, W, 54);
  ctx.fillRect(626, 54, 28, 190);
  // Rain on glass.
  ctx.strokeStyle = 'rgba(200,230,255,.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const x = hash2(i, 97) * W;
    const y = ((hash2(i, 101) * 520 + tick * 260) % 520) + 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 30); ctx.stroke();
  }
  // Glareshield + instrument panel with lit dials.
  const panel = ctx.createLinearGradient(0, 500, 0, 720);
  panel.addColorStop(0, '#2b3d4a'); panel.addColorStop(1, '#0d1720');
  ctx.fillStyle = panel;
  ctx.beginPath(); ctx.moveTo(90, 720); ctx.lineTo(190, 512);
  ctx.quadraticCurveTo(640, 462, 1090, 512); ctx.lineTo(1190, 720);
  ctx.closePath(); ctx.fill();
  const dials = [
    ['ALT', Math.round(g.alt), 'm'], ['IAS', Math.round(g.speed), 'kt'],
    ['HDG', String(Math.round(g.hdg)).padStart(3, '0'), '°'],
    ['VSI', g.vario.toFixed(1), 'm/s'], ['FUEL', Math.round(g.fuel), '%'],
    ['HULL', Math.round(g.hull), '%'],
  ];
  dials.forEach((d, i) => {
    const x = 286 + i * 128, y = 606;
    ctx.fillStyle = '#060d14'; ctx.beginPath(); ctx.arc(x, y, 47, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 47, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * ((i * 37) % 10) / 10)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 41, 0, 7); ctx.stroke();
    // Tick ring + needle + bezel screws.
    ctx.strokeStyle = 'rgba(232,242,246,.65)'; ctx.lineWidth = 2;
    for (let t = 0; t < 12; t++) {
      const a = t * Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 35, y + Math.sin(a) * 35);
      ctx.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
      ctx.stroke();
    }
    const na = Math.PI * (0.75 + 1.5 * ((i * 37) % 10) / 10);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(na) * 30, y + Math.sin(na) * 30); ctx.stroke();
    ctx.fillStyle = '#9fb6bd';
    for (const [sx, sy] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) {
      ctx.beginPath(); ctx.arc(x + sx * 0.82, y + sy * 0.82, 2.6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = '800 25px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(d[1]), x, y + 4);
    ctx.font = '700 13px system-ui'; ctx.fillStyle = '#9fd8e8';
    ctx.fillText(`${d[0]} ${d[2]}`, x, y + 26);
  });
  // Yoke.
  ctx.strokeStyle = '#060d14'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(640, 720); ctx.lineTo(640, 636); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(548, 612); ctx.quadraticCurveTo(640, 648, 732, 612); ctx.stroke();
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(640, 634, 15, 0, 7); ctx.fill();
  // Throttle quadrant.
  ctx.fillStyle = '#060d14'; ctx.beginPath(); ctx.roundRect(1010, 586, 120, 104, 14); ctx.fill();
  ctx.strokeStyle = '#9fd8e8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(1042, 676); ctx.lineTo(1042 + g.throttle * 34, 606); ctx.stroke();
  ctx.fillStyle = '#ff7a3c'; ctx.beginPath();
  ctx.arc(1042 + g.throttle * 34, 606, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', 1070, 706);
}

function drawRescue(ctx, g, tick) {
  // Searchlight cone to the boat, winch cable + survivor.
  const boatX = 930, boatY = 622;
  const cone = ctx.createLinearGradient(700, 450, boatX, boatY);
  cone.addColorStop(0, 'rgba(255,246,200,.34)'); cone.addColorStop(1, 'rgba(255,246,200,.05)');
  ctx.fillStyle = cone;
  ctx.beginPath(); ctx.moveTo(700, 450); ctx.lineTo(boatX - 150, boatY + 30);
  ctx.lineTo(boatX + 170, boatY + 30); ctx.closePath(); ctx.fill();
  // Boat hull, mast, flare.
  ctx.fillStyle = '#16262f';
  poly(ctx, [[boatX - 150, boatY], [boatX + 150, boatY], [boatX + 104, boatY + 42], [boatX - 104, boatY + 42]], '#16262f');
  ctx.fillStyle = '#e8eef4'; ctx.fillRect(boatX - 44, boatY - 52, 88, 52);
  ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(boatX + 62, boatY); ctx.lineTo(boatX + 62, boatY - 118); ctx.stroke();
  glowDot(ctx, boatX + 62, boatY - 124, '#ff5040');
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 5; i++) ctx.fillRect(boatX - 34 + i * 17, boatY - 38, 9, 11);
  // Cable from hoist arm to survivor mid-air.
  const sway = Math.sin(tick * 1.7) * 16;
  const sx = 812 + sway, sy = 548 + Math.sin(tick * 2.3) * 5;
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(778, 438);
  ctx.quadraticCurveTo(806, 496, sx, sy - 26); ctx.stroke();
  // Survivor in orange suit + rescue strop.
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.arc(sx, sy - 14, 11, 0, 7); ctx.fill();
  ctx.fillRect(sx - 9, sy - 4, 18, 34);
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx - 16, sy - 22); ctx.lineTo(sx + 16, sy + 14); ctx.stroke();
  ctx.font = '800 16px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 6;
  ctx.fillText('SURVIVOR ON THE HOOK', 700, boatY + 72);
  ctx.shadowBlur = 0;
}

function drawSpray(ctx, tick) {
  // Twin spray rooster tails + wake V behind the floats.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 42; i++) {
      const t = hash2(i, s > 0 ? 103 : 107);
      const x = 560 + s * (70 + t * 190) + Math.sin(tick * 9 + i) * 7;
      const y = 574 - Math.sin(t * Math.PI) * 74 + hash2(i, 109) * 26;
      ctx.fillStyle = `rgba(240,250,255,${0.75 - t * 0.45})`;
      ctx.beginPath(); ctx.arc(x, y, 3 + t * 8, 0, 7); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(240,250,255,.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(492, 586); ctx.lineTo(120, 700); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(628, 586); ctx.lineTo(1010, 700); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,250,255,.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(520, 592); ctx.lineTo(300, 700); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(600, 592); ctx.lineTo(830, 700); ctx.stroke();
}

function drawRain(ctx, tick, alpha) {
  ctx.strokeStyle = `rgba(205,232,255,${alpha})`; ctx.lineWidth = 2;
  for (let i = 0; i < 110; i++) {
    const x = (hash2(i, 113) * 1400 + tick * 190) % 1400 - 60;
    const y = (hash2(i, 127) * 760 + tick * 720) % 760;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 13, y + 42); ctx.stroke();
  }
}

function vignette(ctx) {
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,10,20,.38)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
