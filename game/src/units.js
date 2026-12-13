// Emberlight Isles — unit classes for both armies.
// Every class differs in movement, range, power, durability and a signature ability.
export const CLASSES = {
  warden: { name: 'Lantern Warden', short: 'WARDEN', side: 'player', hp: 30, move: 4, atk: 9, def: 4,
    minRange: 1, maxRange: 1, hit: 90, crit: 5, color: '#f2b544', dark: '#8a5a12', glyph: 'W',
    ability: 'Aegis Guard', abilityText: 'Adjacent allies take 2 less damage.' },
  lancer: { name: 'Sky Lancer', short: 'LANCER', side: 'player', hp: 24, move: 6, atk: 10, def: 2,
    minRange: 1, maxRange: 1, hit: 88, crit: 15, color: '#4fc3d9', dark: '#17647a', glyph: 'L',
    ability: 'Gale Push', abilityText: 'Knockback 1 tile (+3 if blocked).' },
  archer: { name: 'Reed Archer', short: 'ARCHER', side: 'player', hp: 20, move: 5, atk: 9, def: 1,
    minRange: 2, maxRange: 3, hit: 92, crit: 12, color: '#7ed957', dark: '#2f6b1e', glyph: 'A',
    ability: 'High Ground', abilityText: '+15 hit and +1 range from a hill.' },
  mage: { name: 'Ember Mage', short: 'MAGE', side: 'player', hp: 19, move: 4, atk: 12, def: 0,
    minRange: 1, maxRange: 2, hit: 84, crit: 10, color: '#ff7a59', dark: '#8f2d16', glyph: 'M',
    ability: 'Ember Splash', abilityText: 'Enemies beside the target take half damage.' },
  mender: { name: 'Lantern Mender', short: 'MENDER', side: 'player', hp: 21, move: 5, atk: 6, def: 1,
    minRange: 1, maxRange: 2, hit: 90, crit: 0, color: '#ffd9ec', dark: '#9c4a72', glyph: '✚',
    ability: 'Mend Light', abilityText: 'Heal an ally (range 2) for 12 HP.' },
  imp: { name: 'Gloom Imp', short: 'IMP', side: 'enemy', hp: 18, move: 5, atk: 8, def: 1,
    minRange: 1, maxRange: 1, hit: 86, crit: 8, color: '#9b7ede', dark: '#4a2f7a', glyph: 'i',
    ability: 'Skitter', abilityText: 'Fast; hunts wounded keepers.' },
  spitter: { name: 'Mist Spitter', short: 'SPITTER', side: 'enemy', hp: 17, move: 4, atk: 9, def: 0,
    minRange: 2, maxRange: 3, hit: 84, crit: 6, color: '#5fd0b8', dark: '#1d5c4c', glyph: 's',
    ability: 'Mist Shot', abilityText: 'Spits gloom from 2–3 tiles away.' },
  wraith: { name: 'Thorn Wraith', short: 'WRAITH', side: 'enemy', hp: 20, move: 6, atk: 9, def: 1,
    minRange: 1, maxRange: 1, hit: 90, crit: 12, color: '#c9d6ff', dark: '#46538c', glyph: 'w',
    ability: 'Thorn Venom', abilityText: 'Poison: 3 dmg next turn.' },
  brute: { name: 'Dusk Brute', short: 'BRUTE', side: 'enemy', hp: 36, move: 3, atk: 13, def: 3,
    minRange: 1, maxRange: 1, hit: 80, crit: 5, color: '#e05d7a', dark: '#6e1f33', glyph: 'B',
    ability: 'Heavy Slam', abilityText: 'Slow, huge, and hits like a falling bell.' },
};

let nextId = 1;
export function makeUnit(classKey, x, y, name) {
  const c = CLASSES[classKey];
  return { id: nextId++, classKey, name: name || c.name, side: c.side, x, y,
    hp: c.hp, maxHp: c.hp, acted: false, moved: false, poison: 0, flash: 0 };
}
export function classOf(unit) { return CLASSES[unit.classKey]; }
