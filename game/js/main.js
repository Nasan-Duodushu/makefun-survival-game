// Emberfall Vale — bootstrap: canvas, input, the fixed-step loop, and the
// `?seed=` / `?shot=` hooks. The canvas is 1280x800 internally and scales
// to the window; `window.__shotReady` tells the screenshot script the
// staged scene has been drawn twice and is safe to capture.

import { VIEW_H, VIEW_W } from "./config.js";
import { Game } from "./game.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get("seed") ?? "1", 10) || 1;
const shot = params.get("shot");

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");

function fitCanvas() {
  const scale = Math.min(
    window.innerWidth / VIEW_W,
    window.innerHeight / VIEW_H,
  );
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

const game = new Game(seed);
window.__game = game;

function announce() {
  const phase = game.dayNight.phaseName();
  status.textContent =
    game.screen === "title"
      ? "Emberfall Vale. Press Enter to begin."
      : game.screen === "over"
        ? `Game over. You survived ${game.dayNight.day - 1} days. Press R to try again.`
        : `${game.dayNight.label()}. Health ${Math.ceil(game.health)}, hunger ${Math.ceil(game.hunger)}.`;
}

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const code = event.code;
  if (code === "Enter") {
    if (game.screen === "title") game.start();
    return;
  }
  if (code === "KeyR" && game.screen === "over") {
    game.restart();
    announce();
    return;
  }
  if (code === "KeyP" || code === "Escape") {
    if (game.screen === "playing") game.screen = "paused";
    else if (game.screen === "paused") game.screen = "playing";
    announce();
    return;
  }
  if (code === "KeyM") {
    game.sfx.muted = !game.sfx.muted;
    return;
  }
  if (game.screen !== "playing") return;
  if (code === "Digit1") game.craft("campfire");
  else if (code === "Digit2") game.craft("torch");
  else if (code === "Digit3") game.craft("wall");
  else if (code === "Digit4") game.craft("stew");
  else if (code === "KeyQ") game.eatBerry();
  else if (code === "Digit5") game.eatStew();
  else game.keys.add(code);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
    event.preventDefault();
  }
});

window.addEventListener("keyup", (event) => {
  game.keys.delete(event.code);
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const sx = ((event.clientX - rect.left) / rect.width) * VIEW_W;
  const sy = ((event.clientY - rect.top) / rect.height) * VIEW_H;
  return { x: sx + game.cam.x, y: sy + game.cam.y };
}

canvas.addEventListener("mousedown", (event) => {
  if (game.screen === "title") {
    game.start();
    announce();
    return;
  }
  if (game.screen !== "playing") return;
  game.sfx.ensure();
  game.mouseHeld = true;
  const point = canvasPoint(event);
  const node = game.world.nearestNode(point.x, point.y, 90);
  if (node && Math.hypot(node.x - game.player.x, node.y - game.player.y) < 90) {
    game.gatherer.start(node);
  } else {
    game.player.moveToward(point.x, point.y);
  }
});

window.addEventListener("mouseup", () => {
  game.mouseHeld = false;
  if (game.gatherer.node && !game.keys.has("KeyE")) game.gatherer.cancel();
});

// Stage a screenshot scene before the first frame, then raise the flag
// the screenshot script waits on.
let framesDrawn = 0;
if (shot) {
  stageShot(game, shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  game.draw(ctx);
  framesDrawn += 1;
  if (shot && framesDrawn === 3) window.__shotReady = true;
  if (framesDrawn % 120 === 0) announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
