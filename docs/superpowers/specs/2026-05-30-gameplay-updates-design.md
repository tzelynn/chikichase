# Gameplay updates design

Date: 2026-05-30

Three gameplay updates to Chiki Chase:

1. Allow level selection from the keyboard (arrows + Enter).
2. Generate more levels — 9 total, laid out in a grid.
3. Change the "you win" screen background to yellow.

This is a build-free ES-module project. Keep logic out of the I/O wrappers
(`ui.js`, `input.js`, `audio.js`, `assets.js`) so it stays testable. Behavior
should remain faithful to the pygame original where it overlaps.

---

## 1. Keyboard level selection (arrows + Enter)

Navigate the level-select grid with a highlighted cursor; Enter selects.

### `js/input.js`

Add one-shot directional navigation alongside the existing held-movement flags
(`left`/`right`/`jump`) and the existing one-shot consumers
(`consumeConfirm`/`consumeTap`):

- New field `_nav = null`.
- New consumer `consumeNav()` — returns the latched `{ dx, dy }` (or `null`),
  then clears it. Same pattern as `consumeConfirm`/`consumeTap`.
- In `_key`, on a **key-down edge only** (`down && !e.repeat`), latch `_nav`:
  - `ArrowLeft` / `KeyA` → `{ dx: -1, dy: 0 }`
  - `ArrowRight` / `KeyD` → `{ dx: 1, dy: 0 }`
  - `ArrowUp` / `KeyW` → `{ dx: 0, dy: -1 }`
  - `ArrowDown` / `KeyS` → `{ dx: 0, dy: 1 }`
- Add `ArrowDown` / `KeyS` handling (currently unhandled). They drive menu nav
  only; they do not affect movement flags. `preventDefault` for `ArrowDown` to
  stop page scroll.
- The held-movement flags (`left`/`right`/`jump`) keep working exactly as
  before for the PLAYING state — nav is additive and does not change them.

`e.repeat` guards against auto-repeat spamming the cursor while a key is held.

### `js/game.js`

- New state field `this.selectedTile` (level index under the cursor).
- On entering `LEVEL_SELECT` (in `_go`, or a small helper called from it),
  initialize `selectedTile` to the highest unlocked level index
  (largest `i` for which `storage.isUnlocked(i)` is true), clamped to
  `LEVELS.length - 1`.
- In the `LEVEL_SELECT` case of `_fixedUpdate`:
  - `const nav = this.input.consumeNav(); if (nav) this._moveSelection(nav.dx, nav.dy);`
  - `if (confirm) { load + go to PLAYING if that tile is unlocked, else ignore }`
  - `if (tap) this._handleLevelSelectTap(tap);` (unchanged).
- `_moveSelection(dx, dy)` computes the new index from the 3-column grid
  (see section 2 for geometry): new column/row are clamped to valid bounds
  (no wrap-around), and the resulting index is clamped to
  `[0, LEVELS.length - 1]`. The cursor MAY rest on locked tiles so the player
  can see them; Enter only enters unlocked tiles.
- Render a highlight border (e.g. a 4px stroked rect in a visible color) around
  `_levelTile(selectedTile)` in `_renderLevelSelect`.

---

## 2. More levels — 9 total, grid layout

### `js/levels.js`

Add 6 new levels, ids 3–8, for 9 total. Food cycles `corn → egg → taco`
across the new levels (only those three food sprites exist). All levels use the
existing tile vocabulary in `TILES` (ground/soil/cloud tokens, `cactus`,
food). No new art.

Design constraints (so levels are solvable under the ported physics):

- Jump apex is ≈ 75px ≈ 1.5 blocks (BS = 50). So vertical steps are **one
  block** at a time; never require a two-block jump.
- Horizontal airtime clears roughly a one-block gap while rising one block.
  Keep gaps at or below that, or bridge them with clouds.
- Use cacti (`hazard`) to add difficulty; ensure a safe path exists.
- Each level has exactly one food tile, reachable by the staircase/clouds.
- Difficulty escalates across the 6 new levels.

Each new level is hand-traced against these limits to confirm it is winnable.

### `js/game.js`

- Add `_levelTile(i)` returning `{ x, y, w, h }` for a **3-column grid**:
  - `col = i % 3`, `row = Math.floor(i / 3)`
  - `x = 60 + col * 180`, `y = 200 + row * 130`, `w = 120`, `h = 100`
  - For 9 levels this is a clean 3×3 that fits the 600×600 logical space.
- Replace the two duplicated hardcoded tile rects
  (`{ x: 80 + i * 160, y: 250, w: 120, h: 120 }`) in `_handleLevelSelectTap`
  and `_renderLevelSelect` with calls to `_levelTile(i)`. The keyboard highlight
  uses it too.
- `PUNS`: replace the 3-element array (indexed by `levelIndex`) with a
  food → pun map and look it up by the level's `food` in `_renderLevelComplete`:
  - `{ corn: "a-maize-ing!", egg: "egg-cellent!", taco: "spec-taco-lar!" }`
  - This auto-scales as foods cycle; no per-level pun list to maintain.

---

## 3. "You win" screen → yellow

### `js/game.js`

`_renderGameComplete` draws the GAME_COMPLETE ("you win!") screen. Change the
background from `redbg` to `yellowbg`. The `yellowbg` asset is already loaded.
Grey/black text remains readable on yellow; no color changes needed.

---

## 4. Ship to installed clients

### `sw.js`

Bump `CACHE` from `"chiki-chase-v2"` to `"chiki-chase-v3"`. No JS files or
assets are added or renamed, so `SHELL` is unchanged — but the service worker
is cache-first, so without a version bump installed PWAs keep serving the old
`game.js` / `input.js` / `levels.js`. The bump forces a refresh.

---

## Testing

- `tests/world.test.js`: add a test that iterates `LEVELS`, asserts each parses
  via `parseLevel` without throwing, and contains exactly one block of
  `kind === "food"`. Guards the new levels structurally.
- Existing `physics`, `storage`, `world`, and `smoke` suites must stay green.
- Reachability is not unit-testable; new levels are verified by hand-tracing
  against the jump limits above, and optionally by running the game and playing
  through them.

## Out of scope

- New food/background art.
- Changing physics constants or movement behavior.
- Touch-control changes (touch level-select via taps is unchanged).
