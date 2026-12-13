// Board rendering: sky-isle tiles, terrain marks, range highlights and
// silhouette-first unit figures (each class reads by shape before colour).
import { classOf } from './units.js';
import { TERRAIN } from './maps.js';

export const VIEW = { w: 1280, h: 800 };
export const BOARD = { x: 16, y: 92, tile: 62, cols: 12, rows: 9 };
export const tileCenter = (x, y) => [BOARD.x + x * BOARD.tile + BOARD.tile / 2, BOARD.y + y * BOARD.tile + BOARD.tile / 2];

export function drawBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#1b2a4a'); g.addColorStop(0.55, '#274067'); g.addColorStop(1, '#3a4a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // drifting islets + stars, seeded so screenshots are stable
  let s = 1234567;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  ctx.fillStyle = 'rgba(255,244,200,0.8)';
  for (let i = 0; i < 90; i++) { const x = rnd() * VIEW.w, y = rnd() * 90; ctx.fillRect(x, y, 2, 2); }
  ctx.fillStyle = 'rgba(120,150,210,0.25)';
  for (let i = 0; i < 7; i++) {
    const x = rnd() * VIEW.w, y = 660 + rnd() * 120, w = 90 + rnd() * 160;
    ctx.beginPath(); ctx.ellipse(x, y, w, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f7e7b0';
  ctx.beginPath(); ctx.arc(1218, 44, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b2a4a';
  ctx.beginPath(); ctx.arc(1206, 36, 20, 0, Math.PI * 2); ctx.fill();
}

function drawTerrainMark(ctx, ch, cx, cy, t) {
  ctx.save(); ctx.translate(cx, cy);
  if (ch === 'T') { // grove: three pine silhouettes
    for (const [ox, oy, s] of [[-14, 6, 1], [12, 8, 0.85], [0, -8, 1.1]]) {
      ctx.fillStyle = '#1e4d2a';
      ctx.beginPath(); ctx.moveTo(ox, oy - 18 * s); ctx.lineTo(ox - 11 * s, oy + 8 * s); ctx.lineTo(ox + 11 * s, oy + 8 * s); ctx.closePath(); ctx.fill();
      ctx.fillRect(ox - 2, oy + 8 * s, 4, 6);
    }
  } else if (ch === '^') { // hill chevrons
    ctx.strokeStyle = '#7a5c22'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const oy of [-6, 8]) { ctx.beginPath(); ctx.moveTo(-16, oy + 8); ctx.lineTo(0, oy - 6); ctx.lineTo(16, oy + 8); ctx.stroke(); }
  } else if (ch === '~') { // sky-water waves
    ctx.strokeStyle = 'rgba(220,240,255,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const oy of [-10, 2, 14]) { ctx.beginPath(); ctx.arc(-10, oy, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(10, oy, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  } else if (ch === '#') { // crystal shards
    for (const [ox, h, w] of [[-12, 30, 10], [2, 42, 13], [15, 24, 9]]) {
      ctx.fillStyle = '#c9b8ff'; ctx.strokeStyle = '#4a3890'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox - w / 2, 18); ctx.lineTo(ox, 18 - h); ctx.lineTo(ox + w / 2, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (ch === '*') { // beacon lantern post
    ctx.fillStyle = '#6b4d12'; ctx.fillRect(-2, -4, 4, 22);
    ctx.fillStyle = '#ffe9a3'; ctx.strokeStyle = '#8a6414'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -12, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.arc(0, -12, 4.5, 0, Math.PI * 2); ctx.fill();
  } else { // meadow tufts
    ctx.strokeStyle = 'rgba(46,90,32,0.32)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const ox of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(ox, 14); ctx.lineTo(ox - 3, 4); ctx.moveTo(ox + 4, 14); ctx.lineTo(ox + 7, 5); ctx.stroke(); }
  }
  ctx.restore();
}

export function drawBoard(ctx, state) {
  const { x: bx, y: by, tile } = BOARD;
  ctx.fillStyle = '#101a30'; ctx.fillRect(bx - 6, by - 6, tile * 12 + 12, tile * 9 + 12);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) {
    const ch = state.map.rows[y][x], t = TERRAIN[ch];
    const px = bx + x * tile, py = by + y * tile;
    ctx.fillStyle = t.fill; ctx.fillRect(px, py, tile, tile);
    if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(px, py, tile, tile); }
    ctx.strokeStyle = 'rgba(16,26,48,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(px + 0.75, py + 0.75, tile - 1.5, tile - 1.5);
    drawTerrainMark(ctx, ch, px + tile / 2, py + tile / 2, t);
  }
  // move range (blue) then attack range (red rim) — translucent, board stays readable
  if (state.moveTiles) for (const k of state.moveTiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(64,156,255,0.42)';
    ctx.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
    ctx.strokeStyle = 'rgba(190,225,255,0.9)'; ctx.lineWidth = 2;
    ctx.strokeRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
  }
  if (state.attackTiles) for (const [x, y] of state.attackTiles) {
    ctx.fillStyle = 'rgba(255,70,60,0.30)';
    ctx.fillRect(bx + x * tile + 2, by + y * tile + 2, tile - 4, tile - 4);
    ctx.strokeStyle = 'rgba(255,120,110,0.95)'; ctx.lineWidth = 2.5;
    ctx.strokeRect(bx + x * tile + 3, by + y * tile + 3, tile - 6, tile - 6);
  }
  if (state.healTiles) for (const [x, y] of state.healTiles) {
    ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = 3.5;
    ctx.strokeRect(bx + x * tile + 3, by + y * tile + 3, tile - 6, tile - 6);
  }
  // path preview dots
  if (state.pathPreview) {
    ctx.fillStyle = '#ffffff';
    for (const [x, y] of state.pathPreview) {
      const [cx, cy] = tileCenter(x, y);
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // cursor
  if (state.cursor && state.screen === 'battle') {
    const px = bx + state.cursor.x * tile, py = by + state.cursor.y * tile;
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4;
    const L = 16;
    for (const [cx, cy, dx, dy] of [[px, py, 1, 1], [px + tile, py, -1, 1], [px, py + tile, 1, -1], [px + tile, py + tile, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke();
    }
  }
}

function drawFigure(ctx, unit, cx, cy, scale = 1) {
  const c = classOf(unit);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(10,16,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 20, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  const body = unit.flash > 0 ? '#ffffff' : c.color;
  ctx.lineWidth = 3; ctx.strokeStyle = '#141c2e'; ctx.lineJoin = 'round';
  const k = unit.classKey;
  if (k === 'warden') { // big shield + lantern
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(-14, -16); ctx.lineTo(10, -16); ctx.lineTo(10, 6); ctx.quadraticCurveTo(10, 18, -2, 22);
    ctx.quadraticCurveTo(-14, 18, -14, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(-2, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff9d2e'; ctx.beginPath(); ctx.arc(-2, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6d7b0'; ctx.beginPath(); ctx.arc(-2, -22, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.dark; ctx.fillRect(-11, -30, 18, 6);
  } else if (k === 'lancer') { // mount + long lance
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-2, 8, 17, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(20, -8); ctx.lineTo(24, -2); ctx.lineTo(14, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#141c2e'; ctx.lineWidth = 4;
    for (const lx of [-13, 8]) { ctx.beginPath(); ctx.moveTo(lx, 14); ctx.lineTo(lx - 2, 24); ctx.stroke(); }
    ctx.fillStyle = '#f6d7b0'; ctx.beginPath(); ctx.arc(-4, -12, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#e8eefc'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(24, -22); ctx.stroke();
    ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.moveTo(24, -22); ctx.lineTo(15, -20); ctx.lineTo(20, -13); ctx.closePath(); ctx.fill();
  } else if (k === 'archer') { // hooded cloak + bow
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(0, -26); ctx.quadraticCurveTo(14, -12, 12, 20); ctx.lineTo(-12, 20);
    ctx.quadraticCurveTo(-14, -12, 0, -26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6d7b0'; ctx.beginPath(); ctx.arc(0, -14, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6b4d12'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(13, -2, 17, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(19, -15); ctx.lineTo(19, 11); ctx.stroke();
  } else if (k === 'mage') { // pointed hat + ember staff
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(-11, 20); ctx.quadraticCurveTo(-9, -6, 0, -10); ctx.quadraticCurveTo(9, -6, 11, 20);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6d7b0'; ctx.beginPath(); ctx.arc(0, -13, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.dark; ctx.beginPath();
    ctx.moveTo(-13, -17); ctx.lineTo(13, -17); ctx.lineTo(3, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#6b4d12'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(17, -16); ctx.stroke();
    ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.arc(17, -20, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(17, -20, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (k === 'mender') { // robe + glowing cross lantern
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(-12, 20); ctx.quadraticCurveTo(-10, -10, 0, -12); ctx.quadraticCurveTo(10, -10, 12, 20);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6d7b0'; ctx.beginPath(); ctx.arc(0, -18, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.dark; ctx.beginPath(); ctx.arc(0, -20, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2fae5f';
    ctx.fillRect(-3, -6, 6, 16); ctx.fillRect(-8, -1, 16, 6);
    ctx.strokeStyle = '#141c2e'; ctx.lineWidth = 2; ctx.strokeRect(-3, -6, 6, 16);
  } else if (k === 'imp') { // horned blob
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 2, 15, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = c.dark;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 8, -12); ctx.lineTo(s * 17, -24); ctx.lineTo(s * 14, -8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 6, -2, 4.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#141c2e'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 6, -2, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#141c2e'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 7, 6, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  } else if (k === 'spitter') { // long-neck mist sac
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-3, 10, 15, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, 4); ctx.quadraticCurveTo(14, -8, 12, -18); ctx.lineTo(22, -16);
    ctx.quadraticCurveTo(20, -2, 12, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dff7ef'; ctx.beginPath(); ctx.ellipse(-5, 8, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#141c2e'; ctx.beginPath(); ctx.arc(16, -13, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,230,215,0.8)';
    for (const [ox, oy, r] of [[26, -18, 4], [31, -12, 3]]) { ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill(); }
  } else if (k === 'wraith') { // tattered ghost + thorns
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(-13, 18); ctx.lineTo(-8, 10); ctx.lineTo(-3, 19); ctx.lineTo(2, 10); ctx.lineTo(7, 19); ctx.lineTo(13, 12);
    ctx.quadraticCurveTo(15, -14, 0, -22); ctx.quadraticCurveTo(-15, -14, -13, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2c3560';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 6, -10, 3.4, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#5a8f3e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(-22, -6); ctx.moveTo(14, 2); ctx.lineTo(22, -6); ctx.stroke();
  } else { // brute: huge horned mass
    ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 2, 20, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8dcc4';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 13, -14); ctx.quadraticCurveTo(s * 26, -20, s * 24, -30);
      ctx.quadraticCurveTo(s * 16, -24, s * 10, -20); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#fff'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7, -6, 4.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7a1020'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7, -6, 2.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff';
    for (const ox of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(ox - 3, 8); ctx.lineTo(ox + 3, 8); ctx.lineTo(ox, 15); ctx.closePath(); ctx.fill(); }
  }
  ctx.restore();
}

export function drawUnits(ctx, state) {
  const sorted = [...state.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const [cx, cy] = tileCenter(u.x, u.y);
    const px = cx + (u.animX || 0), py = cy + (u.animY || 0);
    const dim = u.side === 'player' && u.acted && state.phase === 'player';
    ctx.save(); if (dim) ctx.globalAlpha = 0.45;
    // side ring: gold = keepers, violet = gloom
    ctx.strokeStyle = u.side === 'player' ? '#ffd94d' : '#c39bff';
    ctx.lineWidth = state.selected === u ? 5 : 3.5;
    ctx.beginPath(); ctx.ellipse(px, py + 21, 21, 8, 0, 0, Math.PI * 2); ctx.stroke();
    if (state.selected === u) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(px, py + 21, 26, 10, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawFigure(ctx, u, px, py - 2);
    ctx.restore();
    // class badge
    const c = classOf(u);
    ctx.fillStyle = u.side === 'player' ? '#f2b544' : '#6b4fa8';
    ctx.strokeStyle = '#141c2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px - 20, py - 22, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#141c2e'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.glyph, px - 20, py - 21);
    // HP bar + number
    const w = 46, frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(10,16,30,0.85)'; ctx.fillRect(px - w / 2 - 1, py + 26, w + 2, 11);
    ctx.fillStyle = frac > 0.5 ? '#57d95e' : frac > 0.25 ? '#ffb03a' : '#ff5252';
    ctx.fillRect(px - w / 2, py + 27.5, w * frac, 8);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(`${u.hp}`, px, py + 32);
    if (u.poison > 0) {
      ctx.fillStyle = '#9be15d'; ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('☠', px + 21, py - 22);
    }
    if (dim) {
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText('DONE', px, py - 30);
    }
  }
  // floating combat text
  for (const f of state.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `900 ${f.big ? 34 : 26}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = '#141c2e';
    ctx.strokeText(f.text, cx, cy - 34 - f.rise);
    ctx.fillStyle = f.color; ctx.fillText(f.text, cx, cy - 34 - f.rise);
    ctx.restore();
  }
}
export { drawFigure };
