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
