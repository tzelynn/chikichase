// Levels translated from pygame_chiki_chase.py (top row first).
// Tokens map via TILES in config.js. 0 = empty. Clouds: "ch:dist:speed" (horizontal)
// or "cv:dist:speed" (vertical).
export const LEVELS = [
  {
    id: 0,
    name: "Corn",
    food: "corn",
    background: "bluebg",
    grid: [
      ["corn", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ["gl", "gr", 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, "ch:3:-1", 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, "ch:3:1", 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, "gt", 0],
      [0, 0, 0, "gt", 0, 0, 0, 0, "gtl", "sr", 0],
      [0, 0, "gtl", "so", "gtr", 0, 0, "gtl", "so", "sr", 0],
      ["gl", "gc", "sbdl", "sbdc", "sbdr", "gc", "gc", "sbdl", "sbdc", "sbdr", "gr"],
    ],
  },
  {
    id: 1,
    name: "Egg",
    food: "egg",
    background: "bluebg",
    grid: [
      ["egg", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, "gl", "gr", 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, "gl", "gc", "gr", 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, "cv:2:-1", "cv:2:1", 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, "gt", 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "gtl", "sr", 0, 0],
      [0, 0, 0, 0, 0, 0, "gtl", "so", "sr", 0, 0],
      ["gl", "gc", "gc", "gc", "gc", "gc", "sbdl", "sbdc", "sbdr", "gc", "gr"],
    ],
  },
  {
    id: 2,
    name: "Taco",
    food: "taco",
    background: "bluebg",
    grid: [
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, "ch:3:-1", 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "cactus", 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, "gs", 0, 0, 0],
      [0, 0, 0, "gt", "cv:3:-1", 0, 0, 0, "gs", "cactus", 0],
      [0, 0, "gtl", "sr", 0, 0, 0, 0, 0, "gt", 0],
      [0, "gtl", "so", "sr", "cactus", 0, 0, 0, 0, "sc", "taco"],
      ["gl", "sbdl", "sbdc", "sbdr", "gc", "gc", "gc", "gc", "gc", "sbs", "gr"],
    ],
  },
];
