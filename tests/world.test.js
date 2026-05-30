import { describe, it, expect } from "vitest";
import { parseLevel } from "../js/world.js";
import { LOGICAL_H, BS } from "../js/config.js";

describe("parseLevel", () => {
  it("places a single bottom-left solid block with original arithmetic", () => {
    // 1-row grid: rowFromBottom = 0; first cell col=1.
    const level = { grid: [["gl"]] };
    const { blocks, clouds } = parseLevel(level);
    expect(clouds).toHaveLength(0);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({
      kind: "solid", asset: "groundl",
      x: 1 * BS - 25, y: LOGICAL_H - 75 - 0 * BS, w: BS, h: BS,
    });
  });

  it("classifies food and hazard kinds", () => {
    const level = { grid: [["corn", "cactus"]] };
    const { blocks } = parseLevel(level);
    expect(blocks.map((b) => b.kind)).toEqual(["food", "hazard"]);
    // Non-solid tiles keep their original 40px sprite footprint (not block-sized).
    expect(blocks.every((b) => b.w === 40 && b.h === 40)).toBe(true);
  });

  it("computes y from the bottom up across rows", () => {
    // 2 rows: top row rowFromBottom=1, bottom row rowFromBottom=0.
    const level = { grid: [["gl"], ["gr"]] };
    const { blocks } = parseLevel(level);
    const top = blocks.find((b) => b.asset === "groundl");
    const bottom = blocks.find((b) => b.asset === "groundr");
    expect(top.y).toBe(LOGICAL_H - 75 - 1 * BS);
    expect(bottom.y).toBe(LOGICAL_H - 75 - 0 * BS);
  });

  it("creates a horizontal cloud whose block is included for collision", () => {
    const level = { grid: [["ch:3:-1"]] };
    const { blocks, clouds } = parseLevel(level);
    expect(clouds).toHaveLength(1);
    expect(clouds[0].dist).toBe(3 * 45);
    expect(clouds[0].direction).toBe("h");
    expect(clouds[0].speed).toBe(-1);
    expect(clouds[0].block.w).toBe(40);
    expect(clouds[0].block.h).toBe(20);
    // The cloud's block must be one of the collidable blocks (same reference).
    expect(blocks).toContain(clouds[0].block);
  });

  it("moving the cloud updates the shared collision block position", () => {
    const level = { grid: [["ch:1:2"]] };
    const { clouds } = parseLevel(level);
    const c = clouds[0];
    const startX = c.block.x;
    c.update();
    expect(c.block.x).toBe(startX + 2);
  });
});
