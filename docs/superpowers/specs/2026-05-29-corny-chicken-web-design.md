# Corny Chicken — Web Platformer Design

**Date:** 2026-05-29
**Status:** Approved

## Summary

Port the existing pygame game `pygame_corn_chase.py` ("Corny Chicken") to a
browser-based platformer that:

- runs on laptop (keyboard) and phone (touch),
- can be hosted as a static website,
- is installable as an app on a phone ("Add to Home Screen") via PWA support,
- works offline once loaded.

The remake is **faithful** to the original game's mechanics, levels, and art,
plus a small set of agreed extras.

## Goals

- Recreate the original 3-level chicken platformer (corn, egg, taco) with the
  same mechanics, screens, and assets.
- Playable with keyboard on desktop and on-screen touch buttons on mobile.
- Static, build-free runtime; installable PWA; offline-capable.
- Follow coding best practices: small focused modules, unit-tested pure logic,
  documentation.

## Non-Goals

- No backend, accounts, or online leaderboards.
- No level editor.
- No new gameplay mechanics beyond the agreed extras.

## Decisions (from brainstorming)

| Decision | Choice |
|---|---|
| Tech | Vanilla JS + HTML5 Canvas, no runtime framework or bundler |
| Scope | Faithful remake + small extras |
| Touch controls | On-screen buttons (left/right + jump) |
| Extras | Sound effects + music, best-time timer, level-select, smooth transitions |
| Audio | Synthesized via Web Audio API (no audio asset files) |
| Tests | Vitest as a dev-only dependency; runtime ships zero deps |

## Architecture

### Rendering & scaling

- **Logical resolution: 600×600**, matching the original. All game coordinates
  and the ported collision/physics math operate in this logical space.
- The canvas scales responsively to fit the viewport while preserving the
  square aspect ratio (letterboxed). Rendering accounts for `devicePixelRatio`
  for crisp output on high-DPI phones.
- Layout:
  - Landscape / desktop: play area centered.
  - Portrait / phone: play area at top, touch controls below it.

### Game loop

- `requestAnimationFrame` driving a **fixed-timestep accumulator** (logical step
  = 1/60 s). Physics advances in fixed steps so behavior is identical across
  60 Hz / 120 Hz displays and matches the original 60 fps feel. Rendering happens
  once per animation frame.

### State machine

States: `LOADING`, `TITLE`, `LEVEL_SELECT`, `PLAYING`, `PAUSED`,
`LEVEL_COMPLETE`, `GAME_COMPLETE`. Transitions use short fades.

### Module layout

```
index.html              canvas, touch-control overlay, PWA <link>s
manifest.webmanifest     PWA manifest (name, icons, display: standalone)
sw.js                    service worker: cache app shell + assets for offline
css/style.css            responsive layout, letterboxing, touch controls
js/
  config.js              constants: dimensions, physics, tile legend, asset paths, colors
  assets.js              preload images + font; report load progress
  input.js               keyboard + touch -> unified input state {left,right,jump}
  audio.js               Web Audio synthesized SFX + music loop, mute toggle
  storage.js             localStorage: best times per level, unlocked levels
  levels.js              the 3 level grids + tile-key -> asset mapping
  world.js               build blocks/clouds from a level grid; draw; expose collision data
  player.js              chicken: movement, gravity, animation, collision resolution
  cloud.js               moving platform (horizontal/vertical bounce)
  game.js                state machine + main loop
  main.js                bootstrap/entry
tests/                   Vitest unit tests for pure logic
```

Each module has a single clear purpose and a small interface. Rendering/DOM are
kept out of the unit-tested logic (physics, collision, level parsing, storage).

## Gameplay (ported faithfully)

- **Player (chicken):**
  - Horizontal speed 3 logical px/step; clamped to screen bounds (matching the
    original's 25 / screen_width-65 margins).
  - Jump: held-impulse model from the original (`jumping` countdown applying
    upward velocity for a few steps), gravity adds +3/step capped at +10.
  - 4-frame walk animation per direction; idle frame when not moving.
  - Collision resolved X-then-Y against world blocks (AABB).
  - Touching a **cactus** respawns the player at the level start.
  - Touching the level's **food** completes the level and unlocks the next.
- **Clouds:** moving platforms that bounce within a configured distance,
  horizontally or vertically, per the level grid's `("ch"/"cv", dist, speed)`
  encoding.
- **Levels:** the three original grids (corn, egg, taco) recreated exactly,
  using the existing platform/soil/ground tiles, cactus, clouds, and food.

## Screens

- **Title:** background, title text, big chicken, "press / tap to start";
  entry to level-select.
- **Level-select:** choose any unlocked level to play.
- **Playing:** world + player + HUD (pause button, running timer). Touch
  controls visible on touch devices.
- **Paused:** dimmed overlay with play / home / restart buttons (as original).
- **Level-complete:** green background, food pun ("a-maize-ing!",
  "egg-cellent!", "spec-taco-lar!"), elapsed time, "New best!" when applicable,
  continue prompt.
- **Game-complete:** end screen after the last level.

## Extras (detail)

- **Timer / best-time:** elapsed time tracked per level during PLAYING; on
  completion compared against stored best in localStorage; "New best!" shown
  when beaten.
- **Level-select:** reachable from title and after completing a level; only
  unlocked levels are playable.
- **Transitions:** cross-fade between screens; subtle parallax drift on
  clouds/background.
- **Audio:** synthesized jump / collect / death SFX and a looping music track
  via Web Audio API; mute toggle persisted in localStorage.

## PWA / hosting

- `manifest.webmanifest` with name, theme/background color, `display:
  standalone`, and app icons (derived from chicken art).
- `sw.js` caches the app shell (HTML/CSS/JS) and all assets on install so the
  game loads offline and launches like an app.
- Deployable as static files; README documents local run + hosting + install.

## Input

`input.js` produces one unified state object consumed by the player:

- Keyboard: Arrow keys / WASD for movement, Space (and ArrowUp/W) for jump.
- Touch: on-screen Left, Right, Jump buttons via Pointer events; multi-touch
  supported (e.g. hold right + jump). Buttons shown on touch-capable devices.
- Menu/pause interactions via click and touch.

## Error handling

- Asset load failures surface a clear message on the loading screen rather than
  failing silently; the loader reports which asset failed.
- `localStorage` access is wrapped so private-mode / disabled storage degrades
  gracefully (best-times simply not persisted).
- Web Audio is initialized lazily on first user gesture (mobile autoplay
  policy); failures disable audio without breaking gameplay.

## Testing & quality

- **Vitest** (dev dependency only) unit tests for pure logic:
  - physics step (gravity cap, jump impulse),
  - AABB collision resolution (X-then-Y, landing, cactus/food detection),
  - level-grid parsing (grid -> blocks/clouds positions),
  - storage (best-time compare/update, unlocked-level tracking) with a mocked
    storage backend.
- Logic modules are written free of DOM/canvas dependencies so they are
  testable in Node.
- `README.md`: how to run locally (static server), run tests, host, and install
  on a phone.

## Risks / open considerations

- Faithfully reproducing the original's pixel offsets so levels look correct —
  port the exact arithmetic from the pygame source.
- Mobile audio autoplay restrictions — handled via lazy init on first gesture.
- Touch control ergonomics — buttons sized for thumbs; refine after a device test.
