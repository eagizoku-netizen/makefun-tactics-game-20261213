// Emberlight Isles — game state and turn flow.
// Flow per keeper: select -> move (blue) -> aim (red) -> forecast -> strike/heal/wait.
// Then the gloom phase: each sprite plans with ai.js and acts in turn order.
import { MAPS, terrainCharAt } from './maps.js';
import { makeUnit, classOf } from './units.js';
import { reachableTiles, attackTilesFrom, canAttackFrom, forecast, unitAt, dist, key } from './rules.js';
import { planEnemyMove } from './ai.js';
import { drawBackdrop, drawBoard, drawUnits, BOARD, VIEW } from './render.js';
import { drawTopBar, drawSidePanel, drawBottomBar, drawTitle, drawEndCard, scoreOf } from './hud.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 7) >>> 0;
function rng() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const state = {
  screen: 'title', map: MAPS[0], mapIndex: 0, units: [], turn: 1, phase: 'player',
  selected: null, inspect: null, stage: 'select', moveTiles: null, attackTiles: null,
  healTiles: null, forecast: null, cursor: { x: 1, y: 7 }, log: [], message: '',
  floaters: [], buttons: [], kills: 0, busy: false, origin: null, pathPreview: null,
  totalKills: 0,
};

function log(s) { state.log.push(s); if (state.log.length > 30) state.log.shift(); }
function floater(x, y, text, color, big = false) {
  state.floaters.push({ x, y, text, color, big, life: 1.6, rise: 0 });
}

export function loadMap(index, keepScore = false) {
  state.mapIndex = index; state.map = MAPS[index];
  state.units = [
    ...state.map.players.map(([k, x, y]) => makeUnit(k, x, y)),
    ...state.map.enemies.map(([k, x, y]) => makeUnit(k, x, y)),
  ];
  state.turn = 1; state.phase = 'player'; state.selected = null; state.inspect = null;
  state.stage = 'select'; state.moveTiles = state.attackTiles = state.healTiles = null;
  state.forecast = null; state.busy = false; state.screen = 'battle';
  if (!keepScore) { state.kills = 0; state.totalKills = 0; }
  state.log = [`${state.map.name} — ${state.map.objective}.`];
  state.message = 'Your turn: click a gold-ringed keeper to move it.';
  state.cursor = { x: state.units[0].x, y: state.units[0].y };
}

function refreshHighlights() {
  const u = state.selected;
  state.moveTiles = state.attackTiles = state.healTiles = null;
  if (!u) return;
  if (state.stage === 'move') state.moveTiles = reachableTiles(state, u);
  if (state.stage === 'act' || state.stage === 'move') {
    state.attackTiles = attackTilesFrom(state, u);
    if (u.classKey === 'mender')
      state.healTiles = state.units.filter(a => a.side === 'player' && a.hp > 0 && a !== u && dist(a, u) <= 2)
        .map(a => [a.x, a.y]);
  }
}

function selectUnit(u) {
  state.selected = u; state.inspect = u; state.stage = 'move';
  state.origin = { x: u.x, y: u.y }; state.forecast = null;
  state.cursor = { x: u.x, y: u.y };
  refreshHighlights();
  sfx.select();
  state.message = `${classOf(u).name}: click a blue tile to move, a red foe to strike, or itself to stay.`;
}

function clearSelection() {
  state.selected = null; state.stage = 'select'; state.forecast = null;
  state.moveTiles = state.attackTiles = state.healTiles = null; state.pathPreview = null;
}

function finishUnit(u) {
  u.acted = true; clearSelection();
  if (checkEnd()) return;
  const left = state.units.filter(a => a.side === 'player' && a.hp > 0 && !a.acted);
  state.message = left.length
    ? `${left.length} keeper${left.length > 1 ? 's' : ''} can still act — or press END TURN.`
    : 'All keepers have acted. Press END TURN.';
}

function checkEnd() {
  const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0).length;
  const keepers = state.units.filter(u => u.side === 'player' && u.hp > 0).length;
  if (foes === 0) {
    state.screen = 'victory'; clearSelection();
    log('🏮 Every gloom sprite defeated — the isle is relit!');
    sfx.win(); return true;
  }
  if (keepers === 0) {
    state.screen = 'defeat'; clearSelection();
    log('🌑 All keepers have fallen.');
    sfx.lose(); return true;
  }
  return false;
}

// One strike, with the reason for every outcome written to the log.
async function strike(attacker, defender) {
  const f = forecast(state, attacker, defender);
  const ac = classOf(attacker), dc = classOf(defender);
  attacker.flash = 0.25;
  const roll = rng() * 100;
  if (roll > f.hit) {
    floater(defender.x, defender.y, 'MISS', '#dfe8ff', true);
    log(`${ac.short} misses ${dc.short} — rolled ${Math.round(roll)} vs ${f.hit}% (${f.notes.join(', ')}).`);
    sfx.miss();
  } else {
    const crit = rng() * 100 < f.crit;
    const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    defender.hp -= dmg; defender.flash = 0.35;
    floater(defender.x, defender.y, crit ? `CRIT ${dmg}!` : `-${dmg}`, crit ? '#ffe14d' : '#ff6b5e', crit);
    log(`${ac.short} hits ${dc.short} for ${dmg}${crit ? ' (critical!)' : ''}. ${dc.short} HP ${Math.max(0, defender.hp)}/${defender.maxHp}.`);
    crit ? sfx.crit() : sfx.hit();
    if (attacker.classKey === 'wraith' && defender.hp > 0) {
      defender.poison = 1; log(`☠ ${dc.short} is poisoned by thorn venom.`);
    }
    if (attacker.classKey === 'mage') { // Ember Splash
      for (const other of state.units.filter(u => u.hp > 0 && u.side === defender.side && u !== defender && dist(u, defender) === 1)) {
        const splash = Math.max(1, Math.floor(dmg / 2));
        other.hp -= splash; other.flash = 0.35;
        floater(other.x, other.y, `-${splash}`, '#ffb03a');
        log(`🔥 Ember splash burns ${classOf(other).short} for ${splash}.`);
        if (other.hp <= 0) onDefeated(other, attacker);
      }
    }
    if (attacker.classKey === 'lancer' && defender.hp > 0) { // Gale Push
      const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
      const nx = defender.x + dx, ny = defender.y + dy;
      const t = state.map.rows[ny]?.[nx];
      if (t && !unitAt(state.units, nx, ny) && t !== '~' && t !== '#') {
        defender.x = nx; defender.y = ny;
        log(`💨 Gale Push shoves ${dc.short} back a tile.`);
      } else {
        defender.hp -= 3; floater(defender.x, defender.y, '-3', '#4fc3d9');
        log(`💨 ${dc.short} is slammed into an obstacle for 3 more.`);
      }
    }
    if (defender.hp <= 0) onDefeated(defender, attacker);
  }
  await sleep(520);
  // counter-attack if the defender survived and can reach back
  if (defender.hp > 0 && attacker.hp > 0 && f.counter) {
    const cf = forecast(state, defender, attacker);
    const croll = rng() * 100;
    if (croll > cf.hit) {
      floater(attacker.x, attacker.y, 'MISS', '#dfe8ff');
      log(`${dc.short} counters but misses (rolled ${Math.round(croll)} vs ${cf.hit}%).`);
      sfx.miss();
    } else {
      attacker.hp -= cf.dmg; attacker.flash = 0.35;
      floater(attacker.x, attacker.y, `-${cf.dmg}`, '#ff6b5e');
      log(`${dc.short} counters ${ac.short} for ${cf.dmg}.`);
      sfx.hit();
      if (attacker.hp <= 0) onDefeated(attacker, defender);
    }
    await sleep(520);
  }
}

function onDefeated(unit, by) {
  floater(unit.x, unit.y, 'DEFEATED', '#ffffff', true);
  log(`✦ ${classOf(unit).name} is defeated${by ? ` by ${classOf(by).short}` : ''}.`);
  if (unit.side === 'enemy') { state.kills++; state.totalKills++; }
  sfx.defeat();
}

async function healAlly(mender, ally) {
  const amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount; ally.poison = 0;
  floater(ally.x, ally.y, `+${amount}`, '#7dffb0', true);
  log(`✚ MENDER mends ${classOf(ally).short} for ${amount} HP and cleanses poison.`);
  sfx.heal();
  await sleep(520);
}

async function enemyPhase() {
  state.phase = 'enemy'; clearSelection();
  state.message = '☾ Gloom turn — the sprites hunt your weakest keeper…';
  sfx.turn();
  await sleep(650);
  for (const foe of state.units.filter(u => u.side === 'enemy' && u.hp > 0)) {
    if (state.screen !== 'battle') return;
    if (foe.hp <= 0) continue;
    const plan = planEnemyMove(state, foe);
    if (!plan) continue;
    state.inspect = foe; state.cursor = { x: foe.x, y: foe.y };
    if (plan.x !== foe.x || plan.y !== foe.y) {
      foe.x = plan.x; foe.y = plan.y; sfx.move();
      await sleep(430);
    }
    if (plan.target && plan.target.hp > 0 && canAttackFrom(state, foe, foe.x, foe.y, plan.target)) {
      state.forecast = { attacker: foe, defender: plan.target, ...forecast(state, foe, plan.target) };
      await sleep(420);
      state.forecast = null;
      await strike(foe, plan.target);
    }
    if (checkEnd()) return;
    await sleep(220);
  }
  startPlayerTurn();
}

function startPlayerTurn() {
  state.turn++; state.phase = 'player';
  for (const u of state.units) {
    u.acted = false;
    if (u.hp > 0 && u.poison > 0) {
      u.hp -= 3; u.poison = 0;
      floater(u.x, u.y, '☠ -3', '#9be15d');
      log(`☠ Poison bites ${classOf(u).short} for 3.`);
      if (u.hp <= 0) onDefeated(u, null);
    }
    if (u.hp > 0 && terrainCharAt(state.map, u.x, u.y) === '*') {
      const healed = Math.min(4, u.maxHp - u.hp);
      if (healed > 0) { u.hp += healed; floater(u.x, u.y, `+${healed}`, '#ffe9a3'); }
    }
  }
  if (checkEnd()) return;
  state.message = `Turn ${state.turn}: your move. Blue = move, red = strike range.`;
  log(`— Turn ${state.turn}: keepers to move.`);
  sfx.turn();
}

// ---- input actions (called from input.js) ----
export const actions = {
  tileClicked(x, y) {
    if (state.screen !== 'battle' || state.phase !== 'player' || state.busy) return;
    state.cursor = { x, y };
    const clicked = unitAt(state.units, x, y);
    const sel = state.selected;
    if (sel && state.stage === 'act') {
      if (clicked && clicked.side === 'enemy' && canAttackFrom(state, sel, sel.x, sel.y, clicked)) {
        if (state.forecast && state.forecast.defender === clicked) { void confirmStrike(); }
        else {
          state.forecast = { attacker: sel, defender: clicked, ...forecast(state, sel, clicked) };
          state.inspect = clicked;
          state.message = `Aim: ${classOf(sel).short} → ${classOf(clicked).short}. Click the foe again (or STRIKE) to attack, Esc to cancel.`;
          sfx.select();
        }
        return;
      }
      if (clicked && clicked.side === 'player' && sel.classKey === 'mender' && clicked !== sel && dist(sel, clicked) <= 2) {
        void (async () => { state.busy = true; await healAlly(sel, clicked); state.busy = false; finishUnit(sel); })();
        return;
      }
      if (clicked === sel) { finishUnit(sel); return; }
      state.forecast = null;
      state.message = 'Choose a red foe to strike, an ally to mend, WAIT, or Esc to undo the move.';
      return;
    }
    if (sel && state.stage === 'move') {
      if (clicked && clicked.side === 'enemy' && canAttackFrom(state, sel, sel.x, sel.y, clicked)) {
        state.stage = 'act'; refreshHighlights();
        actions.tileClicked(x, y); return;
      }
      if (state.moveTiles && state.moveTiles.has(key(x, y))) {
        if (x !== sel.x || y !== sel.y) { sel.x = x; sel.y = y; sfx.move(); }
        state.stage = 'act'; state.forecast = null; refreshHighlights();
        const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0 && canAttackFrom(state, sel, sel.x, sel.y, u));
        state.message = foes.length
          ? `${classOf(sel).name} moved. ${foes.length} foe${foes.length > 1 ? 's' : ''} in red range — click one to aim.`
          : `${classOf(sel).name} moved. No foe in range — WAIT to finish, Esc to undo.`;
        return;
      }
      if (clicked && clicked.side === 'player' && !clicked.acted && clicked !== sel) { selectUnit(clicked); return; }
      clearSelection(); return;
    }
    if (clicked) {
      state.inspect = clicked;
      if (clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
      else {
        state.attackTiles = attackTilesFrom(state, clicked);
        state.message = clicked.side === 'enemy'
          ? `${classOf(clicked).name}: red tiles are its strike range. Keep wounded keepers out!`
          : `${classOf(clicked).name} has already acted this turn.`;
      }
    } else { state.inspect = null; state.attackTiles = null; }
  },
  hover(x, y) {
    if (state.screen !== 'battle') return;
    const u = unitAt(state.units, x, y);
    if (u && !state.forecast) state.inspect = u;
    if (state.selected && state.stage === 'move' && state.moveTiles?.has(key(x, y)))
      state.pathPreview = [[x, y]];
    else state.pathPreview = null;
  },
  cancel() {
    if (state.screen !== 'battle' || state.busy) return;
    const sel = state.selected;
    if (state.forecast) { state.forecast = null; state.message = 'Aim cancelled.'; return; }
    if (sel && state.stage === 'act' && state.origin) {
      sel.x = state.origin.x; sel.y = state.origin.y; state.stage = 'move';
      refreshHighlights(); state.message = 'Move undone. Choose another blue tile.';
      return;
    }
    clearSelection();
  },
  confirmCursor() { actions.tileClicked(state.cursor.x, state.cursor.y); },
  moveCursor(dx, dy) {
    state.cursor.x = Math.max(0, Math.min(11, state.cursor.x + dx));
    state.cursor.y = Math.max(0, Math.min(8, state.cursor.y + dy));
    actions.hover(state.cursor.x, state.cursor.y);
  },
  button(id) {
    if (id === 'mute') { setMuted(!isMuted()); return; }
    if (id === 'restart') { loadMap(state.mapIndex); return; }
    if (id === 'title') { state.screen = 'title'; clearSelection(); return; }
    if (id === 'help') { state.screen = 'title'; return; }
    if (id === 'start') { loadMap(0); return; }
    if (id === 'again') { loadMap(0); return; }
    if (id === 'next') { const k = state.kills; loadMap(state.mapIndex + 1, true); state.kills = k; return; }
    if (state.busy || state.screen !== 'battle' || state.phase !== 'player') return;
    if (id === 'wait' && state.selected) finishUnit(state.selected);
    if (id === 'strike' && state.forecast) void confirmStrike();
    if (id === 'endturn') { state.busy = true; void enemyPhase().then(() => { state.busy = false; }); }
  },
};

async function confirmStrike() {
  const f = state.forecast; if (!f) return;
  state.forecast = null; state.busy = true;
  const attacker = f.attacker;
  await strike(f.attacker, f.defender);
  state.busy = false;
  if (state.screen === 'battle') finishUnit(attacker);
  else checkEnd();
}

// ---- boot + render loop ----
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = VIEW.w; canvas.height = VIEW.h;
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
}
addEventListener('resize', fitCanvas); fitCanvas();
loadMap(0);
state.screen = 'title';
const shot = params.get('shot');
if (shot) applyShot(state, shot, { loadMap, selectUnit, refreshHighlights, forecast, floater, log });
attachInput(canvas, state, actions, BOARD);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const f of state.floaters) { f.life -= dt; f.rise += dt * 34; }
  state.floaters = state.floaters.filter(f => f.life > 0);
  for (const u of state.units) if (u.flash > 0) u.flash -= dt;
  state.buttons = [];
  drawBackdrop(ctx, state);
  drawBoard(ctx, state);
  drawUnits(ctx, state);
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'victory' || state.screen === 'defeat') drawEndCard(ctx, state);
  const status = document.getElementById('status');
  if (status) status.textContent = `${state.map.name}, turn ${state.turn}, score ${scoreOf(state)}. ${state.message}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
