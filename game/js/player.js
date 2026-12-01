// Emberfall Vale — the player: a lone wanderer in a purple cloak with a
// brass lantern. WASD or arrows to walk, mouse click to walk toward a
// point, E to gather. Wading the pond is slow; the vale rewards staying
// on dry grass.

import { PLAYER_RADIUS, PLAYER_SPEED, WORLD_H, WORLD_W } from "./config.js";

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // -1 left, 1 right: which way the cloak swings
    this.moving = false;
    this.walkCycle = 0;
    this.target = null; // mouse click destination, cleared on arrival
  }

  moveToward(tx, ty) {
    this.target = { x: tx, y: ty };
  }

  update(dt, keys, world) {
    let dx = 0;
    let dy = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
    if (dx !== 0 || dy !== 0) this.target = null;
    if (this.target) {
      const tx = this.target.x - this.x;
      const ty = this.target.y - this.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 6) {
        this.target = null;
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }
    const len = Math.hypot(dx, dy);
    this.moving = len > 0;
    if (this.moving) {
      const speed = world.inPond(this.x, this.y)
        ? PLAYER_SPEED * 0.55
        : PLAYER_SPEED;
      this.vx = (dx / len) * speed;
      this.vy = (dy / len) * speed;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (Math.abs(this.vx) > 4) this.facing = this.vx > 0 ? 1 : -1;
      this.walkCycle += dt * 9;
    } else {
      this.vx = 0;
      this.vy = 0;
    }
    this.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, this.x));
    this.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, this.y));
  }

  draw(ctx, cam, time) {
    const sx = this.x - cam.x;
    const sy = this.y - cam.y;
    const bob = this.moving ? Math.sin(this.walkCycle) * 2 : Math.sin(time * 2) * 0.8;
    // Shadow.
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(sx, sy + 14, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak: a purple teardrop that swings with the walk.
    ctx.fillStyle = "#7a4a8c";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 18 + bob);
    ctx.quadraticCurveTo(sx + 13 * this.facing, sy + 2, sx + 9 * this.facing, sy + 14);
    ctx.quadraticCurveTo(sx, sy + 17, sx - 9 * this.facing, sy + 14);
    ctx.quadraticCurveTo(sx - 13 * this.facing, sy + 2, sx, sy - 18 + bob);
    ctx.fill();
    // Head and hood.
    ctx.fillStyle = "#e8b64c";
    ctx.beginPath();
    ctx.arc(sx, sy - 20 + bob, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a4a8c";
    ctx.beginPath();
    ctx.arc(sx, sy - 22 + bob, 8.5, Math.PI, 0);
    ctx.fill();
    // Lantern: a warm dot that swings at the cloak's edge.
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath();
    ctx.arc(sx + 12 * this.facing, sy + 2 + Math.sin(this.walkCycle) * 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
