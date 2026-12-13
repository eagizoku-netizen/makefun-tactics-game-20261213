// Pure tactics rules: movement flood-fill, line of sight, combat forecast.
import { classOf } from './units.js';
import { terrainAt, terrainCharAt } from './maps.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function unitAt(units, x, y) { return units.find(u => u.hp > 0 && u.x === x && u.y === y) || null; }

// Dijkstra over terrain costs. Allies can be passed through, enemies block,
// nobody may stop on an occupied tile.
export function reachableTiles(state, unit) {
  const map = state.map, W = map.rows[0].length, H = map.rows.length;
  const budget = classOf(unit).move;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = queue.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const t = terrainAt(map, nx, ny);
      if (!t.passable) continue;
      const occ = unitAt(state.units, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nc = cost + t.cost;
      if (nc > budget) continue;
      if (nc < (best.get(key(nx, ny)) ?? 99)) { best.set(key(nx, ny), nc); queue.push([nc, nx, ny]); }
    }
  }
  const out = new Map();
  for (const [k, cost] of best) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(state.units, x, y);
    if (!occ || occ === unit) out.set(k, cost);
  }
  return out;
}

// Crystal blocks sight for ranged attacks (sampled along the tile line).
export function hasLineOfSight(state, from, to) {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y)) * 4;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(from.x + (to.x - from.x) * i / steps);
    const y = Math.round(from.y + (to.y - from.y) * i / steps);
    if ((x !== from.x || y !== from.y) && (x !== to.x || y !== to.y)) {
      const t = terrainAt(state.map, x, y);
      if (t && t.blocksSight) return false;
    }
  }
  return true;
}

export function effectiveRange(state, unit) {
  const c = classOf(unit);
  let max = c.maxRange;
  if (unit.classKey === 'archer' && terrainCharAt(state.map, unit.x, unit.y) === '^') max += 1;
  return { min: c.minRange, max };
}

export function canAttackFrom(state, attacker, ax, ay, target) {
  const r = effectiveRange(state, { ...attacker, x: ax, y: ay });
  const d = Math.abs(ax - target.x) + Math.abs(ay - target.y);
  if (d < r.min || d > r.max) return false;
  if (d > 1 && !hasLineOfSight(state, { x: ax, y: ay }, target)) return false;
  return true;
}

// Tiles an attacker could strike from its current position (for range display).
export function attackTilesFrom(state, unit, ax = unit.x, ay = unit.y) {
  const r = effectiveRange(state, { ...unit, x: ax, y: ay });
  const out = [];
  for (let y = 0; y < state.map.rows.length; y++)
    for (let x = 0; x < state.map.rows[0].length; x++) {
      const d = Math.abs(ax - x) + Math.abs(ay - y);
      if (d >= r.min && d <= r.max && (d === 1 || hasLineOfSight(state, { x: ax, y: ay }, { x, y })))
        out.push([x, y]);
    }
  return out;
}

// Full forecast with a readable breakdown, so a miss never feels unexplained.
export function forecast(state, attacker, defender, ax = attacker.x, ay = attacker.y) {
  const ac = classOf(attacker), dc = classOf(defender);
  const dTerr = terrainAt(state.map, defender.x, defender.y);
  const aChar = terrainCharAt(state.map, ax, ay);
  let hit = ac.hit - dTerr.avoid;
  const notes = [`base ${ac.hit}`];
  if (dTerr.avoid) notes.push(`${dTerr.name} −${dTerr.avoid}`);
  if (attacker.classKey === 'archer' && aChar === '^') { hit += 15; notes.push('hill +15'); }
  hit = Math.max(5, Math.min(100, hit));
  let guard = 0;
  if (defender.side === 'player' && state.units.some(u => u.hp > 0 && u.classKey === 'warden'
      && u !== defender && dist(u, defender) === 1)) guard = 2;
  const dmg = Math.max(1, ac.atk - dc.def - dTerr.def - guard);
  const counter = canAttackFrom(state, defender, defender.x, defender.y, { ...attacker, x: ax, y: ay });
  let counterDmg = 0, counterHit = 0;
  if (counter) {
    const aTerr = terrainAt(state.map, ax, ay);
    counterHit = Math.max(5, Math.min(100, dc.hit - aTerr.avoid));
    counterDmg = Math.max(1, dc.atk - ac.def - aTerr.def);
  }
  return { hit, dmg, crit: ac.crit, notes, terrainDef: dTerr.def, guard,
    counter, counterHit, counterDmg, kills: dmg >= defender.hp };
}
