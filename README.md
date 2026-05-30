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
