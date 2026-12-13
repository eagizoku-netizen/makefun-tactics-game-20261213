// Terrain and the three isle maps. Terrain changes movement cost, defence,
// accuracy and line of sight, so the same squad plays differently on each isle.
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, avoid: 0, blocksSight: false, passable: true, fill: '#79b657', edge: '#5d9440' },
  'T': { name: 'Grove', cost: 2, def: 2, avoid: 15, blocksSight: false, passable: true, fill: '#3e7d46', edge: '#2c5c33' },
  '^': { name: 'Hill', cost: 2, def: 1, avoid: 10, blocksSight: false, passable: true, fill: '#c2a05e', edge: '#9a7c40' },
  '~': { name: 'Sky-water', cost: 99, def: 0, avoid: 0, blocksSight: false, passable: false, fill: '#3d7dc4', edge: '#2a5d96' },
  '#': { name: 'Crystal', cost: 99, def: 0, avoid: 0, blocksSight: true, passable: false, fill: '#8f7fd6', edge: '#5f4fa8' },
  '*': { name: 'Beacon', cost: 1, def: 2, avoid: 5, blocksSight: false, passable: true, fill: '#e8c96a', edge: '#b8922e' },
};

export const MAPS = [
  { name: 'Isle 1 · First Lantern', objective: 'Defeat every gloom sprite',
    rows: [
      '............',
      '.TT....##...',
      '.TT..^^.....',
      '....~~~~..T.',
      '..*~~~~.....',
      '....~~~~..#.',
      '.^^.....TT..',
      '.....##..TT.',
      '............',
    ],
    players: [['warden',1,7],['lancer',2,8],['archer',0,6],['mage',1,5],['mender',0,8]],
    enemies: [['imp',10,1],['imp',9,3],['spitter',11,4],['wraith',10,7],['imp',8,6]] },
  { name: 'Isle 2 · The Split Grove', objective: 'Defeat every gloom sprite',
    rows: [
      '....##......',
      '.TT.##..TT..',
      '.TT....~.TT.',
      '...^^..~....',
      '..*....~..#.',
      '...^^..~....',
      '.TT....~.TT.',
      '.TT.##..TT..',
      '....##......',
    ],
    players: [['warden',1,4],['lancer',2,6],['archer',0,2],['mage',1,7],['mender',0,5]],
    enemies: [['imp',10,1],['spitter',11,3],['wraith',9,5],['imp',10,7],['spitter',11,6],['brute',9,4]] },
  { name: 'Isle 3 · Dusk Bell Summit', objective: 'Defeat the Dusk Brute and its court',
    rows: [
      '..TT....TT..',
      '.T..####..T.',
      '....#..#....',
      '.^^......^^.',
      '.....*......',
      '.^^..~~..^^.',
      '.....~~.....',
      '.TT..~~..TT.',
      '............',
    ],
    players: [['warden',5,8],['lancer',3,8],['archer',2,7],['mage',8,8],['mender',6,8]],
    enemies: [['brute',5,2],['wraith',3,2],['wraith',8,2],['spitter',1,1],['spitter',10,1],['imp',4,4],['imp',7,4]] },
];

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]];
}
export function terrainCharAt(map, x, y) { return map.rows[y][x]; }
