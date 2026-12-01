// Emberfall Vale — the wolves. They spawn at the treeline when dusk
// falls, one more each night, and hunt the player by smell. A wolf that
// reaches the campfire's light stops and circles it, snarling; a wooden
// wall blocks its path. In daylight they slink away — the night is theirs.

import {
  WOLF_ATTACK_COOLDOWN_S,
  WOLF_ATTACK_RANGE,
  WOLF_FIRE_KEEPOUT,
  WOLF_SPEED,
  WORLD_H,
  WORLD_W,
} from "./config.js";

export class Wolves {
  constructor(rng) {
    this.rng = rng;
    this.list = []; // {x, y, cooldown, phase, howled}
    this.spawnedTonight = 0;
  }

  countForNight(day) {
    return Math.min(2 + day, 6);
  }

  spawnAtEdge(world) {
    const side = Math.floor(this.rng() * 4);
    const m = 70;
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = this.rng() * WORLD_W;
      y = m;
    } else if (side === 1) {
      x = this.rng() * WORLD_W;
      y = WORLD_H - m;
    } else if (side === 2) {
      x = m;
      y = this.rng() * WORLD_H;
    } else {
      x = WORLD_W - m;
      y = this.rng() * WORLD_H;
    }
    this.list.push({
      x,
      y,
      cooldown: 0,
      phase: this.rng() * Math.PI * 2,
      howled: false,
    });
  }

  update(dt, player, world, crafting, dayNight, sfx, onBite) {
    const night = dayNight.isNight() || dayNight.isDusk();
    if (night) {
      const want = this.countForNight(dayNight.day);
      if (this.spawnedTonight < want) {
        this.spawnAtEdge(world);
        this.spawnedTonight += 1;
        const fresh = this.list[this.list.length - 1];
        if (fresh && !fresh.howled) {
          fresh.howled = true;
          sfx.growl();
        }
      }
    } else {
      this.spawnedTonight = 0;
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const wolf = this.list[i];
      wolf.cooldown -= dt;
      const dx = player.x - wolf.x;
      const dy = player.y - wolf.y;
      const dist = Math.hypot(dx, dy);
      // Daybreak: wolves melt back into the trees.
      if (!night) {
        const cx = WORLD_W / 2 - wolf.x;
        const cy = WORLD_H / 2 - wolf.y;
        const cd = Math.hypot(cx, cy);
        wolf.x += (cx / cd) * WOLF_SPEED * 1.4 * dt;
        wolf.y += (cy / cd) * WOLF_SPEED * 1.4 * dt;
        if (cd > 1400) this.list.splice(i, 1);
        continue;
      }
      // Firelight keeps them at bay: circle the light's edge instead of
      // closing in — the wolf orbits the player at the fire's rim.
      const light = crafting.lightAt(wolf.x, wolf.y, player);
      let mx = dx / (dist || 1);
      let my = dy / (dist || 1);
      if (light > 0 && dist < WOLF_FIRE_KEEPOUT) {
        const dir = Math.sin(Date.now() / 900 + wolf.phase) >= 0 ? 1 : -1;
        mx = (-dy / (dist || 1)) * dir;
        my = (dx / (dist || 1)) * dir;
      }
      // Walls block: a wolf that hits one slides along it.
      let nx = wolf.x + mx * WOLF_SPEED * dt;
      let ny = wolf.y + my * WOLF_SPEED * dt;
      for (const wall of crafting.walls) {
        if (Math.abs(nx - wall.x) < 14 && Math.abs(ny - wall.y) < 30) {
          nx = wolf.x;
          ny = wolf.y + my * WOLF_SPEED * dt * 0.4;
        }
      }
      wolf.x = nx;
      wolf.y = ny;
      if (dist < WOLF_ATTACK_RANGE && wolf.cooldown <= 0) {
        wolf.cooldown = WOLF_ATTACK_COOLDOWN_S;
        onBite();
      }
    }
  }
  draw(ctx, cam, night) {
    for (const wolf of this.list) {
      const sx = wolf.x - cam.x;
      const sy = wolf.y - cam.y;
      if (sx < -50 || sx > cam.w + 50 || sy < -50 || sy > cam.h + 50) continue;
      // Shadow.
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 10, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Body: a low grey shape with a snout and tail.
      ctx.fillStyle = "#4a4a55";
      ctx.beginPath();
      ctx.ellipse(sx, sy, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy - 2);
      ctx.lineTo(sx - 30, sy - 8);
      ctx.lineTo(sx - 28, sy + 2);
      ctx.closePath();
      ctx.fill();
      // Head, ears, snout.
      ctx.beginPath();
      ctx.arc(sx + 18, sy - 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy - 11);
      ctx.lineTo(sx + 15, sy - 18);
      ctx.lineTo(sx + 18, sy - 11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 26, sy - 4);
      ctx.lineTo(sx + 30, sy - 1);
      ctx.lineTo(sx + 26, sy + 1);
      ctx.closePath();
      ctx.fill();
      // Eyes: two red dots that glow in the dark — the first thing the
      // player sees of a wolf at night.
      ctx.fillStyle = night ? "#ff5346" : "#c0392b";
      ctx.beginPath();
      ctx.arc(sx + 20, sy - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 15, sy - 6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      if (night) {
        ctx.fillStyle = "rgba(255, 83, 70, 0.25)";
        ctx.beginPath();
        ctx.arc(sx + 20, sy - 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(sx + 15, sy - 6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
