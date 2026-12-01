// Emberfall Vale — gathering: hold E (or click a node) to harvest.
// A progress ring fills over GATHER_TIME_S; each finished hit yields one
// resource with a floating "+1 Wood" that reads instantly, and a thunk.
// Depleted nodes regrow elsewhere after a while (see World).

import { GATHER_RANGE, GATHER_TIME_S, NODE_YIELD } from "./config.js";

export class Gatherer {
  constructor() {
    this.node = null;
    this.progress = 0;
    this.staged = false; // a screenshot scene: hold the ring still
    this.floaters = []; // {x, y, text, life}
  }

  start(node) {
    this.node = node;
    this.progress = 0;
  }

  cancel() {
    this.node = null;
    this.progress = 0;
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color: color ?? "#f2ead8", life: 1.4 });
  }

  update(dt, player, world, inventory, sfx) {
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    if (!this.node) return;
    // A staged scene holds its progress ring still for the screenshot.
    if (this.staged) return;
    const d = Math.hypot(this.node.x - player.x, this.node.y - player.y);
    if (d > GATHER_RANGE + 24 || this.node.hitsLeft <= 0) {
      this.cancel();
      return;
    }
    this.progress += dt / GATHER_TIME_S;
    if (this.progress >= 1) {
      const kind = this.node.kind;
      world.harvest(this.node);
      const resource = NODE_YIELD[kind];
      inventory[resource] = (inventory[resource] ?? 0) + 1;
      const label =
        resource === "wood" ? "+1 Wood" : resource === "stone" ? "+1 Stone" : "+1 Berries";
      this.addFloater(this.node.x, this.node.y - 24, label, "#ffe08a");
      sfx.chop();
      if (this.node.hitsLeft > 0) {
        this.progress = 0;
      } else {
        this.addFloater(this.node.x, this.node.y - 44, "Depleted", "#c9c9c9");
        this.cancel();
      }
    }
  }

  draw(ctx, cam) {
    // Floating pickup texts.
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
    }
    ctx.globalAlpha = 1;
    // Progress ring over the node being harvested.
    if (this.node) {
      const sx = this.node.x - cam.x;
      const sy = this.node.y - cam.y;
      ctx.strokeStyle = "rgba(242, 234, 216, 0.35)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy - 4, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(sx, sy - 4, 20, -Math.PI / 2, -Math.PI / 2 + this.progress * Math.PI * 2);
      ctx.stroke();
    }
  }
}
