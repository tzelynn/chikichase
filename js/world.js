import { LOGICAL_H, BS, TILES } from "./config.js";
import { Cloud } from "./cloud.js";

function parseCloudToken(token, col, rowFromBottom) {
  // token like "ch:3:-1" or "cv:2:1"
  const [type, distUnits, speed] = token.split(":");
  const dist = parseInt(distUnits, 10) * 45;
  const spd = parseInt(speed, 10);
  if (type === "ch") {
    return new Cloud("cloud1", col * BS - 30, LOGICAL_H - 100 - rowFromBottom * BS, dist, spd, "h");
  }
  return new Cloud("cloud2", col * BS - 27, LOGICAL_H - 100 - rowFromBottom * BS, dist, spd, "v");
}

// Parse a level into { blocks, clouds }. Cloud collision rects are included in
// `blocks` (by reference) so player collision sees moving platforms.
export function parseLevel(level) {
  const grid = level.grid;
  const blocks = [];
  const clouds = [];
  let rowFromBottom = grid.length - 1;

  for (const row of grid) {
    let col = 0;
    for (const token of row) {
      col += 1;
      if (token === 0) continue;
      if (typeof token === "string" && (token.startsWith("ch:") || token.startsWith("cv:"))) {
        const cloud = parseCloudToken(token, col, rowFromBottom);
        clouds.push(cloud);
        blocks.push(cloud.block);
        continue;
      }
      const tile = TILES[token];
      if (!tile) throw new Error(`Unknown level token: ${JSON.stringify(token)}`);
      // Solid platforms fill a full block (BS) so neighbours tile seamlessly with
      // no gaps; food/hazard keep their original 40px sprite footprint.
      const size = tile.kind === "solid" ? BS : 40;
      blocks.push({
        kind: tile.kind,
        asset: tile.asset,
        x: col * BS - 25,
        y: LOGICAL_H - 75 - rowFromBottom * BS,
        w: size,
        h: size,
      });
    }
    rowFromBottom -= 1;
  }

  return { blocks, clouds };
}
