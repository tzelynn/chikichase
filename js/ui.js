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
