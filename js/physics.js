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
