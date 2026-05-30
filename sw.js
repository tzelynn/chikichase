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
