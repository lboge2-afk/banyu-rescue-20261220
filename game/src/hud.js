// Slim edge HUD: the flight fills the frame, instruments hug the corners.
import { AIRFRAMES, REFITS, SORTIES } from './config.js';
import { progressLine } from './missions.js';

export function drawHud(ctx, g, windKt, opts = {}) {
  const s = SORTIES[g.sortie];
  ctx.save();
  // Top bar: title left, sortie right, compass centre.
  bar(ctx, 18, 16, 430, 54);
  ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(50, 43, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('B9', 50, 49);
  ctx.textAlign = 'left'; ctx.font = '800 25px system-ui';
  ctx.fillText('Banyu Rescue', 78, 42);
  ctx.font = '700 12.5px system-ui'; ctx.fillStyle = '#9fd8e8';
  ctx.fillText('16 SORTIES · 64 BEACONS · 8 HARBOURS · 6 STORMS', 78, 61);

  bar(ctx, 858, 16, 404, 54);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd34d'; ctx.font = '800 20px system-ui';
  ctx.fillText(`SORTIE ${g.sortie + 1}/16 — ${s.name}`, 1242, 42);
  ctx.font = '600 13.5px system-ui'; ctx.fillStyle = '#e8f2f6';
  ctx.fillText(s.task, 1242, 61);

  // Compass strip.
  bar(ctx, 492, 16, 296, 34);
  ctx.textAlign = 'center'; ctx.font = '700 14px system-ui';
  for (let d = -40; d <= 40; d += 10) {
    const h = ((Math.round(g.hdg) + d) % 360 + 360) % 360;
    const label = h === 0 ? 'N' : h === 90 ? 'E' : h === 180 ? 'S' : h === 270 ? 'W'
      : String(Math.round(h / 10)).padStart(2, '0');
    ctx.fillStyle = d === 0 ? '#ffd34d' : 'rgba(232,242,246,.75)';
    ctx.fillText(label, 640 + d * 3.4, 39);
  }
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.moveTo(632, 52); ctx.lineTo(648, 52); ctx.lineTo(640, 62);
  ctx.closePath(); ctx.fill();

  // Objective pill under compass.
  const prog = `${progressLine(g)} · wind ${windKt} kt`;
  ctx.font = '800 15px system-ui';
  const w = ctx.measureText(prog).width + 36;
  bar(ctx, 640 - w / 2, 68, w, 32);
  ctx.fillStyle = '#aef2df'; ctx.textAlign = 'center';
  ctx.fillText(prog, 640, 89);

  // Bottom-left flight data, bottom-right aircraft state.
  if (g.scene !== 'cockpit') {
    bar(ctx, 18, 596, 318, 106);
    dataRow(ctx, 38, 632, 'ALT', `${Math.round(g.alt)} m`, '#ffd34d');
    dataRow(ctx, 196, 632, 'IAS', `${Math.round(g.speed)} kt`, '#9fd8e8');
    dataRow(ctx, 38, 682, 'VSI', `${g.vario >= 0 ? '+' : ''}${g.vario.toFixed(1)} m/s`, '#aef2df');
    dataRow(ctx, 196, 682, 'HDG', `${String(Math.round(g.hdg)).padStart(3, '0')}°`, '#fff');

    bar(ctx, 944, 596, 318, 106);
    meter(ctx, 964, 622, 'FUEL', g.fuel, g.fuel < 22 ? '#ff5040' : '#ffb347');
    meter(ctx, 964, 656, 'HULL', g.hull, g.hull < 45 ? '#ff5040' : '#38d8a8');
    ctx.textAlign = 'left'; ctx.font = '700 13px system-ui'; ctx.fillStyle = '#e8f2f6';
    ctx.fillText(`THROTTLE ${Math.round(g.throttle * 100)}% · ABOARD ${g.aboard}`, 964, 692);
  }

  if (g.scene === 'rescue') { if (opts.grade) drawGrade(ctx, opts.grade); if (opts.board) drawBoard(ctx, g); ctx.restore(); return; }
  // Route strip: 64 beacon dots, harbour ticks, plane marker — depth at a glance.
  bar(ctx, 392, 668, 496, 38);
  ctx.strokeStyle = 'rgba(159,216,232,.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(416, 690);
  for (let i = 0; i <= 32; i++) {
    ctx.lineTo(416 + i * 14.4, 690 + Math.sin(i * 0.55) * 6);
  }
  ctx.stroke();
  for (let i = 0; i < 64; i++) {
    const x = 416 + i * 7.2, y = 690 + Math.sin(i * 0.275) * 6;
    ctx.fillStyle = i < g.beaconsHit ? '#38d8a8' : i === g.beaconsHit ? '#ffd34d' : 'rgba(232,242,246,.45)';
    ctx.beginPath(); ctx.arc(x, y, i === g.beaconsHit ? 4.4 : 2.4, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 8; i++) {
    const x = 416 + i * 64.6;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(x, 676); ctx.lineTo(x + 5, 684); ctx.lineTo(x - 5, 684); ctx.closePath(); ctx.fill();
  }
  ctx.textAlign = 'center'; ctx.font = '700 10.5px system-ui'; ctx.fillStyle = 'rgba(232,242,246,.8)';
  ctx.fillText('ROUTE · 64 BEACONS · 8 HARBOURS', 640, 682 - 8);

  if (opts.grade) drawGrade(ctx, opts.grade);
  if (opts.board) drawBoard(ctx, g);
  ctx.restore();
}

function bar(ctx, x, y, w, h) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(16,38,54,.66)');
  grad.addColorStop(1, 'rgba(6,18,30,.62)');
  ctx.fillStyle = grad;
  ctx.strokeStyle = 'rgba(159,216,232,.4)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 12, y + 1.5); ctx.lineTo(x + w - 12, y + 1.5); ctx.stroke();
}

function dataRow(ctx, x, y, label, value, color) {
  ctx.textAlign = 'left';
  ctx.font = '700 12px system-ui'; ctx.fillStyle = 'rgba(232,242,246,.72)';
  ctx.fillText(label, x, y - 20);
  ctx.font = '800 27px system-ui'; ctx.fillStyle = color;
  ctx.fillText(value, x, y + 6);
}

function meter(ctx, x, y, label, pct, color) {
  ctx.textAlign = 'left'; ctx.font = '700 12px system-ui';
  ctx.fillStyle = 'rgba(232,242,246,.8)';
  ctx.fillText(`${label} ${Math.round(pct)}%`, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.roundRect(x + 86, y - 9, 192, 13, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 86, y - 9, 192 * Math.max(0, Math.min(1, pct / 100)), 13, 7); ctx.fill();
}

function drawGrade(ctx, grade) {
  bar(ctx, 962, 112, 300, 196);
  ctx.textAlign = 'center';
  ctx.font = '800 19px system-ui'; ctx.fillStyle = '#fff';
  ctx.fillText('WATER LANDING', 1112, 140);
  ctx.strokeStyle = '#38d8a8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(1036, 196, 32, 0, 7); ctx.stroke();
  ctx.font = '900 44px system-ui'; ctx.fillStyle = '#aef2df';
  ctx.fillText(grade.grade, 1036, 211);
  ctx.textAlign = 'left'; ctx.font = '700 13.5px system-ui'; ctx.fillStyle = '#e8f2f6';
  const rows = [['TOUCHDOWN', '-1.1 m/s'], ['SPEED', '68 kt'], ['CROSSWIND', '16 kt'], ['HULL', '100%']];
  rows.forEach((r, i) => {
    ctx.fillStyle = 'rgba(232,242,246,.66)'; ctx.fillText(r[0], 1092, 168 + i * 24);
    ctx.fillStyle = '#ffd34d'; ctx.fillText(r[1], 1186, 168 + i * 24);
  });
  ctx.textAlign = 'center'; ctx.font = '600 14px system-ui'; ctx.fillStyle = '#e8f2f6';
  ctx.fillText(grade.note, 1112, 288);
}

function drawBoard(ctx, g) {
  ctx.fillStyle = 'rgba(5,14,24,.78)'; ctx.fillRect(0, 0, 1280, 720);
  bar(ctx, 190, 74, 900, 572);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.font = '800 34px system-ui';
  ctx.fillText('Banyu Rescue — 16 Sorties', 232, 130);
  ctx.font = '600 15px system-ui'; ctx.fillStyle = '#9fd8e8';
  ctx.fillText('64 beacons · 8 harbours · 6 storm fronts · 5 airframes · winch, cargo, night rescue', 232, 158);
  SORTIES.forEach((s, i) => {
    const col = i < 8 ? 0 : 1, row = i % 8;
    const x = 232 + col * 440, y = 196 + row * 44;
    const active = i === g.sortie;
    if (active) {
      ctx.fillStyle = 'rgba(255,122,60,.22)';
      ctx.beginPath(); ctx.roundRect(x - 12, y - 24, 416, 38, 10); ctx.fill();
    }
    ctx.fillStyle = active ? '#ffd34d' : '#38d8a8';
    ctx.beginPath(); ctx.arc(x + 10, y - 6, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#08222e'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 10, y - 1);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 16.5px system-ui';
    ctx.fillText(s.name, x + 34, y - 8);
    ctx.font = '500 13px system-ui'; ctx.fillStyle = 'rgba(232,242,246,.78)';
    ctx.fillText(s.task, x + 34, y + 11);
  });
  ctx.font = '700 14px system-ui'; ctx.fillStyle = '#ffd34d';
  ctx.fillText('AIRFRAMES: ' + AIRFRAMES.map((a) => a.name).join(' · '), 232, 578);
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText('REFITS: ' + REFITS.map((r) => r.name).join(' · '), 232, 604);
}
