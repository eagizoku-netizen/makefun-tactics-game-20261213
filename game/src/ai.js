// Enemy AI: every gloom sprite scores every reachable tile and every target it
// could strike from there — damage, kills, wounded targets, safe ground and
// counter-attack risk all count — then takes the best plan.
import { reachableTiles, canAttackFrom, forecast, dist } from './rules.js';
import { terrainAt } from './maps.js';

export function planEnemyMove(state, unit) {
  const foes = state.units.filter(u => u.hp > 0 && u.side === 'player');
  if (!foes.length) return null;
  const reach = reachableTiles(state, unit);
  let best = null;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const ground = terrainAt(state.map, x, y);
    for (const foe of foes) {
      if (!canAttackFrom(state, unit, x, y, foe)) continue;
      const f = forecast(state, unit, foe, x, y);
      let score = f.dmg * (f.hit / 100) * 10;
      if (f.kills) score += 90;
      score += (1 - foe.hp / foe.maxHp) * 26;          // finish the wounded
      if (foe.classKey === 'mender') score += 14;       // silence the healer
      if (foe.classKey === 'mage') score += 8;
      score += ground.def * 4 + ground.avoid * 0.15;   // prefer safe ground
      if (f.counter) score -= f.counterDmg * (f.counterHit / 100) * 6;
      if (unit.hp <= 8 && f.counter && f.counterDmg >= unit.hp) score -= 60;
      if (!best || score > best.score) best = { x, y, target: foe, score };
    }
  }
  if (best) return best;
  // Nobody in reach: advance toward the nearest keeper, preferring cover.
  let bestTile = { x: unit.x, y: unit.y }, bestScore = -1e9;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const nearest = Math.min(...foes.map(f => Math.abs(f.x - x) + Math.abs(f.y - y)));
    const ground = terrainAt(state.map, x, y);
    const score = -nearest * 10 + ground.def * 3 + ground.avoid * 0.1;
    if (score > bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  return { ...bestTile, target: null, score: 0 };
}
