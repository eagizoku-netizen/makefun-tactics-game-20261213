// HUD: top status bar, right-hand command panel (turn order, unit card,
// combat forecast, battle log), bottom controls and full-screen cards.
import { classOf } from './units.js';
import { terrainAt } from './maps.js';
import { drawFigure, VIEW } from './render.js';
import { isMuted } from './audio.js';

export const PANEL = { x: 776, w: 488 };
const INK = '#f4f7ff', DIM = '#b9c6e8', GOLD = '#ffd94d';

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(18,28,52,0.92)';
  ctx.strokeStyle = 'rgba(140,170,230,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD; ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 16, y + 26);
  }
}
function text(ctx, s, x, y, size = 17, color = INK, weight = 600, align = 'left') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}
export function button(ctx, state, id, x, y, w, h, label, opts = {}) {
  state.buttons.push({ id, x, y, w, h });
  ctx.fillStyle = opts.primary ? '#f2b544' : opts.danger ? '#8c2f45' : 'rgba(52,72,120,0.95)';
  ctx.strokeStyle = opts.primary ? '#ffe9a3' : 'rgba(160,190,240,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 7, opts.size || 19, opts.primary ? '#2a1c05' : INK, 900, 'center');
}

export function scoreOf(state) {
  const hpLeft = state.units.filter(u => u.side === 'player').reduce((s, u) => s + Math.max(0, u.hp), 0);
  return state.kills * 100 + hpLeft * 5 + state.mapIndex * 300 - (state.turn - 1) * 15;
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(13,20,40,0.95)'; ctx.fillRect(0, 0, VIEW.w, 78);
  ctx.fillStyle = GOLD; ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🏮 EMBERLIGHT ISLES', 18, 38);
  text(ctx, 'turn-based tactics · relight the sky isles', 20, 64, 15, DIM, 600);
  const phase = state.phase === 'player' ? '▶ YOUR TURN' : '☾ GLOOM TURN';
  const info = [
    [`${state.map.name}`, INK], [`TURN ${state.turn}`, GOLD],
    [phase, state.phase === 'player' ? '#7dffb0' : '#c39bff'],
    [`SCORE ${scoreOf(state)}`, INK],
    [`FOES LEFT ${state.units.filter(u => u.side === 'enemy' && u.hp > 0).length}`, '#ff9db0'],
  ];
  // Fit the chips between the title and the right edge: start right after
  // the title and shrink the chip font until the whole row fits, so a long
  // isle name / high score can never push FOES LEFT off-screen.
  ctx.font = '900 30px system-ui, sans-serif';
  const startX = Math.min(470, Math.max(404, 18 + ctx.measureText('🏮 EMBERLIGHT ISLES').width + 24));
  const avail = VIEW.w - 16 - startX;
  let size = 19;
  const measureChips = () => {
    ctx.font = `900 ${size}px system-ui, sans-serif`;
    const pad = Math.max(16, 26 * size / 19);
    const widths = info.map(([s]) => ctx.measureText(s).width + pad);
    return { widths, total: widths.reduce((a, b) => a + b, 0) + 10 * (info.length - 1) };
  };
  let chips = measureChips();
  while (chips.total > avail && size > 13) { size -= 0.5; chips = measureChips(); }
  let x = startX;
  info.forEach(([s, col], i) => {
    const w = chips.widths[i];
    ctx.fillStyle = 'rgba(52,72,120,0.8)';
    ctx.beginPath(); ctx.roundRect(x, 14, w, 36, 9); ctx.fill();
    text(ctx, s, x + w / 2, 32 + size * 0.36, size, col, 900, 'center');
    x += w + 10;
  });
  const objective = `Objective: ${state.map.objective}   ·   Kills ${state.kills}   ·   Keepers standing ${state.units.filter(u => u.side === 'player' && u.hp > 0).length}/5`;
  let oSize = 15;
  ctx.font = `600 ${oSize}px system-ui, sans-serif`;
  while (ctx.measureText(objective).width > avail && oSize > 11) {
    oSize -= 0.5; ctx.font = `600 ${oSize}px system-ui, sans-serif`;
  }
  text(ctx, objective, startX, 68, oSize, DIM, 600);
}

function drawTurnOrder(ctx, state, y) {
  panelBox(ctx, PANEL.x, y, PANEL.w, 100, 'TURN ORDER — gold keepers first, then gloom');
  const order = [...state.units].filter(u => u.hp > 0)
    .sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  let x = PANEL.x + 14;
  for (const u of order) {
    const c = classOf(u);
    const active = state.phase === u.side && !u.acted;
    ctx.save();
    if (!active) ctx.globalAlpha = 0.38;
    ctx.fillStyle = u.side === 'player' ? 'rgba(242,181,68,0.22)' : 'rgba(155,126,222,0.25)';
    ctx.strokeStyle = state.selected === u ? '#ffffff' : u.side === 'player' ? GOLD : '#c39bff';
    ctx.lineWidth = state.selected === u ? 3.5 : 2;
    ctx.beginPath(); ctx.roundRect(x, y + 34, 42, 44, 8); ctx.fill(); ctx.stroke();
    drawFigure(ctx, { ...u, flash: 0 }, x + 21, y + 54, 0.58);
    ctx.restore();
    text(ctx, `${u.hp}`, x + 21, y + 93, 12.5, INK, 900, 'center');
    x += 47;
    if (x > PANEL.x + PANEL.w - 50) break;
  }
  return y + 108;
}

function drawUnitCard(ctx, state, y) {
  const u = state.inspect || state.selected;
  panelBox(ctx, PANEL.x, y, PANEL.w, 150, u ? `${u.side === 'player' ? 'KEEPER' : 'GLOOM'} — ${classOf(u).name.toUpperCase()}` : 'UNIT');
  if (!u) { text(ctx, 'Click a keeper, or hover any unit.', PANEL.x + 16, y + 62, 17, DIM); return y + 158; }
  const c = classOf(u), t = terrainAt(state.map, u.x, u.y);
  drawFigure(ctx, { ...u, flash: 0 }, PANEL.x + 52, y + 92, 1.25);
  const fx = PANEL.x + 104;
  text(ctx, `HP ${u.hp}/${u.maxHp}    MOVE ${c.move}    RANGE ${c.minRange}–${c.maxRange}`, fx, y + 58, 19, INK, 900);
  text(ctx, `ATK ${c.atk}    DEF ${c.def}    HIT ${c.hit}%    CRIT ${c.crit}%`, fx, y + 84, 18, INK, 800);
  text(ctx, `★ ${c.ability}: ${c.abilityText}`, fx, y + 110, 14.5, GOLD, 700);
  text(ctx, `Ground: ${t.name}${t.def ? `  (+${t.def} DEF` : ''}${t.avoid ? `, +${t.avoid} avoid` : ''}${t.def || t.avoid ? ')' : ''}${u.poison ? '   ☠ POISONED' : ''}${u.acted && u.side === 'player' ? '   · already acted' : ''}`,
    fx, y + 134, 15.5, DIM, 700);
  return y + 158;
}

function drawForecast(ctx, state, y) {
  const f = state.forecast;
  panelBox(ctx, PANEL.x, y, PANEL.w, 132, f ? '⚔ COMBAT FORECAST — click target again to strike' : '⚔ COMBAT FORECAST');
  if (!f) {
    text(ctx, 'Select a keeper, move (blue tiles), then aim at a foe', PANEL.x + 16, y + 60, 16.5, DIM);
    text(ctx, 'in the red tiles. Damage and hit chance appear here', PANEL.x + 16, y + 84, 16.5, DIM);
    text(ctx, 'before you commit — no blind swings.', PANEL.x + 16, y + 108, 16.5, DIM);
    return y + 140;
  }
  const a = classOf(f.attacker), d = classOf(f.defender);
  text(ctx, `${a.short}`, PANEL.x + 18, y + 62, 20, GOLD, 900);
  text(ctx, '➜', PANEL.x + 128, y + 62, 20, DIM, 900, 'center');
  text(ctx, `${d.short}  HP ${f.defender.hp}`, PANEL.x + 150, y + 62, 20, '#ff9db0', 900);
  text(ctx, `DMG ${f.dmg}${f.kills ? '  ☠ LETHAL' : ''}    HIT ${f.hit}%    CRIT ${f.crit}%`, PANEL.x + 18, y + 92, 21, INK, 900);
  text(ctx, f.counter ? `Counter: ${f.counterDmg} dmg at ${f.counterHit}%` : 'No counter-attack (out of its range)',
    PANEL.x + 18, y + 118, 16.5, f.counter ? '#ffb03a' : '#7dffb0', 800);
  text(ctx, `hit: ${f.notes.join(' · ')}${f.terrainDef ? ` · ground −${f.terrainDef} dmg` : ''}${f.guard ? ' · Aegis −2' : ''}`,
    PANEL.x + PANEL.w - 16, y + 92, 13.5, DIM, 600, 'right');
  return y + 140;
}

function wrapLine(ctx, s, maxW) {
  const out = [];
  let line = '';
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxW) { line = next; continue; }
    if (line) out.push(line);
    line = word;
    while (ctx.measureText(line).width > maxW && line.length > 1) {
      let cut = line.length - 1;
      while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxW) cut--;
      out.push(line.slice(0, cut));
      line = line.slice(cut);
    }
  }
  if (line) out.push(line);
  return out;
}

function drawLog(ctx, state, y) {
  panelBox(ctx, PANEL.x, y, PANEL.w, 118, 'BATTLE LOG');
  ctx.font = '600 15.5px system-ui, sans-serif';
  // Wrap long entries to the panel width, then show the last 4 visual lines
  // so nothing spills past the panel's right edge or bottom.
  const lines = state.log.slice(-8).flatMap(s => wrapLine(ctx, s, PANEL.w - 32)).slice(-4);
  lines.forEach((s, i) => text(ctx, s, PANEL.x + 16, y + 54 + i * 20, 15.5, i === lines.length - 1 ? INK : DIM, 600));
  return y + 126;
}

export function drawSidePanel(ctx, state) {
  let y = 92;
  y = drawTurnOrder(ctx, state, y);
  y = drawUnitCard(ctx, state, y);
  y = drawForecast(ctx, state, y);
  drawLog(ctx, state, y);
}

export function drawBottomBar(ctx, state) {
  const y = 662;
  ctx.fillStyle = 'rgba(13,20,40,0.95)'; ctx.fillRect(0, y, VIEW.w, VIEW.h - y);
  text(ctx, state.message || '', 18, y + 34, 20, GOLD, 900);
  text(ctx, 'Mouse: click keeper → blue moves → red aims → click strikes · WASD+Enter · Esc cancel · E end turn',
    18, y + 62, 15.5, DIM, 600);
  // terrain legend
  const legend = [['#79b657', 'Meadow'], ['#3e7d46', 'Grove +DEF'], ['#c2a05e', 'Hill'], ['#3d7dc4', 'Water ✕'], ['#8f7fd6', 'Crystal blocks'], ['#e8c96a', 'Beacon']];
  let lx = 18;
  for (const [col, label] of legend) {
    ctx.fillStyle = col; ctx.fillRect(lx, y + 84, 18, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.strokeRect(lx, y + 84, 18, 18);
    text(ctx, label, lx + 24, y + 99, 14.5, DIM, 700);
    lx += 24 + ctx.measureText(label).width + 22;
  }
  // Three buttons share the 776..1264 strip with 10px gaps, never overlapping:
  // WAIT 776..914, STRIKE 924..1084, END TURN 1094..1264.
  const bx = 776;
  if (state.screen === 'battle' && state.phase === 'player') {
    if (state.selected && state.stage === 'act')
      button(ctx, state, 'wait', bx, y + 16, 138, 48, '⏸ WAIT', {});
    if (state.forecast)
      button(ctx, state, 'strike', bx + (state.stage === 'act' ? 148 : 0), y + 16, 160, 48, '⚔ STRIKE!', { primary: true });
    button(ctx, state, 'endturn', 1094, y + 16, 170, 48, 'END TURN ▸', { primary: !state.forecast });
  }
  button(ctx, state, 'mute', 776, y + 76, 120, 40, isMuted() ? '🔇 MUTED' : '🔊 SOUND', { size: 16 });
  button(ctx, state, 'restart', 908, y + 76, 140, 40, '↻ RESTART', { size: 16 });
  button(ctx, state, 'help', 1060, y + 76, 120, 40, '? HOW TO', { size: 16 });
  button(ctx, state, 'title', 1192, y + 76, 72, 40, 'TITLE', { size: 15 });
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,34,0.78)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panelBox(ctx, 290, 96, 700, 590, '');
  text(ctx, '🏮', 640, 196, 64, GOLD, 900, 'center');
  text(ctx, 'EMBERLIGHT ISLES', 640, 262, 54, GOLD, 900, 'center');
  text(ctx, 'A turn-based tactics game of lanterns and gloom', 640, 298, 21, INK, 700, 'center');
  const lines = [
    'The gloom sprites have snuffed the sky-isle beacons.',
    'Lead 5 lantern keepers — Warden, Lancer, Archer, Mage, Mender —',
    'across 3 isles. Use groves, hills and beacons for cover,',
    'push, splash, poison and mend your way through every fight.',
    '',
    'HOW TO PLAY',
    'Click a keeper → blue tiles show where it can move.',
    'Red tiles show who it can strike. The forecast panel shows',
    'damage, hit % and counter-attacks before you commit.',
    'End your turn and the gloom sprites hunt back.',
    'Defeat every foe to sail to the next isle. Lose all 5 and the light dies.',
  ];
  lines.forEach((s, i) => text(ctx, s, 640, 338 + i * 25, s === 'HOW TO PLAY' ? 19 : 18,
    s === 'HOW TO PLAY' ? GOLD : DIM, s === 'HOW TO PLAY' ? 900 : 600, 'center'));
  button(ctx, state, 'start', 490, 600, 300, 62, '▶  LIGHT THE FIRST ISLE', { primary: true, size: 21 });
}

export function drawEndCard(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,34,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panelBox(ctx, 340, 170, 600, 430, '');
  const win = state.screen === 'victory';
  const final = win && state.mapIndex >= 2;
  text(ctx, final ? '🌅 ALL ISLES RELIT!' : win ? '🏮 ISLE RELIT!' : '🌑 THE LIGHT DIES…',
    640, 262, 44, win ? GOLD : '#c39bff', 900, 'center');
  text(ctx, final ? 'Every beacon burns again. The gloom retreats to the deep sky.'
    : win ? `${state.map.name} is safe. The next isle is darker…`
    : 'Every keeper has fallen. The beacons go dark — this time.',
    640, 302, 19, INK, 700, 'center');
  const hpLeft = state.units.filter(u => u.side === 'player').reduce((s, u) => s + Math.max(0, u.hp), 0);
  const rows = [['Turns taken', state.turn], ['Gloom defeated', state.kills],
    ['Keeper HP remaining', hpLeft], ['SCORE', scoreOf(state)]];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 470, 356 + i * 36, 20, DIM, 700);
    text(ctx, `${v}`, 810, 356 + i * 36, 22, i === 3 ? GOLD : INK, 900, 'right');
  });
  if (win && !final) button(ctx, state, 'next', 470, 516, 340, 58, '▶  SAIL TO NEXT ISLE', { primary: true, size: 20 });
  else button(ctx, state, 'again', 470, 516, 340, 58, final ? '↻  PLAY AGAIN' : '↻  TRY AGAIN', { primary: true, size: 20 });
}
