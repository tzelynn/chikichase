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
