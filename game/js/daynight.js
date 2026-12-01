// Emberfall Vale — the day/night cycle. One number, `t` (0..1 across a
// day), drives everything: the sun arc, the dusk orange, the night dark,
// and the dawn fog. Hunger drains faster at night, and wolves only hunt
// once dusk falls, so the clock itself is the game's difficulty curve.

import { DAY_LENGTH_S, DAY_PHASES } from "./config.js";

export class DayNight {
  constructor() {
    this.t = 0.08; // start mid-morning: the player gets a full first day
    this.day = 1;
  }

  update(dt) {
    this.t += dt / DAY_LENGTH_S;
    if (this.t >= 1) {
      this.t -= 1;
      this.day += 1;
    }
  }

  phase() {
    for (const p of DAY_PHASES) {
      if (this.t >= p.from && this.t < p.to) return p;
    }
    return DAY_PHASES[0];
  }

  phaseName() {
    return this.phase().name;
  }

  isNight() {
    return this.phaseName() === "night";
  }

  isDusk() {
    return this.phaseName() === "dusk";
  }

  // 1.0 at noon, ~0.2 at midnight: the lighting overlay's darkness.
  lightLevel() {
    return this.phase().light;
  }

  // Where the sun or moon sits on its arc, for the sky dial.
  sunAngle() {
    return Math.PI * (1 - this.t);
  }

  // The sky tint the world is drawn under: warm at dusk, cold at night.
  skyTint() {
    const name = this.phaseName();
    if (name === "dusk") return "rgba(255, 122, 40, 0.16)";
    if (name === "night") return "rgba(20, 30, 90, 0.20)";
    if (name === "dawn") return "rgba(255, 200, 150, 0.10)";
    return "rgba(255, 255, 255, 0)";
  }

  // Clock text for the HUD dial: Day 2 — Dusk, and so on.
  label() {
    const hours = Math.floor(this.t * 24);
    const minutes = Math.floor((this.t * 24 - hours) * 60);
    const hh = String(hours).padStart(2, "0");
    const mm = String(minutes).padStart(2, "0");
    return `Day ${this.day} · ${this.phaseName()} ${hh}:${mm}`;
  }
}
