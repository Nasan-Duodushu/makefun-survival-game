// Emberfall Vale — the game itself: state, the main loop's update and
// draw, the camera, the night lighting, the dawn fog, and the title and
// game-over screens. One class owns the pieces the other files built.

import {
  HUNGER_DAY_PER_S,
  HUNGER_NIGHT_PER_S,
  PALETTE,
  RECIPES,
  STARVE_DAMAGE_PER_S,
  VIEW_H,
  VIEW_W,
  WOLF_BITE_DAMAGE,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import { Crafting } from "./craft.js";
import { DayNight } from "./daynight.js";
import { Wolves } from "./enemies.js";
import { Gatherer } from "./gather.js";
import { drawHUD } from "./hud.js";
import { Player } from "./player.js";
import { mulberry32 } from "./random.js";
import { Sfx } from "./audio.js";
import { World } from "./world.js";

export class Game {
  constructor(seed) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.world = new World(this.rng);
    this.player = new Player(WORLD_W / 2, WORLD_H / 2 + 120);
    this.dayNight = new DayNight();
    this.crafting = new Crafting();
    this.gatherer = new Gatherer();
    this.wolves = new Wolves(this.rng);
    this.sfx = new Sfx();
    this.health = 100;
    this.hunger = 100;
    this.score = 0;
    this.gathered = 0;
    this.screen = "title"; // title | playing | paused | over
    this.time = 0;
    this.keys = new Set();
    this.mouseHeld = false;
    this.rainedToday = false;
    this.lastPhase = "day";
    this.cam = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
    this.lightCanvas = document.createElement("canvas");
    this.lightCanvas.width = VIEW_W;
    this.lightCanvas.height = VIEW_H;
  }

  start() {
    this.screen = "playing";
    this.sfx.ensure();
    this.sfx.chime();
  }

  restart() {
    const fresh = new Game(this.seed + 1);
    Object.assign(this, fresh);
    this.screen = "playing";
  }

  bite() {
    this.health -= WOLF_BITE_DAMAGE;
    this.sfx.bite();
    this.gatherer.addFloater(this.player.x, this.player.y - 30, `-${WOLF_BITE_DAMAGE} HP`, "#ff6b5e");
    if (this.health <= 0) {
      this.health = 0;
      this.screen = "over";
      this.sfx.gameOver();
    }
  }

  update(dt) {
    if (this.screen !== "playing") return;
    this.time += dt;
    this.dayNight.update(dt);
    this.world.update(dt);
    this.crafting.update(dt);

    // Dusk brings the rain sometimes, and a new day brings a chime.
    const phase = this.dayNight.phaseName();
    if (phase !== this.lastPhase) {
      if (phase === "dusk") {
        this.world.rain = this.rng() < 0.45;
        this.rainedToday = this.world.rain;
      }
      if (phase === "day" && this.dayNight.day > 1) this.sfx.chime();
      this.lastPhase = phase;
    }

    this.player.update(dt, this.keys, this.world);

    // Gathering: E held, or the mouse held near a node.
    if (this.keys.has("KeyE")) {
      if (!this.gatherer.node) {
        const node = this.world.nearestNode(this.player.x, this.player.y, 56);
        if (node) this.gatherer.start(node);
      }
    } else if (!this.mouseHeld && !this.gatherer.staged) {
      this.gatherer.cancel();
    }
    const before = this.crafting.inventory.wood + this.crafting.inventory.stone + this.crafting.inventory.berries;
    this.gatherer.update(dt, this.player, this.world, this.crafting.inventory, this.sfx);
    const after = this.crafting.inventory.wood + this.crafting.inventory.stone + this.crafting.inventory.berries;
    this.gathered += Math.max(0, after - before);
    this.score = (this.dayNight.day - 1) * 100 + this.gathered * 5;

    // Hunger drains; at zero, health follows.
    const drain = this.dayNight.isNight() ? HUNGER_NIGHT_PER_S : HUNGER_DAY_PER_S;
    this.hunger -= drain * dt;
    if (this.hunger <= 0) {
      this.hunger = 0;
      this.health -= STARVE_DAMAGE_PER_S * dt;
      if (this.health <= 0) {
        this.health = 0;
        this.screen = "over";
        this.sfx.gameOver();
      }
    }

    this.wolves.update(
      dt,
      this.player,
      this.world,
      this.crafting,
      this.dayNight,
      this.sfx,
      () => this.bite(),
    );

    // Camera follows the player, clamped to the vale.
    this.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, this.player.x - VIEW_W / 2));
    this.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, this.player.y - VIEW_H / 2));
  }

  craft(kind) {
    if (this.screen !== "playing") return;
    this.crafting.craft(kind, this.player, this.sfx);
  }

  eatBerry() {
    if (this.screen !== "playing") return;
    const food = this.crafting.eatBerry(this.sfx);
    if (food > 0) {
      this.hunger = Math.min(100, this.hunger + food);
      this.gatherer.addFloater(this.player.x, this.player.y - 30, `+${food} hunger`, "#8fce7d");
    }
  }

  eatStew() {
    if (this.screen !== "playing") return;
    const food = this.crafting.eatStew(this.sfx);
    if (food > 0) {
      this.hunger = Math.min(100, this.hunger + food);
      this.gatherer.addFloater(this.player.x, this.player.y - 30, `+${food} hunger`, "#8fce7d");
    }
  }

  draw(ctx) {
    const night = this.dayNight.isNight();
    const cam = this.cam;
    // World.
    this.world.drawGround(ctx, cam, night);
    this.world.drawNodes(ctx, cam, this.time);
    this.crafting.drawStructures(ctx, cam, this.time);
    this.player.draw(ctx, cam, this.time);
    this.wolves.draw(ctx, cam, night);
    this.gatherer.draw(ctx, cam);
    this.world.drawRain(ctx, cam);

    // Night lighting: darkness with holes cut where the fires burn.
    const light = this.dayNight.lightLevel();
    if (light < 0.95) {
      const lc = this.lightCanvas.getContext("2d");
      lc.clearRect(0, 0, VIEW_W, VIEW_H);
      lc.fillStyle = `rgba(6, 10, 26, ${(1 - light) * 0.88})`;
      lc.fillRect(0, 0, VIEW_W, VIEW_H);
      lc.globalCompositeOperation = "destination-out";
      const punch = (wx, wy, radius, strength) => {
        const sx = wx - cam.x;
        const sy = wy - cam.y;
        const g = lc.createRadialGradient(sx, sy, 10, sx, sy, radius);
        g.addColorStop(0, `rgba(0,0,0,${strength})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        lc.fillStyle = g;
        lc.beginPath();
        lc.arc(sx, sy, radius, 0, Math.PI * 2);
        lc.fill();
      };
      for (const fire of this.crafting.campfires) {
        punch(fire.x, fire.y, fire.light, 0.95);
      }
      if (this.crafting.inventory.torch > 0) {
        punch(this.player.x, this.player.y, RECIPES.torch.light, 0.75);
      }
      punch(this.player.x, this.player.y, 70, 0.4);
      lc.globalCompositeOperation = "source-over";
      ctx.drawImage(this.lightCanvas, 0, 0);
    }

    // Sky tint (dusk orange, night blue, dawn pink).
    const tint = this.dayNight.skyTint();
    if (tint !== "rgba(255, 255, 255, 0)") {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Dawn fog: a slow white drift across the vale.
    if (this.dayNight.phaseName() === "dawn") {
      ctx.fillStyle = "rgba(230, 235, 240, 0.13)";
      const off = (this.time * 12) % 300;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(-off + i * 480, 120 + i * 180, 420, 90);
      }
    }

    drawHUD(ctx, { w: VIEW_W, h: VIEW_H }, this);

    if (this.screen === "title") this.drawTitle(ctx);
    if (this.screen === "paused") this.drawPaused(ctx);
    if (this.screen === "over") this.drawGameOver(ctx);
  }

  drawTitle(ctx) {
    ctx.fillStyle = "rgba(8, 16, 10, 0.62)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe08a";
    ctx.font = "bold 64px Georgia, serif";
    ctx.fillText("Emberfall Vale", VIEW_W / 2, 250);
    ctx.fillStyle = "#f2ead8";
    ctx.font = "22px Georgia, serif";
    ctx.fillText("A survival game in one vale, one fire, one long night.", VIEW_W / 2, 300);
    ctx.font = "17px system-ui, sans-serif";
    ctx.fillStyle = "#c9c9c9";
    ctx.fillText("Gather wood, stone and berries by day. Build a campfire before dusk.", VIEW_W / 2, 360);
    ctx.fillText("Wolves hunt at night — firelight holds them back, walls stop them.", VIEW_W / 2, 390);
    ctx.fillText("WASD move · E gather · 1-4 craft · Q eat berry · 5 eat stew", VIEW_W / 2, 430);
    ctx.fillStyle = "#ffe08a";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText("Press Enter or click to begin", VIEW_W / 2, 500);
  }

  drawPaused(ctx) {
    ctx.fillStyle = "rgba(8, 16, 10, 0.55)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2ead8";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText("Paused", VIEW_W / 2, 380);
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText("Press P or Esc to keep surviving", VIEW_W / 2, 420);
  }

  drawGameOver(ctx) {
    ctx.fillStyle = "rgba(10, 6, 6, 0.72)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff6b5e";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText("The vale keeps you", VIEW_W / 2, 330);
    ctx.fillStyle = "#f2ead8";
    ctx.font = "22px Georgia, serif";
    ctx.fillText(
      `You survived ${this.dayNight.day - 1} day${this.dayNight.day - 1 === 1 ? "" : "s"} and gathered ${this.gathered} resources.`,
      VIEW_W / 2,
      390,
    );
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillStyle = "#c9c9c9";
    ctx.fillText("Score " + this.score + " — press R to try the vale again", VIEW_W / 2, 430);
  }
}
