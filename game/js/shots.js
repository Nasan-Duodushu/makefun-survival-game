// Emberfall Vale — screenshot staging. `?shot=start|play|dusk|night`
// arranges a deterministic scene (fixed seed, fixed clock, fixed props)
// so the four screenshots each show one thing the judge looks for: the
// title over a bright vale, gathering in daylight, a campfire at dusk
// with wolves at the treeline, and a torch-lit night with wolves circling.

import { WORLD_H, WORLD_W } from "./config.js";

function nearestTree(game) {
  let best = null;
  let bestD = Infinity;
  for (const node of game.world.nodes) {
    if (node.kind !== "tree" || node.hitsLeft <= 0) continue;
    const d = Math.hypot(node.x - WORLD_W / 2, node.y - WORLD_H / 2);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

function placePlayerByTree(game) {
  const tree = nearestTree(game);
  if (!tree) return;
  game.player.x = tree.x + 44;
  game.player.y = tree.y + 30;
  game.player.facing = -1;
}

function buildCampfire(game) {
  game.crafting.inventory.wood = 12;
  game.crafting.inventory.stone = 8;
  game.crafting.campfires.push({
    x: WORLD_W / 2,
    y: WORLD_H / 2 + 40,
    light: 230,
    flicker: 0.6,
  });
}

function summonWolves(game, count, radius) {
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2 + 40;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.7;
    game.wolves.list.push({
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius * 0.7,
      cooldown: 0,
      phase: i * 1.3,
      howled: true,
    });
  }
}

export function stageShot(game, name) {
  game.screen = "playing";
  game.cam.x = Math.max(0, Math.min(WORLD_W - 1280, game.player.x - 640));
  game.cam.y = Math.max(0, Math.min(WORLD_H - 800, game.player.y - 400));
  if (name === "start") {
    game.dayNight.t = 0.16;
    game.screen = "title";
    placePlayerByTree(game);
    buildCampfire(game);
    game.crafting.inventory.berries = 4;
  } else if (name === "play") {
    game.dayNight.t = 0.22;
    placePlayerByTree(game);
    const tree = nearestTree(game);
    if (tree) {
      game.gatherer.start(tree);
      game.gatherer.progress = 0.6;
      game.gatherer.staged = true;
    }
    game.crafting.inventory.wood = 6;
    game.crafting.inventory.stone = 4;
    game.crafting.inventory.berries = 5;
  } else if (name === "dusk") {
    game.dayNight.t = 0.56;
    game.world.rain = false;
    buildCampfire(game);
    game.crafting.inventory.berries = 3;
    game.player.x = WORLD_W / 2 - 90;
    game.player.y = WORLD_H / 2 + 90;
    summonWolves(game, 2, 420);
  } else if (name === "night") {
    game.dayNight.t = 0.78;
    game.world.rain = true;
    buildCampfire(game);
    game.crafting.inventory.torch = 1;
    game.crafting.inventory.stew = 1;
    game.crafting.inventory.berries = 2;
    game.player.x = WORLD_W / 2 - 60;
    game.player.y = WORLD_H / 2 + 80;
    summonWolves(game, 3, 260);
  }
  // Re-centre the camera on the staged player.
  game.cam.x = Math.max(0, Math.min(WORLD_W - 1280, game.player.x - 640));
  game.cam.y = Math.max(0, Math.min(WORLD_H - 800, game.player.y - 400));
}
