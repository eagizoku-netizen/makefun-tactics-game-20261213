# makefun-tactics-game-20261213

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/eagizoku-netizen/makefun-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/eagizoku-netizen/makefun-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

## 🏮 Emberlight Isles — turn-based tactics

The gloom sprites have snuffed the sky-isle beacons. Lead **5 lantern keepers**
across **3 isles** on a **12×9 grid**, use terrain for cover, and relight every
beacon. Defeat every foe to sail on; lose all 5 keepers and the light dies.

![Cover: mage aimed at a gloom imp, blue move tiles and red strike tiles on the isle grid](screenshots/1-cover.jpg)

## How to play

1. Click a gold-ringed keeper — **blue tiles** are where it can move.
2. **Red tiles** are who it can strike. Click a foe to aim: the **combat
   forecast** shows damage, hit %, crit % and the counter-attack before you commit.
3. Click the foe again (or **STRIKE**) to attack. **Esc** undoes a move.
4. **END TURN** hands over to the gloom sprites, who hunt your wounded
   keepers and your healer first.

Keyboard: WASD/arrows move the cursor, Enter/Z confirm, Esc/X cancel,
E/Space end turn, R restart, M mute. Mouse: click to select/move/strike,
hover any unit to inspect it.

## What's inside (real counts)

- **9 unit classes** — 5 keepers (Lantern Warden, Sky Lancer, Reed Archer,
  Ember Mage, Lantern Mender) and 4 gloom sprites (Gloom Imp, Mist Spitter,
  Thorn Wraith, Dusk Brute), each with its own move, range, ATK/DEF/HP and
  silhouette.
- **6 signature abilities** — Aegis Guard (adjacent allies −2 damage),
  Gale Push (knockback), High Ground (hill = +15 hit, +1 range),
  Ember Splash (area damage), Mend Light (heal 12 + cleanse), Thorn Venom (poison).
- **6 terrain types** — meadow, grove (+2 DEF, +15 avoid, cost 2), hill
  (+1 DEF, +10 avoid), sky-water (impassable), crystal (blocks line of sight),
  beacon (+2 DEF, heals 4 at turn start).
- **3 maps** — First Lantern (5 foes), The Split Grove (6 foes),
  Dusk Bell Summit (7 foes including the Brute).
- **Enemy AI** that scores every reachable tile and target: expected damage,
  kills, wounded targets, healer priority, safe ground, counter-attack risk.
- **Full feedback** — damage forecast with hit breakdown, MISS/CRIT floaters,
  a battle log that explains every roll, HP bars, turn-order bar, score
  (kills × 100 + keeper HP × 5 + isle bonus − turns × 15).
- **WebAudio sound effects** generated in code (no audio files), mute toggle.
- Title, victory and defeat screens; restart at any time.

## Run it

Static files, no build step, no network requests:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html`.

Hand-in program (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/units.js` — the 9 classes · `maps.js` — terrain + 3 isles
- `game/src/rules.js` — movement, line of sight, combat forecast
- `game/src/ai.js` — enemy planning · `render.js` — board + figures
- `game/src/hud.js` — panels, forecast, log, title/end cards
- `game/src/input.js` — mouse + keyboard · `audio.js` — synth SFX
- `game/src/shots.js` — reproducible screenshot scenes (`?shot=cover&seed=7`)
- `game/src/main.js` — state and turn flow

Original names, art (drawn in canvas code) and sounds. MIT licensed.
