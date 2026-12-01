// Emberfall Vale — tuning constants, palette and crafting recipes.
// One place holds every number the other files share, so a balance change
// is a one-line edit and never a hunt through the game code.

// World and view
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// A full day lasts 120 seconds: bright day, then dusk, night, dawn.
export const DAY_LENGTH_S = 120;
export const DAY_PHASES = [
  { name: "day", from: 0.0, to: 0.5, light: 1.0 },
  { name: "dusk", from: 0.5, to: 0.62, light: 0.62 },
  { name: "night", from: 0.62, to: 0.92, light: 0.22 },
  { name: "dawn", from: 0.92, to: 1.0, light: 0.6 },
];

// Survival drains
export const HUNGER_DAY_PER_S = 0.5;
export const HUNGER_NIGHT_PER_S = 1.0;
export const STARVE_DAMAGE_PER_S = 2;
export const BERRY_FOOD = 12;
export const STEW_FOOD = 40;
export const WOLF_BITE_DAMAGE = 12;

// Gathering: hits to empty a node, and what each hit gives.
export const NODE_HITS = { tree: 3, rock: 3, bush: 2 };
export const NODE_YIELD = { tree: "wood", rock: "stone", bush: "berries" };
export const NODE_RESPAWN_S = 20;
export const GATHER_RANGE = 56;
export const GATHER_TIME_S = 0.55;

// Crafting recipes: cost in inventory, and what the craft makes.
export const RECIPES = {
  campfire: { key: "1", label: "Campfire", cost: { wood: 5, stone: 3 }, light: 230 },
  torch: { key: "2", label: "Torch", cost: { wood: 2 }, light: 150 },
  wall: { key: "3", label: "Wooden wall", cost: { wood: 4 }, light: 0 },
  stew: { key: "4", label: "Berry stew", cost: { berries: 3 }, light: 0 },
};

// Wolves: one more joins the hunt each night after the first.
export const WOLF_SPEED = 132;
export const WOLF_ATTACK_RANGE = 30;
export const WOLF_ATTACK_COOLDOWN_S = 1.2;
export const WOLF_FIRE_KEEPOUT = 205;

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 16;

// Emberfall palette: moss green days, amber dusk, blue-black nights.
export const PALETTE = {
  grassDay: "#5d8a4a",
  grassNight: "#233d2b",
  dirt: "#8a6b46",
  pond: "#3f7d8c",
  pondNight: "#1d3a44",
  treeTrunk: "#6b4a2f",
  treeLeaf: "#2f6b34",
  treeLeafNight: "#16351c",
  rock: "#8d8d94",
  rockDark: "#5d5d66",
  berry: "#c0392b",
  player: "#e8b64c",
  playerCloak: "#7a4a8c",
  wolf: "#4a4a55",
  wolfEye: "#ff5346",
  fire: "#ff9d2e",
  fireCore: "#ffe08a",
  hudPanel: "rgba(12, 20, 14, 0.78)",
  hudText: "#f2ead8",
  hudGood: "#8fce7d",
  hudBad: "#ff6b5e",
};
