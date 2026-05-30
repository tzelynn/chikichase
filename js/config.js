// Logical (design) resolution. All game math is in this space.
export const LOGICAL_W = 600;
export const LOGICAL_H = 600;
export const BS = 50; // block size from the original
export const FPS = 60;
export const STEP = 1 / FPS; // fixed timestep seconds

// Player + physics (ported from pygame_chiki_chase.py)
export const PHYS = {
  PLAYER_W: 39,
  PLAYER_H: 45,
  START_X: 25,
  START_Y: LOGICAL_H - 75, // 525
  MOVE_SPEED: 3,
  JUMP_FRAMES: 4,
  JUMP_ACCEL: 4,
  GRAVITY: 3,
  MAX_FALL: 10,
  LEFT_BOUND: 25,
  RIGHT_BOUND: LOGICAL_W - 65, // 535
  FLOOR: LOGICAL_H - 75, // 525
  CEIL: 75,
  ANIM_COOLDOWN: 7, // frames between walk-frame changes
};

export const COLORS = {
  white: "#ffffff",
  grey: "#464646",
  black: "#000000",
  red: "#ff9e9e",
};

// Asset manifest: key -> path. Backgrounds are .PNG (uppercase) on disk.
export const ASSETS = {
  // backgrounds
  redbg: "assets/backgrounds/redbg.PNG",
  orangebg: "assets/backgrounds/orangebg.PNG",
  yellowbg: "assets/backgrounds/yellowbg.PNG",
  greenbg: "assets/backgrounds/greenbg.PNG",
  bluebg: "assets/backgrounds/bluebg.PNG",
  // buttons
  pause: "assets/buttons/pause.png",
  play: "assets/buttons/play.png",
  home: "assets/buttons/home.png",
  restart: "assets/buttons/restart.png",
  // platforms / ground / soil
  groundc: "assets/platforms/groundc50.png",
  grounds: "assets/platforms/grounds.png",
  groundl: "assets/platforms/groundl50.png",
  groundr: "assets/platforms/groundr50.png",
  groundt: "assets/platforms/groundt50.png",
  groundtc: "assets/platforms/groundtc.png",
  groundtr: "assets/platforms/groundtr50.png",
  groundtl: "assets/platforms/groundtl50.png",
  soilbs: "assets/platforms/soilbs50.png",
  soilbdc: "assets/platforms/soilbdc50.png",
  soilbdl: "assets/platforms/soilbdl50.png",
  soilbdr: "assets/platforms/soilbdr50.png",
  soilc: "assets/platforms/soilc50.png",
  soill: "assets/platforms/soill50.png",
  soilr: "assets/platforms/soilr50.png",
  soil: "assets/platforms/soil50.png",
  cloud1: "assets/platforms/cloud1.png",
  cloud2: "assets/platforms/cloud2.png",
  // obstacles + food
  cactus: "assets/obstacles/cactus.png",
  corn: "assets/food/corn.png",
  egg: "assets/food/egg.png",
  taco: "assets/food/taco.png",
  // characters
  chickenl1: "assets/characters/chickenl1.png",
  chickenl2: "assets/characters/chickenl2.png",
  chickenl3: "assets/characters/chickenl3.png",
  chickenr1: "assets/characters/chickenr1.png",
  chickenr2: "assets/characters/chickenr2.png",
  chickenr3: "assets/characters/chickenr3.png",
  bigchicken: "assets/characters/chickenl300.png",
};

export const FONT = { family: "Winkle", url: "assets/fonts/Winkle-Regular.ttf" };

// Walk-cycle frame order (mirrors original: f1, f2, f1, f3).
export const WALK_RIGHT = ["chickenr1", "chickenr2", "chickenr1", "chickenr3"];
export const WALK_LEFT = ["chickenl1", "chickenl2", "chickenl1", "chickenl3"];

// Tile legend: token -> { asset, kind }. kind in {"solid","food","hazard"}.
// Empty cells use 0. Clouds use "ch:dist:speed" / "cv:dist:speed" strings.
export const TILES = {
  gl: { asset: "groundl", kind: "solid" },
  gr: { asset: "groundr", kind: "solid" },
  gc: { asset: "groundc", kind: "solid" },
  gs: { asset: "grounds", kind: "solid" },
  gt: { asset: "groundt", kind: "solid" },
  gtc: { asset: "groundtc", kind: "solid" },
  gtl: { asset: "groundtl", kind: "solid" },
  gtr: { asset: "groundtr", kind: "solid" },
  so: { asset: "soil", kind: "solid" },
  sl: { asset: "soill", kind: "solid" },
  sr: { asset: "soilr", kind: "solid" },
  sc: { asset: "soilc", kind: "solid" },
  sbs: { asset: "soilbs", kind: "solid" },
  sbdc: { asset: "soilbdc", kind: "solid" },
  sbdl: { asset: "soilbdl", kind: "solid" },
  sbdr: { asset: "soilbdr", kind: "solid" },
  cactus: { asset: "cactus", kind: "hazard" },
  corn: { asset: "corn", kind: "food" },
  egg: { asset: "egg", kind: "food" },
  taco: { asset: "taco", kind: "food" },
};
