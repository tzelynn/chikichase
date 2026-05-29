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
    let jumped = false;

    // Jump (only when grounded), matching the original.
    if (input.jump && !this.floating) {
      this.vv = 0;
      this.jumping = PHYS.JUMP_FRAMES;
      this.floating = true;
      jumped = true;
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
      return { reachedFood: false, died: true, jumped };
    }
    return { reachedFood: r.hitFood, died: false, jumped };
  }

  // Current sprite asset key for rendering.
  spriteKey() {
    const frames = this.direction === "r" ? WALK_RIGHT : WALK_LEFT;
    return frames[this.index];
  }
}
