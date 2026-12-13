// Reproducible screenshot scenes (?shot=cover|battle|forecast|victory&seed=7).
// Each scene is a real mid-game state rendered by the normal draw path —
// nothing is composited. Normal play never touches this file's scenes.
// state.kills must match the board: kills + FOES LEFT = the map's foe total
// (cover/forecast 0+5, battle 0+6, victory 7+0).
function place(state, classKey, x, y, hp) {
  const u = state.units.find(a => a.classKey === classKey && a.hp > 0 && !a._placed)
    || state.units.find(a => a.classKey === classKey);
  u.x = x; u.y = y; if (hp) u.hp = hp; u._placed = true;
  return u;
}

export function applyShot(state, shot, api) {
  const { loadMap, selectUnit, refreshHighlights, forecast, floater, log } = api;
  if (shot === 'cover') {
    loadMap(0); state.turn = 3; state.kills = 0;
    place(state, 'warden', 5, 6, 26); place(state, 'lancer', 6, 7, 24);
    place(state, 'archer', 3, 4, 20); const mage = place(state, 'mage', 6, 2, 17);
    place(state, 'mender', 4, 6, 21);
    const imp = place(state, 'imp', 8, 2, 13);
    place(state, 'spitter', 10, 3, 17); place(state, 'wraith', 8, 6, 20);
    place(state, 'imp', 10, 7, 18); place(state, 'imp', 11, 5, 11);
    selectUnit(mage); // blue move tiles + red strike tiles together
    state.forecast = { attacker: mage, defender: imp, ...forecast(state, mage, imp) };
    state.inspect = imp; state.cursor = { x: 8, y: 2 };
    log('LANCER hits IMP for 9. IMP HP 9/18.');
    log('✚ MENDER mends WARDEN for 8 HP.');
    state.message = 'Aim: MAGE → IMP. Click the foe again (or STRIKE) to attack.';
  } else if (shot === 'battle') {
    loadMap(1); state.turn = 4; state.kills = 0;
    place(state, 'warden', 4, 4, 22); place(state, 'lancer', 5, 5, 18);
    place(state, 'archer', 3, 3, 20); const mage = place(state, 'mage', 4, 6, 14);
    place(state, 'mender', 3, 4, 21);
    place(state, 'brute', 8, 4, 29); place(state, 'imp', 7, 3, 9);
    place(state, 'spitter', 9, 5, 17); const wraith = place(state, 'wraith', 6, 6, 12);
    place(state, 'imp', 9, 7, 18); place(state, 'spitter', 10, 2, 8);
    selectUnit(mage); state.stage = 'act'; refreshHighlights();
    state.forecast = { attacker: mage, defender: wraith, ...forecast(state, mage, wraith) };
    state.inspect = wraith; state.cursor = { x: 6, y: 6 };
    floater(7, 3, 'CRIT 14!', '#ffe14d', true);
    floater(5, 5, '-6', '#ff6b5e');
    floater(4, 4, '+8', '#7dffb0');
    log('LANCER crits IMP for 14 (critical!).');
    log('🔥 Ember splash burns WRAITH for 5.');
    log('BRUTE hits WARDEN for 7 — Aegis Guard absorbed 2.');
    for (const f of state.floaters) f.life = 99; // hold the moment for the screenshot
    state.message = 'Mage aimed at the Wraith — splash will burn its neighbours too.';
  } else if (shot === 'forecast') {
    loadMap(0); state.turn = 2; state.kills = 0;
    place(state, 'warden', 4, 6, 30); place(state, 'lancer', 5, 7, 24);
    const archer = place(state, 'archer', 5, 2, 20);
    place(state, 'mage', 3, 5, 19); place(state, 'mender', 2, 6, 21);
    const imp = place(state, 'imp', 8, 2, 18);
    place(state, 'spitter', 10, 4, 17); place(state, 'wraith', 8, 6, 20);
    place(state, 'imp', 10, 7, 18); place(state, 'imp', 9, 3, 18);
    selectUnit(archer); state.stage = 'act'; refreshHighlights();
    state.forecast = { attacker: archer, defender: imp, ...forecast(state, archer, imp) };
    state.inspect = imp; state.cursor = { x: 8, y: 2 };
    log('ARCHER takes the hill: +15 hit, range 2–4.');
    state.message = 'High Ground: hill gives the Archer +15 hit and +1 range.';
  } else if (shot === 'victory') {
    loadMap(2); state.turn = 6; state.kills = 7;
    place(state, 'warden', 5, 4, 24); place(state, 'lancer', 4, 5, 19);
    place(state, 'archer', 3, 6, 20); place(state, 'mage', 7, 5, 15);
    place(state, 'mender', 6, 6, 21);
    for (const u of state.units) if (u.side === 'enemy') u.hp = 0;
    state.screen = 'victory'; state.selected = null;
    state.moveTiles = state.attackTiles = null;
    log('🏮 Every gloom sprite defeated — the isle is relit!');
    state.message = 'The Dusk Bell Summit burns bright again.';
  }
}
