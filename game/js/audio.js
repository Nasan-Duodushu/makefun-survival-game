// Emberfall Vale — procedural WebAudio sounds. No audio files: every
// sound is a few oscillators shaped in code. The context starts on the
// first user gesture (browsers block audio before one); M mutes.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  chop() {
    this.tone(180, 0.08, "square", 0.12, 90);
  }

  pickup() {
    this.tone(520, 0.09, "sine", 0.14, 780);
  }

  craft() {
    this.tone(330, 0.1, "triangle", 0.16);
    setTimeout(() => this.tone(495, 0.14, "triangle", 0.16), 90);
  }

  growl() {
    this.tone(70, 0.7, "sawtooth", 0.1, 55);
  }

  bite() {
    this.tone(140, 0.15, "sawtooth", 0.18, 60);
  }

  chime() {
    this.tone(660, 0.18, "sine", 0.12);
    setTimeout(() => this.tone(880, 0.24, "sine", 0.12), 140);
  }

  gameOver() {
    this.tone(220, 0.4, "triangle", 0.14, 110);
    setTimeout(() => this.tone(165, 0.6, "triangle", 0.14, 82), 300);
  }
}
