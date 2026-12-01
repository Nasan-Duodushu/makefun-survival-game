// Emberfall Vale — the vale itself: terrain, resource nodes, weather.
// The world is generated once from the seeded stream: a dirt clearing at
// the centre, a pond to the west, and trees, rocks and berry bushes
// scattered everywhere else. Nodes deplete when harvested and regrow.

import {
  NODE_HITS,
  NODE_RESPAWN_S,
  PALETTE,
  WORLD_H,
  WORLD_W,
} from "./config.js";
import { range, rangeInt } from "./random.js";

const NODE_COUNTS = { tree: 26, rock: 15, bush: 13 };

export class World {
  constructor(rng) {
    this.rng = rng;
    this.pond = { x: WORLD_W * 0.18, y: WORLD_H * 0.62, rx: 220, ry: 140 };
    this.clearing = { x: WORLD_W / 2, y: WORLD_H / 2, r: 170 };
    this.nodes = [];
    this.respawns = [];
    this.rain = false;
    this.rainDrops = [];
    for (let i = 0; i < 160; i++) {
      this.rainDrops.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        speed: range(rng, 500, 800),
        len: range(rng, 10, 22),
      });
    }
    this.grassTufts = [];
    for (let i = 0; i < 420; i++) {
      this.grassTufts.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        lean: range(rng, -3, 3),
        tall: range(rng, 4, 9),
      });
    }
    this.flowers = [];
    for (let i = 0; i < 60; i++) {
      this.flowers.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        color: ["#e8a0b4", "#f2d06b", "#c9b8f0"][rangeInt(rng, 0, 2)],
      });
    }
    for (const [kind, count] of Object.entries(NODE_COUNTS)) {
      for (let i = 0; i < count; i++) this.nodes.push(this.placeNode(kind));
    }
  }

  placeNode(kind) {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 40; tries++) {
      x = range(this.rng, 60, WORLD_W - 60);
      y = range(this.rng, 60, WORLD_H - 60);
      const inPond =
        ((x - this.pond.x) / this.pond.rx) ** 2 +
          ((y - this.pond.y) / this.pond.ry) ** 2 <
        1.25;
      const inClearing =
        Math.hypot(x - this.clearing.x, y - this.clearing.y) <
        this.clearing.r * 0.55;
      if (!inPond && !inClearing) break;
    }
    return {
      kind,
      x,
      y,
      hitsLeft: NODE_HITS[kind],
      maxHits: NODE_HITS[kind],
      sway: this.rng() * Math.PI * 2,
    };
  }

  nearestNode(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const node of this.nodes) {
      if (node.hitsLeft <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
    return best;
  }

  harvest(node) {
    node.hitsLeft -= 1;
    if (node.hitsLeft <= 0) {
      this.respawns.push({ kind: node.kind, at: NODE_RESPAWN_S });
    }
  }

  update(dt) {
    for (const drop of this.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.25 * dt;
      if (drop.y > WORLD_H + 30) {
        drop.y = -20;
        drop.x = this.rng() * WORLD_W;
      }
    }
    for (let i = this.respawns.length - 1; i >= 0; i--) {
      this.respawns[i].at -= dt;
      if (this.respawns[i].at <= 0) {
        this.nodes.push(this.placeNode(this.respawns[i].kind));
        this.respawns.splice(i, 1);
      }
    }
  }

  // The pond is water: nothing gathers there, and walking through it
  // is slow. The check is an ellipse test, not a rectangle.
  inPond(x, y) {
    return (
      ((x - this.pond.x) / this.pond.rx) ** 2 +
        ((y - this.pond.y) / this.pond.ry) ** 2 <
      1
    );
  }

  drawGround(ctx, cam, night) {
    const grass = night ? PALETTE.grassNight : PALETTE.grassDay;
    ctx.fillStyle = grass;
    ctx.fillRect(0, 0, cam.w, cam.h);
    // Dirt clearing at the centre, where the first campfire belongs.
    ctx.fillStyle = PALETTE.dirt;
    ctx.beginPath();
    ctx.arc(
      this.clearing.x - cam.x,
      this.clearing.y - cam.y,
      this.clearing.r,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    // Pond.
    ctx.fillStyle = night ? PALETTE.pondNight : PALETTE.pond;
    ctx.beginPath();
    ctx.ellipse(
      this.pond.x - cam.x,
      this.pond.y - cam.y,
      this.pond.rx,
      this.pond.ry,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      this.pond.x - cam.x,
      this.pond.y - cam.y,
      this.pond.rx - 12,
      this.pond.ry - 9,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    // Grass tufts and flowers, only the ones on screen.
    ctx.strokeStyle = night ? "#1d3323" : "#4a7038";
    ctx.lineWidth = 1.5;
    for (const tuft of this.grassTufts) {
      const sx = tuft.x - cam.x;
      const sy = tuft.y - cam.y;
      if (sx < -10 || sx > cam.w + 10 || sy < -10 || sy > cam.h + 10) continue;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + tuft.lean, sy - tuft.tall);
      ctx.stroke();
    }
    for (const flower of this.flowers) {
      const sx = flower.x - cam.x;
      const sy = flower.y - cam.y;
      if (sx < -6 || sx > cam.w + 6 || sy < -6 || sy > cam.h + 6) continue;
      ctx.fillStyle = flower.color;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawNodes(ctx, cam, time) {
    for (const node of this.nodes) {
      if (node.hitsLeft <= 0) continue;
      const sx = node.x - cam.x;
      const sy = node.y - cam.y;
      if (sx < -60 || sx > cam.w + 60 || sy < -60 || sy > cam.h + 60) continue;
      const sway = Math.sin(time * 1.2 + node.sway) * 2;
      const worn = 1 - node.hitsLeft / node.maxHits;
      if (node.kind === "tree") {
        ctx.fillStyle = PALETTE.treeTrunk;
        ctx.fillRect(sx - 4, sy - 6, 8, 26);
        ctx.fillStyle = PALETTE.treeLeaf;
        ctx.beginPath();
        ctx.arc(sx + sway, sy - 22, 22 - worn * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx - 12 + sway, sy - 10, 13 - worn * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 12 + sway, sy - 10, 13 - worn * 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (node.kind === "rock") {
        ctx.fillStyle = PALETTE.rock;
        ctx.beginPath();
        ctx.moveTo(sx - 18, sy + 10);
        ctx.lineTo(sx - 8, sy - 12 - worn * 4);
        ctx.lineTo(sx + 10, sy - 10 - worn * 4);
        ctx.lineTo(sx + 18, sy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.rockDark;
        ctx.beginPath();
        ctx.moveTo(sx - 8, sy - 12 - worn * 4);
        ctx.lineTo(sx + 10, sy - 10 - worn * 4);
        ctx.lineTo(sx + 18, sy + 10);
        ctx.lineTo(sx - 2, sy + 10);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#3d7a35";
        ctx.beginPath();
        ctx.arc(sx, sy, 16 - worn * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.berry;
        const berries = node.hitsLeft;
        for (let i = 0; i < berries; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.6;
          ctx.beginPath();
          ctx.arc(sx + Math.cos(a) * 9, sy + Math.sin(a) * 9 - 2, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawRain(ctx, cam) {
    if (!this.rain) return;
    ctx.strokeStyle = "rgba(180, 200, 220, 0.45)";
    ctx.lineWidth = 1;
    for (const drop of this.rainDrops) {
      const sx = drop.x - cam.x;
      const sy = drop.y - cam.y;
      if (sx < -30 || sx > cam.w + 30 || sy < -30 || sy > cam.h + 30) continue;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 4, sy + drop.len);
      ctx.stroke();
    }
  }
}
