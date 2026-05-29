# Corny Chicken Web Platformer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the pygame game `pygame_corn_chase.py` to a build-free, installable (PWA) web platformer playable with keyboard on desktop and on-screen touch buttons on mobile.

**Architecture:** Vanilla JS ES modules render to a single 600×600 logical Canvas that scales responsively. A fixed-timestep loop drives a small state machine (TITLE → LEVEL_SELECT → PLAYING → PAUSED → LEVEL_COMPLETE → GAME_COMPLETE). Pure logic (physics, collision, level parsing, storage) lives in DOM-free modules unit-tested with Vitest; rendering/input/audio modules wrap them. A service worker + web manifest make it offline-capable and installable.

**Tech Stack:** HTML5 Canvas, vanilla ES modules, Web Audio API, localStorage, Service Worker / Web App Manifest. Dev-only: Vitest + jsdom.

---

## File Structure

```
index.html               canvas, touch-control overlay, PWA <link>s, module entry
manifest.webmanifest      PWA manifest
sw.js                     service worker (offline cache of app shell + assets)
css/style.css             responsive layout, letterboxing, touch controls
package.json              dev deps (vitest, jsdom) + scripts
js/
  config.js               constants: dimensions, physics, colors, asset manifest, tile legend
  storage.js              localStorage best-times, unlocked levels, mute (DOM-free + injectable backend)
  physics.js              pure collision + velocity math (DOM-free)
  levels.js               the 3 level grids (token arrays)
  world.js                parse a level grid -> {blocks, clouds} (DOM-free parse)
  cloud.js                moving-platform behaviour (DOM-free update + draw)
  player.js               chicken: input->intent, animation, uses physics; draw
  input.js                keyboard + touch -> unified input state
  audio.js                Web Audio synthesized SFX + music, mute toggle
  assets.js               preload images + font with progress + error reporting
  ui.js                   canvas helpers: scaling setup, draw image, centered text, fades
  game.js                 state machine + fixed-timestep loop + screen rendering
  main.js                 bootstrap entry
tests/
  storage.test.js
  physics.test.js
  world.test.js
icons/                    PWA icons (generated from chicken art)
README.md
```

Notes on existing assets (exact case matters on case-sensitive hosts):
- Backgrounds use `.PNG` (uppercase): `assets/backgrounds/bluebg.PNG`, `greenbg.PNG`, `orangebg.PNG`, `redbg.PNG`, `yellowbg.PNG`.
- Everything else is lowercase `.png`. Font: `assets/fonts/Winkle-Regular.ttf`.

Ported constants (from `pygame_corn_chase.py`): logical screen 600×600, block size `bs=50`, FPS 60, player size 39×45, start at (25, 525). Move speed 3/step. Jump sets `jumping=4` and `vv=0`; while `jumping` decrement and `vv -= 4`; else `vv += 3` capped at 10. Horizontal clamp to x∈[25, 535]; vertical clamp to y∈[75, 525]. `floating` persists across frames (set true on jump, false on landing) — this is the original behaviour and must be preserved.

---

## Task 1: Project scaffold and test tooling

**Files:**
- Create: `package.json`
- Create: `tests/smoke.test.js`
- Create: `.gitignore`

- [ ] **Step 1: Create `.gitignore`**

```
node_modules/
.DS_Store
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "corny-chicken",
  "version": "1.0.0",
  "description": "Corny Chicken — a web platformer (PWA).",
  "type": "module",
  "private": true,
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "serve": "python3 -m http.server 8080"
  },
  "devDependencies": {
    "vitest": "^2.1.0",
    "jsdom": "^25.0.0"
  }
}
```

- [ ] **Step 3: Write a smoke test**

`tests/smoke.test.js`:
```js
import { describe, it, expect } from "vitest";

describe("tooling", () => {
  it("runs vitest", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 4: Install deps and run the smoke test**

Run: `npm install && npm test`
Expected: install succeeds; 1 test file, 1 test passing.

- [ ] **Step 5: Commit**

```bash
git add package.json .gitignore tests/smoke.test.js
git commit -m "chore: scaffold project with vitest tooling"
```

---

## Task 2: Config constants, asset manifest, and tile legend

**Files:**
- Create: `js/config.js`

- [ ] **Step 1: Write `js/config.js`**

```js
// Logical (design) resolution. All game math is in this space.
export const LOGICAL_W = 600;
export const LOGICAL_H = 600;
export const BS = 50; // block size from the original
export const FPS = 60;
export const STEP = 1 / FPS; // fixed timestep seconds

// Player + physics (ported from pygame_corn_chase.py)
export const PHYS = {
  PLAYER_W: 39,
  PLAYER_H: 45,
  START_X: 25,
  START_Y: LOGICAL_H - 75, // 525
  MOVE_SPEED: 3,
  JUMP_FRAMES: 4,
  JUMP_ACCEL: 4,
  GRAVITY: 3,
  MAX_FALL: 10,
  LEFT_BOUND: 25,
  RIGHT_BOUND: LOGICAL_W - 65, // 535
  FLOOR: LOGICAL_H - 75, // 525
  CEIL: 75,
  ANIM_COOLDOWN: 7, // frames between walk-frame changes
};

export const COLORS = {
  white: "#ffffff",
  grey: "#464646",
  black: "#000000",
  red: "#ff9e9e",
};

// Asset manifest: key -> path. Backgrounds are .PNG (uppercase) on disk.
export const ASSETS = {
  // backgrounds
  redbg: "assets/backgrounds/redbg.PNG",
  orangebg: "assets/backgrounds/orangebg.PNG",
  yellowbg: "assets/backgrounds/yellowbg.PNG",
  greenbg: "assets/backgrounds/greenbg.PNG",
  bluebg: "assets/backgrounds/bluebg.PNG",
  // buttons
  pause: "assets/buttons/pause.png",
  play: "assets/buttons/play.png",
  home: "assets/buttons/home.png",
  restart: "assets/buttons/restart.png",
  // platforms / ground / soil
  groundc: "assets/platforms/groundc50.png",
  grounds: "assets/platforms/grounds.png",
  groundl: "assets/platforms/groundl50.png",
  groundr: "assets/platforms/groundr50.png",
  groundt: "assets/platforms/groundt50.png",
  groundtc: "assets/platforms/groundtc.png",
  groundtr: "assets/platforms/groundtr50.png",
  groundtl: "assets/platforms/groundtl50.png",
  soilbs: "assets/platforms/soilbs50.png",
  soilbdc: "assets/platforms/soilbdc50.png",
  soilbdl: "assets/platforms/soilbdl50.png",
  soilbdr: "assets/platforms/soilbdr50.png",
  soilc: "assets/platforms/soilc50.png",
  soill: "assets/platforms/soill50.png",
  soilr: "assets/platforms/soilr50.png",
  soil: "assets/platforms/soil50.png",
  cloud1: "assets/platforms/cloud1.png",
  cloud2: "assets/platforms/cloud2.png",
  // obstacles + food
  cactus: "assets/obstacles/cactus.png",
  corn: "assets/food/corn.png",
  egg: "assets/food/egg.png",
  taco: "assets/food/taco.png",
  // characters
  chickenl1: "assets/characters/chickenl1.png",
  chickenl2: "assets/characters/chickenl2.png",
  chickenl3: "assets/characters/chickenl3.png",
  chickenr1: "assets/characters/chickenr1.png",
  chickenr2: "assets/characters/chickenr2.png",
  chickenr3: "assets/characters/chickenr3.png",
  bigchicken: "assets/characters/chickenl300.png",
};

export const FONT = { family: "Winkle", url: "assets/fonts/Winkle-Regular.ttf" };

// Walk-cycle frame order (mirrors original: f1, f2, f1, f3).
export const WALK_RIGHT = ["chickenr1", "chickenr2", "chickenr1", "chickenr3"];
export const WALK_LEFT = ["chickenl1", "chickenl2", "chickenl1", "chickenl3"];

// Tile legend: token -> { asset, kind }. kind in {"solid","food","hazard"}.
// Empty cells use 0. Clouds use "ch:dist:speed" / "cv:dist:speed" strings.
export const TILES = {
  gl: { asset: "groundl", kind: "solid" },
  gr: { asset: "groundr", kind: "solid" },
  gc: { asset: "groundc", kind: "solid" },
  gs: { asset: "grounds", kind: "solid" },
  gt: { asset: "groundt", kind: "solid" },
  gtc: { asset: "groundtc", kind: "solid" },
  gtl: { asset: "groundtl", kind: "solid" },
  gtr: { asset: "groundtr", kind: "solid" },
  so: { asset: "soil", kind: "solid" },
  sl: { asset: "soill", kind: "solid" },
  sr: { asset: "soilr", kind: "solid" },
  sc: { asset: "soilc", kind: "solid" },
  sbs: { asset: "soilbs", kind: "solid" },
  sbdc: { asset: "soilbdc", kind: "solid" },
  sbdl: { asset: "soilbdl", kind: "solid" },
  sbdr: { asset: "soilbdr", kind: "solid" },
  cactus: { asset: "cactus", kind: "hazard" },
  corn: { asset: "corn", kind: "food" },
  egg: { asset: "egg", kind: "food" },
  taco: { asset: "taco", kind: "food" },
};
```

- [ ] **Step 2: Commit**

```bash
git add js/config.js
git commit -m "feat: add config constants, asset manifest, and tile legend"
```

---

## Task 3: Storage module (TDD)

**Files:**
- Create: `js/storage.js`
- Test: `tests/storage.test.js`

`storage.js` accepts an injectable backend (defaults to `localStorage`) so it is testable in Node and degrades gracefully when storage is unavailable.

- [ ] **Step 1: Write failing tests**

`tests/storage.test.js`:
```js
import { describe, it, expect, beforeEach } from "vitest";
import { createStorage } from "../js/storage.js";

function memoryBackend() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

describe("storage", () => {
  let s;
  beforeEach(() => { s = createStorage(memoryBackend()); });

  it("level 0 unlocked by default, others locked", () => {
    expect(s.isUnlocked(0)).toBe(true);
    expect(s.isUnlocked(1)).toBe(false);
  });

  it("unlocking a level persists", () => {
    s.unlock(1);
    expect(s.isUnlocked(1)).toBe(true);
  });

  it("records a best time and reports whether it improved", () => {
    expect(s.recordTime(0, 12.5)).toBe(true); // first time is a best
    expect(s.getBest(0)).toBe(12.5);
    expect(s.recordTime(0, 15.0)).toBe(false); // slower, not a best
    expect(s.getBest(0)).toBe(12.5);
    expect(s.recordTime(0, 9.0)).toBe(true); // faster
    expect(s.getBest(0)).toBe(9.0);
  });

  it("mute defaults to false and toggles persistently", () => {
    expect(s.isMuted()).toBe(false);
    s.setMuted(true);
    expect(s.isMuted()).toBe(true);
  });

  it("degrades gracefully with a throwing backend", () => {
    const bad = { getItem: () => { throw new Error("blocked"); },
                  setItem: () => { throw new Error("blocked"); } };
    const g = createStorage(bad);
    expect(g.isUnlocked(0)).toBe(true);
    expect(() => g.unlock(1)).not.toThrow();
    expect(g.getBest(0)).toBe(null);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/storage.test.js`
Expected: FAIL ("createStorage is not a function" / module not found).

- [ ] **Step 3: Implement `js/storage.js`**

```js
const PREFIX = "cornychicken:";
const KEY_UNLOCKED = PREFIX + "unlocked"; // highest unlocked index
const KEY_MUTED = PREFIX + "muted";
const bestKey = (i) => `${PREFIX}best:${i}`;

export function createStorage(backend) {
  const read = (k) => {
    try { return backend.getItem(k); } catch { return null; }
  };
  const write = (k, v) => {
    try { backend.setItem(k, v); } catch { /* storage unavailable: ignore */ }
  };

  const highestUnlocked = () => {
    const raw = read(KEY_UNLOCKED);
    const n = raw == null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  };

  return {
    isUnlocked(index) { return index <= highestUnlocked(); },
    unlock(index) {
      if (index > highestUnlocked()) write(KEY_UNLOCKED, index);
    },
    getBest(index) {
      const raw = read(bestKey(index));
      if (raw == null) return null;
      const n = parseFloat(raw);
      return Number.isFinite(n) ? n : null;
    },
    recordTime(index, seconds) {
      const best = this.getBest(index);
      if (best == null || seconds < best) {
        write(bestKey(index), seconds);
        return true;
      }
      return false;
    },
    isMuted() { return read(KEY_MUTED) === "1"; },
    setMuted(muted) { write(KEY_MUTED, muted ? "1" : "0"); },
  };
}

// Browser default; safe even when localStorage access throws.
export function defaultStorage() {
  let backend;
  try { backend = window.localStorage; } catch { backend = null; }
  if (!backend) backend = { getItem: () => null, setItem: () => {} };
  return createStorage(backend);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/storage.test.js`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add js/storage.js tests/storage.test.js
git commit -m "feat: add localStorage-backed storage with graceful fallback"
```

---

## Task 4: Physics module (TDD)

**Files:**
- Create: `js/physics.js`
- Test: `tests/physics.test.js`

This is the pure, faithfully-ported collision/velocity math — the heart of the game.

- [ ] **Step 1: Write failing tests**

`tests/physics.test.js`:
```js
import { describe, it, expect } from "vitest";
import { aabb, computeVerticalVelocity, resolveCollisions } from "../js/physics.js";
import { PHYS } from "../js/config.js";

describe("aabb", () => {
  it("detects overlap and ignores edge-only touching", () => {
    expect(aabb(0, 0, 10, 10, 5, 5, 10, 10)).toBe(true);
    expect(aabb(0, 0, 10, 10, 10, 0, 10, 10)).toBe(false); // touching edge only
    expect(aabb(0, 0, 10, 10, 20, 20, 5, 5)).toBe(false);
  });
});

describe("computeVerticalVelocity", () => {
  it("applies upward impulse while jumping and counts down frames", () => {
    expect(computeVerticalVelocity(0, 4)).toEqual({ vv: -4, jumping: 3 });
  });
  it("applies gravity when not jumping, capped at MAX_FALL", () => {
    expect(computeVerticalVelocity(0, 0)).toEqual({ vv: 3, jumping: 0 });
    expect(computeVerticalVelocity(PHYS.MAX_FALL, 0)).toEqual({ vv: PHYS.MAX_FALL, jumping: 0 });
  });
});

describe("resolveCollisions", () => {
  const w = PHYS.PLAYER_W, h = PHYS.PLAYER_H;

  it("moves freely when there are no blocks", () => {
    const r = resolveCollisions(100, 100, w, h, 3, 5, 5, true, []);
    expect(r).toMatchObject({ x: 103, y: 105, vv: 5, floating: true });
  });

  it("lands on a solid block below, zeroing velocity and clearing floating", () => {
    // block top at y=200; player bottom currently above it, falling.
    const block = { x: 100, y: 200, w: 40, h: 40, kind: "solid" };
    const r = resolveCollisions(100, 160, w, h, 0, 30, 5, true, [block]);
    expect(r.y + h).toBe(block.y); // bottom snapped to block top
    expect(r.vv).toBe(0);
    expect(r.floating).toBe(false);
  });

  it("blocks horizontal movement into a solid wall", () => {
    const wall = { x: 150, y: 100, w: 40, h: 40, kind: "solid" };
    const r = resolveCollisions(120, 100, w, h, 20, 0, 0, false, [wall]);
    expect(r.x).toBe(120); // dx zeroed
  });

  it("flags hazard contact", () => {
    const spike = { x: 100, y: 110, w: 40, h: 40, kind: "hazard" };
    const r = resolveCollisions(100, 100, w, h, 0, 5, 5, true, [spike]);
    expect(r.hitHazard).toBe(true);
  });

  it("flags food contact without blocking movement", () => {
    const food = { x: 105, y: 105, w: 40, h: 40, kind: "food" };
    const r = resolveCollisions(100, 100, w, h, 3, 3, 5, true, [food]);
    expect(r.hitFood).toBe(true);
    expect(r.x).toBe(103);
    expect(r.y).toBe(103);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/physics.test.js`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `js/physics.js`**

```js
import { PHYS } from "./config.js";

// Strict-inequality AABB, matching pygame Rect.colliderect (edge touch = no collision).
export function aabb(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
}

// Jump impulse / gravity, ported from the original update().
export function computeVerticalVelocity(vv, jumping) {
  if (jumping) {
    vv -= PHYS.JUMP_ACCEL;
    jumping -= 1;
  } else {
    vv += PHYS.GRAVITY;
    if (vv > PHYS.MAX_FALL) vv = PHYS.MAX_FALL;
  }
  return { vv, jumping };
}

// Resolve a desired (dx, dy) against blocks. Mirrors the original X-then-Y test.
// `floating` is passed through and only set false on landing (original behaviour).
// blocks: [{ x, y, w, h, kind }]. Returns new position + flags.
export function resolveCollisions(x, y, w, h, dx, dy, vv, floating, blocks) {
  let hitFood = false;
  let hitHazard = false;

  for (const b of blocks) {
    if (b.kind === "food" && aabb(x + dx, y + dy, w, h, b.x, b.y, b.w, b.h)) {
      hitFood = true;
      continue;
    }
    if (aabb(x + dx, y, w, h, b.x, b.y, b.w, b.h)) {
      dx = 0;
      if (b.kind === "hazard") hitHazard = true;
    }
    if (aabb(x, y + dy, w, h, b.x, b.y, b.w, b.h)) {
      if (b.kind === "hazard") hitHazard = true;
      if (vv < 0) {
        dy = b.y + b.h - y; // hit head on block bottom
        vv = 0;
      } else {
        dy = b.y - (y + h); // land on block top
        vv = 0;
        floating = false;
      }
    }
  }

  return { x: x + dx, y: y + dy, vv, floating, hitFood, hitHazard };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/physics.test.js`
Expected: PASS (all cases).

- [ ] **Step 5: Commit**

```bash
git add js/physics.js tests/physics.test.js
git commit -m "feat: add ported physics and collision resolution"
```

---

## Task 5: Level data

**Files:**
- Create: `js/levels.js`

Each level is a 2D array of tokens (top row first), translated 1:1 from the
pygame grids. Food token sits in the top row; clouds use `ch`/`cv` strings.

- [ ] **Step 1: Write `js/levels.js`**

```js
// Levels translated from pygame_corn_chase.py (top row first).
// Tokens map via TILES in config.js. 0 = empty. Clouds: "ch:dist:speed" (horizontal)
// or "cv:dist:speed" (vertical).
export const LEVELS = [
  {
    id: 0,
    name: "Corn",
    food: "corn",
    background: "bluebg",
    grid: [
      ["corn", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ["gl", "gr", 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, "ch:3:-1", 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, "ch:3:1", 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, "gt", 0],
      [0, 0, 0, "gt", 0, 0, 0, 0, "gtl", "sr", 0],
      [0, 0, "gtl", "so", "gtr", 0, 0, "gtl", "so", "sr", 0],
      ["gl", "gc", "sbdl", "sbdc", "sbdr", "gc", "gc", "sbdl", "sbdc", "sbdr", "gr"],
    ],
  },
  {
    id: 1,
    name: "Egg",
    food: "egg",
    background: "bluebg",
    grid: [
      ["egg", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, "gl", "gr", 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, "gl", "gc", "gr", 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, "cv:2:-1", "cv:2:1", 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, "gt", 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "gtl", "sr", 0, 0],
      [0, 0, 0, 0, 0, 0, "gtl", "so", "sr", 0, 0],
      ["gl", "gc", "gc", "gc", "gc", "gc", "sbdl", "sbdc", "sbdr", "gc", "gr"],
    ],
  },
  {
    id: 2,
    name: "Taco",
    food: "taco",
    background: "bluebg",
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, "ch:3:-1", 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "cactus", 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "gs", 0, 0, 0],
      [0, 0, 0, "gt", "cv:3:-1", 0, 0, 0, "gs", "cactus", 0],
      [0, 0, "gtl", "sr", 0, 0, 0, 0, 0, "gt", 0],
      [0, "gtl", "so", "sr", "cactus", 0, 0, 0, 0, "sc", "taco"],
      ["gl", "sbdl", "sbdc", "sbdr", "gc", "gc", "gc", "gc", "gc", "sbs", "gr"],
    ],
  },
];
```

- [ ] **Step 2: Commit**

```bash
git add js/levels.js
git commit -m "feat: add level data ported from pygame grids"
```

---

## Task 6: World parser (TDD)

**Files:**
- Create: `js/world.js`
- Create: `js/cloud.js`
- Test: `tests/world.test.js`

The parser converts a grid into positioned blocks and clouds, reproducing the
original's pixel arithmetic. `cloud.js` holds the moving-platform behaviour.

Original arithmetic recap (per `World.__init__`):
- `col` is 1-based (incremented before use); `rowFromBottom` starts at `len(grid)-1` for the top row and decreases by 1 per row.
- Solid/food/hazard block: `x = col*BS - 25`, `y = LOGICAL_H - 75 - rowFromBottom*BS`, size 40×40.
- Cloud "ch": `x = col*BS - 30`, `y = LOGICAL_H - 100 - rowFromBottom*BS`, `dist = distUnits*45`, size 40×20, horizontal.
- Cloud "cv": `x = col*BS - 27`, same `y`, vertical.

- [ ] **Step 1: Write failing tests**

`tests/world.test.js`:
```js
import { describe, it, expect } from "vitest";
import { parseLevel } from "../js/world.js";
import { LOGICAL_H, BS } from "../js/config.js";

describe("parseLevel", () => {
  it("places a single bottom-left solid block with original arithmetic", () => {
    // 1-row grid: rowFromBottom = 0; first cell col=1.
    const level = { grid: [["gl"]] };
    const { blocks, clouds } = parseLevel(level);
    expect(clouds).toHaveLength(0);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({
      kind: "solid", asset: "groundl",
      x: 1 * BS - 25, y: LOGICAL_H - 75 - 0 * BS, w: 40, h: 40,
    });
  });

  it("classifies food and hazard kinds", () => {
    const level = { grid: [["corn", "cactus"]] };
    const { blocks } = parseLevel(level);
    expect(blocks.map((b) => b.kind)).toEqual(["food", "hazard"]);
  });

  it("computes y from the bottom up across rows", () => {
    // 2 rows: top row rowFromBottom=1, bottom row rowFromBottom=0.
    const level = { grid: [["gl"], ["gr"]] };
    const { blocks } = parseLevel(level);
    const top = blocks.find((b) => b.asset === "groundl");
    const bottom = blocks.find((b) => b.asset === "groundr");
    expect(top.y).toBe(LOGICAL_H - 75 - 1 * BS);
    expect(bottom.y).toBe(LOGICAL_H - 75 - 0 * BS);
  });

  it("creates a horizontal cloud whose block is included for collision", () => {
    const level = { grid: [["ch:3:-1"]] };
    const { blocks, clouds } = parseLevel(level);
    expect(clouds).toHaveLength(1);
    expect(clouds[0].dist).toBe(3 * 45);
    expect(clouds[0].direction).toBe("h");
    expect(clouds[0].speed).toBe(-1);
    expect(clouds[0].block.w).toBe(40);
    expect(clouds[0].block.h).toBe(20);
    // The cloud's block must be one of the collidable blocks (same reference).
    expect(blocks).toContain(clouds[0].block);
  });

  it("moving the cloud updates the shared collision block position", () => {
    const level = { grid: [["ch:1:2"]] };
    const { clouds } = parseLevel(level);
    const c = clouds[0];
    const startX = c.block.x;
    c.update();
    expect(c.block.x).toBe(startX + 2);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/world.test.js`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `js/cloud.js`**

```js
import { LOGICAL_H } from "./config.js";

// A moving platform. `block` is the shared collision rect (kind "solid").
export class Cloud {
  constructor(asset, x, y, dist, speed = 1, direction = "h") {
    this.asset = asset;
    this.initialX = x;
    this.initialY = y;
    this.dist = dist;
    this.speed = speed;
    this.speedSign = speed; // original tracks the initial sign
    this.direction = direction;
    this.block = { x, y, w: 40, h: 20, kind: "solid", asset };
  }

  update() {
    const b = this.block;
    if (this.direction === "h") {
      b.x += this.speed;
      if (this.speedSign > 0) {
        if (b.x < this.initialX || b.x + b.w > this.initialX + this.dist) this.speed = -this.speed;
      } else {
        if (b.x < this.initialX - this.dist || b.x > this.initialX) this.speed = -this.speed;
      }
    } else {
      b.y += this.speed;
      if (this.speedSign > 0) {
        if (b.y < this.initialY || b.y > this.initialY + this.dist) this.speed = -this.speed;
      } else {
        if (b.y < this.initialY - this.dist || b.y > this.initialY) this.speed = -this.speed;
      }
    }
  }
}

export { LOGICAL_H }; // (re-export kept intentionally minimal; not required by consumers)
```

(Remove the trailing re-export line if your linter flags it; it is not used.)

- [ ] **Step 4: Implement `js/world.js`**

```js
import { LOGICAL_H, BS, TILES } from "./config.js";
import { Cloud } from "./cloud.js";

function parseCloudToken(token, col, rowFromBottom) {
  // token like "ch:3:-1" or "cv:2:1"
  const [type, distUnits, speed] = token.split(":");
  const dist = parseInt(distUnits, 10) * 45;
  const spd = parseInt(speed, 10);
  if (type === "ch") {
    return new Cloud("cloud1", col * BS - 30, LOGICAL_H - 100 - rowFromBottom * BS, dist, spd, "h");
  }
  return new Cloud("cloud2", col * BS - 27, LOGICAL_H - 100 - rowFromBottom * BS, dist, spd, "v");
}

// Parse a level into { blocks, clouds }. Cloud collision rects are included in
// `blocks` (by reference) so player collision sees moving platforms.
export function parseLevel(level) {
  const grid = level.grid;
  const blocks = [];
  const clouds = [];
  let rowFromBottom = grid.length - 1;

  for (const row of grid) {
    let col = 0;
    for (const token of row) {
      col += 1;
      if (token === 0) continue;
      if (typeof token === "string" && (token.startsWith("ch:") || token.startsWith("cv:"))) {
        const cloud = parseCloudToken(token, col, rowFromBottom);
        clouds.push(cloud);
        blocks.push(cloud.block);
        continue;
      }
      const tile = TILES[token];
      if (!tile) throw new Error(`Unknown level token: ${JSON.stringify(token)}`);
      blocks.push({
        kind: tile.kind,
        asset: tile.asset,
        x: col * BS - 25,
        y: LOGICAL_H - 75 - rowFromBottom * BS,
        w: 40,
        h: 40,
      });
    }
    rowFromBottom -= 1;
  }

  return { blocks, clouds };
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/world.test.js`
Expected: PASS (all cases).

- [ ] **Step 6: Commit**

```bash
git add js/world.js js/cloud.js tests/world.test.js
git commit -m "feat: add level parser and moving-platform clouds"
```

---

## Task 7: Player

**Files:**
- Create: `js/player.js`

The Player ties input → movement intent → physics, tracks walk animation and
facing, and reports level-complete / death. Rendering is a separate `draw`
method that takes a drawing context object (so the class stays mostly logic).

- [ ] **Step 1: Write `js/player.js`**

```js
import { PHYS, WALK_LEFT, WALK_RIGHT } from "./config.js";
import { computeVerticalVelocity, resolveCollisions } from "./physics.js";

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = PHYS.START_X;
    this.y = PHYS.START_Y;
    this.w = PHYS.PLAYER_W;
    this.h = PHYS.PLAYER_H;
    this.vv = 0;
    this.jumping = 0;
    this.floating = true;
    this.direction = "r";
    this.counter = 0;
    this.index = 0;
  }

  // One fixed-timestep update. input = { left, right, jump }. blocks from world.
  // Returns { reachedFood, died }.
  update(input, blocks) {
    let dx = 0;
    let dy = 0;

    // Jump (only when grounded), matching the original.
    if (input.jump && !this.floating) {
      this.vv = 0;
      this.jumping = PHYS.JUMP_FRAMES;
      this.floating = true;
    }

    // Horizontal intent + bounds clamp (left wins if both held, as original).
    if (input.right) {
      dx = PHYS.MOVE_SPEED;
      this.direction = "r";
      this.counter += 1;
      if (this.x + dx > PHYS.RIGHT_BOUND) dx = PHYS.RIGHT_BOUND - this.x;
    }
    if (input.left) {
      dx = -PHYS.MOVE_SPEED;
      this.direction = "l";
      this.counter += 1;
      if (this.x + dx < PHYS.LEFT_BOUND) dx = PHYS.LEFT_BOUND - this.x;
    }
    if (!input.right && !input.left) {
      this.index = 0; // idle frame
    }

    // Vertical velocity + bounds clamp.
    const vstep = computeVerticalVelocity(this.vv, this.jumping);
    this.vv = vstep.vv;
    this.jumping = vstep.jumping;
    dy = this.vv;
    if (this.y + dy > PHYS.FLOOR) dy = PHYS.FLOOR - this.y;
    if (this.y + dy < PHYS.CEIL) dy = PHYS.CEIL - this.y;

    // Walk animation.
    if (this.counter > PHYS.ANIM_COOLDOWN) {
      this.counter = 0;
      this.index = (this.index + 1) % WALK_RIGHT.length;
    }

    // Collision resolution.
    const r = resolveCollisions(this.x, this.y, this.w, this.h, dx, dy, this.vv, this.floating, blocks);
    this.x = r.x;
    this.y = r.y;
    this.vv = r.vv;
    this.floating = r.floating;

    if (r.hitHazard) {
      this.reset();
      return { reachedFood: false, died: true };
    }
    return { reachedFood: r.hitFood, died: false };
  }

  // Current sprite asset key for rendering.
  spriteKey() {
    const frames = this.direction === "r" ? WALK_RIGHT : WALK_LEFT;
    return frames[this.index];
  }
}
```

- [ ] **Step 2: Sanity-check it imports cleanly**

Run: `node --input-type=module -e "import('./js/player.js').then(m=>console.log(typeof m.Player))"`
Expected: prints `function`.

- [ ] **Step 3: Commit**

```bash
git add js/player.js
git commit -m "feat: add player with ported movement, animation, and collision"
```

---

## Task 8: Input module

**Files:**
- Create: `js/input.js`

Produces a unified, polled input state `{ left, right, jump }` from keyboard and
touch buttons, plus discrete UI events (confirm/tap) the game loop can consume.

- [ ] **Step 1: Write `js/input.js`**

```js
// Unified input. Movement is polled (held), UI actions are one-shot flags
// cleared by the loop each frame via consume*().
export class Input {
  constructor() {
    this.left = false;
    this.right = false;
    this.jump = false;
    this._confirm = false; // Enter / start (one-shot)
    this._tapPos = null;   // {x,y} in CSS pixels relative to canvas (one-shot)
    this._toCanvas = (clientX, clientY) => ({ x: clientX, y: clientY });
  }

  // canvas: the <canvas>; mapToLogical: fn(cssX,cssY)->{x,y} in 0..600 space.
  attach(canvas, mapToLogical) {
    this._toCanvas = mapToLogical;

    window.addEventListener("keydown", (e) => this._key(e, true));
    window.addEventListener("keyup", (e) => this._key(e, false));

    // Pointer taps on canvas (menus / pause toggling).
    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      this._tapPos = this._toCanvas(e.clientX - rect.left, e.clientY - rect.top);
    });

    this._bindTouchButtons();
  }

  _key(e, down) {
    switch (e.code) {
      case "ArrowLeft": case "KeyA": this.left = down; break;
      case "ArrowRight": case "KeyD": this.right = down; break;
      case "Space": case "ArrowUp": case "KeyW": this.jump = down; break;
      case "Enter": if (down) this._confirm = true; break;
      default: return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) e.preventDefault();
  }

  _bindTouchButtons() {
    const bind = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      const set = (v) => (e) => { e.preventDefault(); this[prop] = v; };
      el.addEventListener("pointerdown", set(true));
      el.addEventListener("pointerup", set(false));
      el.addEventListener("pointercancel", set(false));
      el.addEventListener("pointerleave", set(false));
    };
    bind("btn-left", "left");
    bind("btn-right", "right");
    bind("btn-jump", "jump");
  }

  // One-shot consumers (return value then clear).
  consumeConfirm() { const v = this._confirm; this._confirm = false; return v; }
  consumeTap() { const v = this._tapPos; this._tapPos = null; return v; }
}
```

- [ ] **Step 2: Commit**

```bash
git add js/input.js
git commit -m "feat: add unified keyboard + touch input"
```

---

## Task 9: Audio module

**Files:**
- Create: `js/audio.js`

Synthesized SFX + a simple looping melody via Web Audio. Lazy-initialised on the
first user gesture (mobile autoplay policy). Never throws into gameplay.

- [ ] **Step 1: Write `js/audio.js`**

```js
// Web Audio synthesized sound. No asset files. Safe no-ops if audio unavailable.
export class AudioEngine {
  constructor(storage) {
    this.storage = storage;
    this.ctx = null;
    this.muted = storage.isMuted();
    this._musicTimer = null;
  }

  // Call from a user gesture (click/tap/keydown) to satisfy autoplay policies.
  resume() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch { /* ignore */ }
  }

  setMuted(m) {
    this.muted = m;
    this.storage.setMuted(m);
    if (m) this.stopMusic();
  }
  toggleMuted() { this.setMuted(!this.muted); return this.muted; }

  _tone(freq, durationMs, type = "square", gain = 0.15) {
    if (this.muted || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(gain, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationMs / 1000);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + durationMs / 1000);
    } catch { /* ignore */ }
  }

  jump() { this._tone(660, 120, "square", 0.12); }
  collect() { this._tone(880, 90); setTimeout(() => this._tone(1175, 140), 90); }
  die() { this._tone(220, 250, "sawtooth", 0.18); }

  // Simple looping melody using setInterval-driven tones.
  startMusic() {
    if (this.muted || !this.ctx || this._musicTimer) return;
    const notes = [523, 587, 659, 587, 523, 659, 784, 659];
    let i = 0;
    this._musicTimer = setInterval(() => {
      if (this.muted) return;
      this._tone(notes[i % notes.length], 180, "triangle", 0.05);
      i += 1;
    }, 320);
  }
  stopMusic() {
    if (this._musicTimer) { clearInterval(this._musicTimer); this._musicTimer = null; }
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add js/audio.js
git commit -m "feat: add Web Audio synthesized sfx and music"
```

---

## Task 10: Asset loader

**Files:**
- Create: `js/assets.js`

Preloads all images and the font, reporting progress and surfacing the first
failed asset clearly.

- [ ] **Step 1: Write `js/assets.js`**

```js
import { ASSETS, FONT } from "./config.js";

function loadImage(key, path) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve([key, img]);
    img.onerror = () => reject(new Error(`Failed to load asset "${key}" (${path})`));
    img.src = path;
  });
}

async function loadFont() {
  if (!("FontFace" in window)) return;
  const face = new FontFace(FONT.family, `url(${FONT.url})`);
  await face.load();
  document.fonts.add(face);
}

// onProgress(loaded, total). Resolves with { images: Map<key, HTMLImageElement> }.
export async function loadAssets(onProgress = () => {}) {
  const entries = Object.entries(ASSETS);
  const total = entries.length + 1; // +1 for font
  let done = 0;
  const images = new Map();

  await loadFont().catch(() => {}); // font failure is non-fatal
  done += 1;
  onProgress(done, total);

  for (const [key, path] of entries) {
    const [k, img] = await loadImage(key, path);
    images.set(k, img);
    done += 1;
    onProgress(done, total);
  }

  return { images };
}
```

- [ ] **Step 2: Commit**

```bash
git add js/assets.js
git commit -m "feat: add image + font preloader with progress"
```

---

## Task 11: Canvas UI helpers

**Files:**
- Create: `js/ui.js`

Sets up high-DPI logical scaling and provides drawing helpers used by every
screen (image blit, centered text, fade overlay, point-in-rect for buttons).

- [ ] **Step 1: Write `js/ui.js`**

```js
import { LOGICAL_W, LOGICAL_H, COLORS, FONT } from "./config.js";

// Configure the canvas so drawing happens in 600x600 logical units, crisp on
// high-DPI screens. Returns a function mapping CSS coords -> logical coords.
export function setupCanvas(canvas) {
  const ctx = canvas.getContext("2d");

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const scale = Math.min(canvas.width / LOGICAL_W, canvas.height / LOGICAL_H);
    // Center the logical area (letterbox).
    const offsetX = (canvas.width - LOGICAL_W * scale) / 2;
    const offsetY = (canvas.height - LOGICAL_H * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    canvas._view = { scale, offsetX, offsetY, dpr };
  }

  resize();
  window.addEventListener("resize", resize);

  // CSS pixels (relative to canvas top-left) -> logical 600x600 coords.
  const mapToLogical = (cssX, cssY) => {
    const { scale, offsetX, offsetY, dpr } = canvas._view;
    return { x: (cssX * dpr - offsetX) / scale, y: (cssY * dpr - offsetY) / scale };
  };

  return { ctx, mapToLogical };
}

export function clear(ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 100000, 100000);
  ctx.restore();
}

export function drawImage(ctx, img, x, y, w, h) {
  if (!img) return;
  if (w == null) ctx.drawImage(img, x, y);
  else ctx.drawImage(img, x, y, w, h);
}

export function drawBackground(ctx, img) {
  drawImage(ctx, img, 0, 0, LOGICAL_W, LOGICAL_H);
}

// Draw text centered horizontally at logical y. Returns measured width.
export function centerText(ctx, text, y, size, color = COLORS.black) {
  ctx.font = `${size}px "${FONT.family}", sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  const w = ctx.measureText(text).width;
  ctx.fillText(text, (LOGICAL_W - w) / 2, y);
  return w;
}

export function text(ctx, str, x, y, size, color = COLORS.black) {
  ctx.font = `${size}px "${FONT.family}", sans-serif`;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  ctx.fillText(str, x, y);
}

// Semi-transparent overlay (alpha 0..1) for fades / pause dim.
export function overlay(ctx, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.restore();
}

export function pointInRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
```

- [ ] **Step 2: Commit**

```bash
git add js/ui.js
git commit -m "feat: add canvas scaling and drawing helpers"
```

---

## Task 12: Game state machine, loop, and screens

**Files:**
- Create: `js/game.js`

Owns state, the fixed-timestep loop, screen rendering, timer/best-time, level
unlocking, fades, and button hit-testing. Button rects mirror the original
layout. Buttons are 50×50 logical (matching `bs`).

- [ ] **Step 1: Write `js/game.js`**

```js
import { LOGICAL_W, LOGICAL_H, STEP, BS, COLORS } from "./config.js";
import { LEVELS } from "./levels.js";
import { parseLevel } from "./world.js";
import { Player } from "./player.js";
import * as UI from "./ui.js";

const STATE = {
  LOADING: "LOADING",
  TITLE: "TITLE",
  LEVEL_SELECT: "LEVEL_SELECT",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  GAME_COMPLETE: "GAME_COMPLETE",
};

const PUNS = ["a-maize-ing!", "egg-cellent!", "spec-taco-lar!"];

// Button rects in logical coords (mirroring the original placement).
const BTN = {
  pause: { x: LOGICAL_W - 75, y: 25, w: 50, h: 50 },
  play: { x: (LOGICAL_W - BS) / 2, y: 300, w: 50, h: 50 },
  restart: { x: ((LOGICAL_W - BS) / 4) * 3, y: 300, w: 50, h: 50 },
  home: { x: (LOGICAL_W - BS) / 4, y: 300, w: 50, h: 50 },
  mute: { x: 25, y: 25, w: 50, h: 50 },
};

export class Game {
  constructor({ ctx, images, input, audio, storage }) {
    this.ctx = ctx;
    this.images = images;
    this.input = input;
    this.audio = audio;
    this.storage = storage;
    this.state = STATE.TITLE;
    this.levelIndex = 0;
    this.player = new Player();
    this.world = null;
    this.elapsed = 0;
    this.lastBeat = false;
    this.fade = 0; // 0..1 overlay alpha for transitions
    this.acc = 0;
    this.lastTs = null;
    this.parallax = 0;
  }

  img(key) { return this.images.get(key); }

  start() {
    this.lastTs = null;
    requestAnimationFrame((t) => this._frame(t));
  }

  loadLevel(index) {
    this.levelIndex = index;
    const parsed = parseLevel(LEVELS[index]);
    this.world = { ...parsed, level: LEVELS[index] };
    this.player.reset();
    this.elapsed = 0;
    this.lastBeat = false;
  }

  _frame(ts) {
    if (this.lastTs == null) this.lastTs = ts;
    let dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (dt > 0.25) dt = 0.25; // avoid spiral after tab switch

    this.acc += dt;
    while (this.acc >= STEP) {
      this._fixedUpdate();
      this.acc -= STEP;
    }
    this._render();
    requestAnimationFrame((t) => this._frame(t));
  }

  _fixedUpdate() {
    this.parallax += 0.2;
    if (this.fade > 0) this.fade = Math.max(0, this.fade - 0.05);

    const tap = this.input.consumeTap();
    const confirm = this.input.consumeConfirm();

    switch (this.state) {
      case STATE.TITLE:
        if (confirm || tap) { this.audio.resume(); this._go(STATE.LEVEL_SELECT); }
        break;

      case STATE.LEVEL_SELECT:
        if (tap) this._handleLevelSelectTap(tap);
        break;

      case STATE.PLAYING:
        this._updatePlaying(tap, confirm);
        break;

      case STATE.PAUSED:
        this._updatePaused(tap);
        break;

      case STATE.LEVEL_COMPLETE:
        if (confirm || tap) {
          if (this.levelIndex + 1 >= LEVELS.length) this._go(STATE.GAME_COMPLETE);
          else this._go(STATE.LEVEL_SELECT);
        }
        break;

      case STATE.GAME_COMPLETE:
        if (confirm || tap) this._go(STATE.TITLE);
        break;
      default: break;
    }
  }

  _go(state) {
    this.state = state;
    this.fade = 1; // fade-in overlay that decays in _fixedUpdate
    if (state === STATE.PLAYING) this.audio.startMusic();
    else this.audio.stopMusic();
  }

  _handleLevelSelectTap(tap) {
    if (UI.pointInRect(tap, BTN.mute)) { this.audio.toggleMuted(); return; }
    // Three level tiles laid out horizontally.
    for (let i = 0; i < LEVELS.length; i++) {
      const tile = { x: 80 + i * 160, y: 250, w: 120, h: 120 };
      if (UI.pointInRect(tap, tile) && this.storage.isUnlocked(i)) {
        this.loadLevel(i);
        this._go(STATE.PLAYING);
        return;
      }
    }
  }

  _updatePlaying(tap, confirm) {
    if (confirm || (tap && UI.pointInRect(tap, BTN.pause))) {
      this._go(STATE.PAUSED);
      return;
    }
    if (tap && UI.pointInRect(tap, BTN.mute)) { this.audio.toggleMuted(); return; }

    for (const c of this.world.clouds) c.update();
    this.elapsed += STEP;

    const res = this.player.update(
      { left: this.input.left, right: this.input.right, jump: this.input.jump },
      this.world.blocks
    );
    if (res.died) this.audio.die();
    if (res.reachedFood) {
      this.audio.collect();
      this.storage.unlock(this.levelIndex + 1);
      this.lastBeat = this.storage.recordTime(this.levelIndex, this.elapsed);
      this._go(STATE.LEVEL_COMPLETE);
    }
  }

  _updatePaused(tap) {
    if (!tap) return;
    if (UI.pointInRect(tap, BTN.play)) { this._go(STATE.PLAYING); return; }
    if (UI.pointInRect(tap, BTN.restart)) { this.loadLevel(this.levelIndex); this._go(STATE.PLAYING); return; }
    if (UI.pointInRect(tap, BTN.home)) { this._go(STATE.LEVEL_SELECT); return; }
  }

  // ---------- rendering ----------

  _render() {
    const ctx = this.ctx;
    UI.clear(ctx);
    switch (this.state) {
      case STATE.TITLE: this._renderTitle(); break;
      case STATE.LEVEL_SELECT: this._renderLevelSelect(); break;
      case STATE.PLAYING: this._renderWorld(); this._renderHUD(); break;
      case STATE.PAUSED: this._renderWorld(); this._renderPaused(); break;
      case STATE.LEVEL_COMPLETE: this._renderLevelComplete(); break;
      case STATE.GAME_COMPLETE: this._renderGameComplete(); break;
      default: break;
    }
    if (this.fade > 0) UI.overlay(ctx, COLORS.white, this.fade);
  }

  _renderTitle() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("yellowbg"));
    UI.text(ctx, "corny", 110, 180, 100, COLORS.grey);
    UI.text(ctx, "chicken", 75, 270, 100, COLORS.grey);
    UI.drawImage(ctx, this.img("bigchicken"), 300, 100);
    const label = "press 'enter' or tap";
    ctx.font = `50px "Winkle", sans-serif`;
    const w = ctx.measureText(label).width;
    ctx.fillStyle = COLORS.white; // readable strip behind the prompt
    ctx.fillRect((LOGICAL_W - w) / 2 - 15, 435, w + 30, 80);
    UI.centerText(ctx, label, 450, 50, COLORS.grey);
  }
```
(Continued in Step 2 — the file is written in one piece; this split is only for readability.)

- [ ] **Step 2: Append the remaining `js/game.js` methods and export**

Append inside the `Game` class (before the closing brace), then close the class:

```js
  _renderLevelSelect() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("orangebg"));
    UI.centerText(ctx, "select level", 120, 75, COLORS.grey);
    for (let i = 0; i < LEVELS.length; i++) {
      const tile = { x: 80 + i * 160, y: 250, w: 120, h: 120 };
      const unlocked = this.storage.isUnlocked(i);
      ctx.fillStyle = unlocked ? COLORS.white : "#b0b0b0";
      ctx.fillRect(tile.x, tile.y, tile.w, tile.h);
      const food = LEVELS[i].food;
      UI.drawImage(ctx, this.img(food), tile.x + 35, tile.y + 25, 50, 50);
      const best = this.storage.getBest(i);
      const label = !unlocked ? "locked" : best != null ? `${best.toFixed(1)}s` : LEVELS[i].name;
      UI.text(ctx, label, tile.x + 10, tile.y + 90, 24, COLORS.grey);
    }
    UI.drawImage(ctx, this.img(this.audio.muted ? "play" : "pause"), BTN.mute.x, BTN.mute.y);
  }

  _renderWorld() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img(this.world.level.background));
    for (const b of this.world.blocks) {
      UI.drawImage(ctx, this.img(b.asset), b.x, b.y, b.w, b.h);
    }
    UI.drawImage(ctx, this.img(this.player.spriteKey()), this.player.x, this.player.y, this.player.w, this.player.h);
  }

  _renderHUD() {
    const ctx = this.ctx;
    UI.drawImage(ctx, this.img("pause"), BTN.pause.x, BTN.pause.y);
    UI.text(ctx, `${this.elapsed.toFixed(1)}s`, 25, 25, 30, COLORS.black);
  }

  _renderPaused() {
    const ctx = this.ctx;
    UI.overlay(ctx, COLORS.white, 0.78);
    UI.centerText(ctx, "paused", 200, 100, COLORS.black);
    UI.drawImage(ctx, this.img("play"), BTN.play.x, BTN.play.y);
    UI.drawImage(ctx, this.img("restart"), BTN.restart.x, BTN.restart.y);
    UI.drawImage(ctx, this.img("home"), BTN.home.x, BTN.home.y);
  }

  _renderLevelComplete() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("greenbg"));
    const pun = PUNS[this.levelIndex];
    UI.centerText(ctx, pun, LOGICAL_H / 2 - 30, 75, COLORS.black);
    const t = `time ${this.elapsed.toFixed(1)}s`;
    UI.centerText(ctx, t, LOGICAL_H / 2 + 60, 30, COLORS.grey);
    if (this.lastBeat) UI.centerText(ctx, "new best!", LOGICAL_H / 2 + 100, 30, COLORS.black);
    UI.centerText(ctx, "press 'enter' or tap to continue", 475, 30, COLORS.grey);
    // Decorative food around the pun (mirrors original).
    const food = this.img(LEVELS[this.levelIndex].food);
    const cx = (LOGICAL_W - BS) / 2;
    const top = LOGICAL_H / 2 - 30 - BS - 15;
    for (const dx of [-BS * 2, 0, BS * 2]) UI.drawImage(ctx, food, cx + dx, top, BS, BS);
  }

  _renderGameComplete() {
    const ctx = this.ctx;
    UI.drawBackground(ctx, this.img("redbg"));
    UI.centerText(ctx, "you win!", LOGICAL_H / 2 - 60, 75, COLORS.black);
    UI.centerText(ctx, "all foods collected", LOGICAL_H / 2 + 30, 30, COLORS.grey);
    UI.centerText(ctx, "press 'enter' or tap", LOGICAL_H / 2 + 80, 30, COLORS.grey);
  }
}

export { STATE };
```

- [ ] **Step 3: Sanity-check the module parses**

Run: `node --input-type=module -e "import('./js/game.js').then(m=>console.log(typeof m.Game)).catch(e=>{console.error(e);process.exit(1)})"`
Expected: prints `function` (jsdom not required; no DOM calls at import time).

- [ ] **Step 4: Commit**

```bash
git add js/game.js
git commit -m "feat: add game state machine, fixed-timestep loop, and screens"
```

---

## Task 13: Bootstrap entry, HTML, and CSS

**Files:**
- Create: `js/main.js`
- Create: `index.html`
- Create: `css/style.css`

- [ ] **Step 1: Write `js/main.js`**

```js
import { loadAssets } from "./assets.js";
import { setupCanvas, clear, centerText } from "./ui.js";
import { Input } from "./input.js";
import { AudioEngine } from "./audio.js";
import { defaultStorage } from "./storage.js";
import { Game } from "./game.js";

async function main() {
  const canvas = document.getElementById("game");
  const { ctx, mapToLogical } = setupCanvas(canvas);

  const drawLoading = (loaded, total) => {
    clear(ctx);
    ctx.fillStyle = "#fff5cc";
    ctx.fillRect(0, 0, 600, 600);
    centerText(ctx, "loading...", 270, 50, "#464646");
    centerText(ctx, `${Math.round((loaded / total) * 100)}%`, 330, 30, "#464646");
  };
  drawLoading(0, 1);

  let assets;
  try {
    assets = await loadAssets(drawLoading);
  } catch (err) {
    clear(ctx);
    centerText(ctx, "failed to load", 250, 40, "#a33");
    centerText(ctx, String(err.message || err), 320, 20, "#a33");
    return;
  }

  const storage = defaultStorage();
  const audio = new AudioEngine(storage);
  const input = new Input();
  input.attach(canvas, mapToLogical);

  // Resume audio on first gesture (autoplay policy).
  const resume = () => audio.resume();
  window.addEventListener("pointerdown", resume, { once: true });
  window.addEventListener("keydown", resume, { once: true });

  const game = new Game({ ctx, images: assets.images, input, audio, storage });
  game.start();

  // Register the service worker for offline/PWA (non-fatal if unsupported).
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}

main();
```

- [ ] **Step 2: Write `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#fff5cc" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <title>Corny Chicken</title>
  <link rel="manifest" href="manifest.webmanifest" />
  <link rel="apple-touch-icon" href="icons/icon-192.png" />
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <div id="app">
    <canvas id="game" width="600" height="600" aria-label="Corny Chicken game"></canvas>
    <div id="touch-controls" aria-hidden="true">
      <div class="pad">
        <button id="btn-left" class="ctrl" type="button">◀</button>
        <button id="btn-right" class="ctrl" type="button">▶</button>
      </div>
      <button id="btn-jump" class="ctrl jump" type="button">JUMP</button>
    </div>
  </div>
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 3: Write `css/style.css`**

```css
* { margin: 0; padding: 0; box-sizing: border-box; }

html, body {
  height: 100%;
  background: #2b2b2b;
  overflow: hidden;
  font-family: sans-serif;
  -webkit-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  touch-action: none;
}

#app {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

#game {
  background: #000;
  width: min(100vw, 100vh, 600px);
  height: min(100vw, 100vh, 600px);
  max-width: 100vw;
  image-rendering: pixelated;
}

/* Touch controls: hidden by default, shown on coarse (touch) pointers. */
#touch-controls { display: none; }

@media (pointer: coarse) {
  #app { justify-content: space-between; padding: 8px 0 16px; }
  #game { width: 100vw; height: 100vw; max-height: 70vh; }
  #touch-controls {
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: flex-end;
    padding: 0 24px;
  }
  .pad { display: flex; gap: 16px; }
}

.ctrl {
  width: 72px;
  height: 72px;
  border-radius: 16px;
  border: none;
  background: rgba(255, 255, 255, 0.85);
  color: #333;
  font-size: 28px;
  font-weight: bold;
  touch-action: none;
}
.ctrl:active { background: rgba(255, 200, 120, 0.95); }
.ctrl.jump { width: 110px; }
```

- [ ] **Step 4: Manually verify the game runs**

Run: `npm run serve` then open `http://localhost:8080` in a browser.
Expected: loading screen → title → tap/enter → level-select → play level 1.
Use arrow keys/WASD + space to move and jump; reach the corn to complete.

- [ ] **Step 5: Commit**

```bash
git add js/main.js index.html css/style.css
git commit -m "feat: add bootstrap, HTML shell, and responsive layout with touch controls"
```

---

## Task 14: PWA manifest, icons, and service worker

**Files:**
- Create: `manifest.webmanifest`
- Create: `sw.js`
- Create: `icons/icon-192.png`, `icons/icon-512.png`

- [ ] **Step 1: Generate icons from the chicken art**

Run (uses ImageMagick; install if missing via `sudo apt-get install -y imagemagick`):
```bash
mkdir -p icons
convert assets/characters/chickenr1.png -resize 192x192 -background "#fff5cc" -gravity center -extent 192x192 icons/icon-192.png
convert assets/characters/chickenr1.png -resize 512x512 -background "#fff5cc" -gravity center -extent 512x512 icons/icon-512.png
```
Expected: two PNG files created. (If ImageMagick is unavailable, copy `assets/characters/chickenl300.png` to both filenames as a fallback.)

- [ ] **Step 2: Write `manifest.webmanifest`**

```json
{
  "name": "Corny Chicken",
  "short_name": "Corny Chicken",
  "description": "A corny chicken platformer.",
  "start_url": ".",
  "scope": ".",
  "display": "standalone",
  "orientation": "any",
  "background_color": "#fff5cc",
  "theme_color": "#fff5cc",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

- [ ] **Step 3: Write `sw.js`**

```js
// Bump CACHE when shipping changes to force clients to refresh cached assets.
const CACHE = "corny-chicken-v1";

const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/style.css",
  "js/main.js", "js/game.js", "js/config.js", "js/levels.js", "js/world.js",
  "js/cloud.js", "js/player.js", "js/physics.js", "js/input.js", "js/audio.js",
  "js/assets.js", "js/ui.js", "js/storage.js",
  "assets/fonts/Winkle-Regular.ttf",
  "assets/backgrounds/bluebg.PNG", "assets/backgrounds/greenbg.PNG",
  "assets/backgrounds/orangebg.PNG", "assets/backgrounds/redbg.PNG",
  "assets/backgrounds/yellowbg.PNG",
  "assets/buttons/home.png", "assets/buttons/pause.png",
  "assets/buttons/play.png", "assets/buttons/restart.png",
  "assets/characters/chickenl1.png", "assets/characters/chickenl2.png",
  "assets/characters/chickenl3.png", "assets/characters/chickenl300.png",
  "assets/characters/chickenr1.png", "assets/characters/chickenr2.png",
  "assets/characters/chickenr3.png",
  "assets/food/corn.png", "assets/food/egg.png", "assets/food/taco.png",
  "assets/obstacles/cactus.png",
  "assets/platforms/cloud1.png", "assets/platforms/cloud2.png",
  "assets/platforms/groundc50.png", "assets/platforms/groundl50.png",
  "assets/platforms/groundr50.png", "assets/platforms/grounds.png",
  "assets/platforms/groundt50.png", "assets/platforms/groundtc.png",
  "assets/platforms/groundtl50.png", "assets/platforms/groundtr50.png",
  "assets/platforms/soil50.png", "assets/platforms/soilbdc50.png",
  "assets/platforms/soilbdl50.png", "assets/platforms/soilbdr50.png",
  "assets/platforms/soilbs50.png", "assets/platforms/soilc50.png",
  "assets/platforms/soill50.png", "assets/platforms/soilr50.png",
  "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Cache-first for app shell + assets; fall back to network.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
```

- [ ] **Step 4: Verify offline/installability**

Run: `npm run serve`, open the site, then in DevTools → Application:
- Manifest shows "Corny Chicken" with icons.
- Service worker is activated.
- Toggle "Offline" and reload — the game still loads.
Expected: all three hold. On a phone, "Add to Home Screen" installs it.

- [ ] **Step 5: Commit**

```bash
git add manifest.webmanifest sw.js icons
git commit -m "feat: add PWA manifest, icons, and offline service worker"
```

---

## Task 15: README and full test run

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**

```markdown
# Corny Chicken 🌽🐔

A browser platformer remake of the pygame game `pygame_corn_chase.py`. Guide the
chicken across moving clouds, dodge cacti, and grab the food at the top of each
level. Plays on desktop (keyboard) and phone (touch), works offline, and installs
as an app.

## Play locally

Any static file server works. With Python:

```bash
npm run serve      # serves on http://localhost:8080
```

Open http://localhost:8080.

## Controls

- **Move:** Arrow keys or A/D
- **Jump:** Space, W, or Up
- **Start / continue:** Enter or tap
- **Mobile:** on-screen ◀ ▶ and JUMP buttons

## Install on a phone

Open the hosted URL in the phone browser, then "Add to Home Screen". It launches
full-screen like a native app and works offline.

## Develop

```bash
npm install
npm test           # run unit tests (vitest)
npm run test:watch # watch mode
```

Pure logic (physics, collision, level parsing, storage) is unit-tested; rendering,
input, and audio are thin wrappers around it.

## Hosting

Deploy the whole folder as static files (GitHub Pages, Netlify, etc.). Asset paths
are case-sensitive — backgrounds use uppercase `.PNG`. After changing cached files,
bump `CACHE` in `sw.js` so clients pick up the new version.
```

- [ ] **Step 2: Run the full test suite**

Run: `npm test`
Expected: all test files pass (smoke, storage, physics, world).

- [ ] **Step 3: Final manual playthrough**

Run: `npm run serve` and play all three levels start to finish: title → level
select → complete each level → game-complete → back to title. Confirm timer,
"new best!", level unlocking, pause/restart/home, and mute all work.

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: add README with play, install, and dev instructions"
```

---

## Self-Review Notes (verification against the spec)

- **Faithful remake:** physics/collision (Task 4, 7), level grids (Task 5), world
  arithmetic (Task 6), screens/puns/buttons (Task 12) all ported from the source.
- **Web + mobile:** responsive canvas + touch controls (Task 11, 13).
- **PWA / offline:** manifest + service worker + icons (Task 14).
- **Extras:** timer + best-time (Task 3, 12), level-select (Task 12), transitions/
  parallax (Task 12 `fade`/`parallax`), synthesized audio (Task 9).
- **Best practices:** small single-purpose modules; DOM-free logic unit-tested
  with Vitest (Tasks 3, 4, 6); README (Task 15); zero runtime dependencies.
- **Error handling:** asset-load failure surfaced (Task 10, 13), storage + audio
  degrade gracefully (Task 3, 9).
```
