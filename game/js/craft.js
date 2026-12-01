// Emberfall Vale — crafting and the inventory. Four recipes, each a
// trade-off: a campfire spends wood and stone to buy night safety, a torch
// buys a smaller light you carry, a wall spends wood to block wolves, and
// berry stew spends food to buy back hunger. Structures live in the world;
// the inventory is just numbers the HUD reads.

import { BERRY_FOOD, RECIPES, STEW_FOOD } from "./config.js";

export class Crafting {
  constructor() {
    this.inventory = { wood: 0, stone: 0, berries: 0, torch: 0, stew: 0 };
    this.campfires = []; // {x, y, light}
    this.walls = []; // {x, y, angle}
    this.message = "";
    this.messageLife = 0;
  }

  canAfford(kind) {
    const cost = RECIPES[kind].cost;
    return Object.entries(cost).every(
      ([res, n]) => (this.inventory[res] ?? 0) >= n,
    );
  }

  say(text) {
    this.message = text;
    this.messageLife = 2.6;
  }

  update(dt) {
    if (this.messageLife > 0) this.messageLife -= dt;
  }

  craft(kind, player, sfx) {
    const recipe = RECIPES[kind];
    if (!recipe) return false;
    if (!this.canAfford(kind)) {
      this.say(`Need ${this.costText(recipe.cost)} for a ${recipe.label}.`);
      return false;
    }
    for (const [res, n] of Object.entries(recipe.cost)) {
      this.inventory[res] -= n;
    }
    if (kind === "campfire") {
      this.campfires.push({
        x: player.x + player.facing * 34,
        y: player.y + 26,
        light: recipe.light,
        flicker: Math.random() * Math.PI * 2,
      });
      this.say("Campfire built — its light keeps the wolves back.");
    } else if (kind === "torch") {
      this.inventory.torch = 1;
      this.say("Torch lit — a small light that walks with you.");
    } else if (kind === "wall") {
      this.walls.push({
        x: player.x + player.facing * 40,
        y: player.y,
        angle: player.facing > 0 ? 0 : Math.PI,
      });
      this.say("Wooden wall raised — wolves cannot pass it.");
    } else if (kind === "stew") {
      this.inventory.stew += 1;
      this.say("Berry stew cooked — press 5 to eat it (+40 hunger).");
    }
    sfx.craft();
    return true;
  }

  eatBerry(sfx) {
    if ((this.inventory.berries ?? 0) <= 0) {
      this.say("No berries — gather a bush first.");
      return 0;
    }
    this.inventory.berries -= 1;
    sfx.pickup();
    return BERRY_FOOD;
  }

  eatStew(sfx) {
    if ((this.inventory.stew ?? 0) <= 0) {
      this.say("No stew — cook one from 3 berries (key 4).");
      return 0;
    }
    this.inventory.stew -= 1;
    sfx.pickup();
    return STEW_FOOD;
  }

  costText(cost) {
    return Object.entries(cost)
      .map(([res, n]) => `${n} ${res}`)
      .join(" + ");
  }

  // The brightest light at a point: campfires, else the carried torch.
  lightAt(x, y, player) {
    let best = 0;
    for (const fire of this.campfires) {
      const d = Math.hypot(fire.x - x, fire.y - y);
      if (d < fire.light) best = Math.max(best, fire.light - d);
    }
    if (this.inventory.torch > 0) {
      const d = Math.hypot(player.x - x, player.y - y);
      if (d < RECIPES.torch.light) best = Math.max(best, RECIPES.torch.light - d);
    }
    return best;
  }

  drawStructures(ctx, cam, time) {
    for (const fire of this.campfires) {
      const sx = fire.x - cam.x;
      const sy = fire.y - cam.y;
      const flicker = Math.sin(time * 7 + fire.flicker) * 2;
      // Stone ring.
      ctx.fillStyle = "#8d8d94";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * 14, sy + Math.sin(a) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs.
      ctx.strokeStyle = "#6b4a2f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy + 4);
      ctx.lineTo(sx + 9, sy - 2);
      ctx.moveTo(sx + 9, sy + 4);
      ctx.lineTo(sx - 9, sy - 2);
      ctx.stroke();
      // Flame: two teardrops that flicker.
      ctx.fillStyle = "#ff9d2e";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 26 - flicker);
      ctx.quadraticCurveTo(sx + 9, sy - 8, sx, sy + 2);
      ctx.quadraticCurveTo(sx - 9, sy - 8, sx, sy - 26 - flicker);
      ctx.fill();
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 16 - flicker);
      ctx.quadraticCurveTo(sx + 5, sy - 6, sx, sy + 2);
      ctx.quadraticCurveTo(sx - 5, sy - 6, sx, sy - 16 - flicker);
      ctx.fill();
    }
    for (const wall of this.walls) {
      const sx = wall.x - cam.x;
      const sy = wall.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(wall.angle);
      ctx.fillStyle = "#8a6b46";
      ctx.fillRect(-4, -26, 8, 52);
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(-6, -26, 12, 5);
      ctx.fillRect(-6, -4, 12, 5);
      ctx.fillRect(-6, 18, 12, 5);
      ctx.restore();
    }
  }
}
