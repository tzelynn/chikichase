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
