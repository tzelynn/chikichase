# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Chiki Chase is a browser platformer (installable PWA) that is a faithful port of the
original pygame game `pygame_chiki_chase.py` (kept in the repo as the reference source).
It is **build-free**: plain ES modules loaded directly by the browser, no bundler or
transpiler. Deploying means serving the folder as static files.

## Commands

```bash
npm install              # install dev dependencies (vitest, jsdom)
npm run serve            # serve at http://localhost:8080 (python3 http.server)
npm test                 # run the full vitest suite once
npm run test:watch       # vitest watch mode
npx vitest run tests/physics.test.js          # run a single test file
npx vitest run -t "name of test"              # run tests matching a name
```

There is no lint/build step. The browser runs `js/*.js` as-is.

## Architecture

**Logical coordinate space.** All game math happens in a fixed 600×600 logical space
(`LOGICAL_W`/`LOGICAL_H` in `js/config.js`). `setupCanvas` in `js/ui.js` returns a
`mapToLogical` that converts device/CSS pixels (any screen size) into this space, so
nothing else in the codebase deals with real pixels or DPR.

**Faithful port.** `js/config.js` `PHYS` holds physics constants copied from the pygame
original; behavior must match it (including quirks like persistent `floating`). When
touching movement/jump/collision, cross-check against `pygame_chiki_chase.py`.

**Bootstrap + loop** (`js/main.js`): load assets → build `Game` with its dependencies →
run a **fixed-timestep loop** (`STEP = 1/60`). Update and render are separate; the loop
accumulates real time and steps the simulation at a constant rate.

**`Game` is a state machine** (`js/game.js`): `STATE` = TITLE → LEVEL_SELECT → PLAYING →
PAUSED / LEVEL_COMPLETE / GAME_COMPLETE. `_go(state)` transitions; `update()` switches on
the current state. This single class owns update, render, and the on-canvas UI/buttons
(`BTN` rects in logical coords).

**Pure logic vs. I/O wrappers — this split matters for testing.** Deterministic,
side-effect-free modules are unit-tested:
- `js/physics.js` — movement, gravity, collision resolution
- `js/world.js` — `parseLevel` turns a level grid into world objects
- `js/levels.js` — level data ported from the original
- `js/storage.js` — progress/mute persistence via `localStorage` (keys prefixed
  `chikichase:`)

Everything else is a thin wrapper around the DOM/Web APIs and is **not** unit-tested:
`js/ui.js` (canvas drawing), `js/input.js` (keyboard + touch), `js/audio.js` (WebAudio),
`js/assets.js` (image/font loading). Keep logic out of these wrappers so it stays testable.

## PWA / offline (important gotchas)

- `sw.js` caches an explicit `SHELL` list (cache-first). **When you add or rename any JS
  file or asset, add it to `SHELL`**, and **bump the `CACHE` version string** in `sw.js` —
  otherwise clients keep serving stale cached files.
- Asset paths are **case-sensitive**: background images use uppercase `.PNG`. The asset
  manifest is `ASSETS` in `js/config.js`.
- `manifest.webmanifest` holds the installed-app name/icons; `index.html` is the shell.

## Renaming / branding

The game name appears in many places (title `<canvas>` aria-label, manifest name,
`package.json`/lockfile name, `sw.js` `CACHE`, the `chikichase:` storage prefix, and the
two-line title text rendered as `"chiki"` / `"chase"` in both `js/game.js` and
`pygame_chiki_chase.py`). Changing the storage prefix invalidates players' saved progress.
