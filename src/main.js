import { Game, GameState } from "./game.js";
import { InputManager } from "./systems.js";

const canvas = document.querySelector("#game-canvas");
const overlay = document.querySelector("#start-screen");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const input = new InputManager();
const game = new Game({ canvas, input, overlay, pauseButton });

game.levels.load(0);
game.render();

startButton.addEventListener("click", () => {
  overlay.classList.add("hidden");
  game.start();
});

pauseButton.addEventListener("click", () => game.togglePause());

for (const button of document.querySelectorAll("[data-control]")) {
  const code = button.dataset.control;
  const press = (event) => {
    event.preventDefault();
    input.press(code);
  };
  const release = (event) => {
    event.preventDefault();
    input.release(code);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyP") game.togglePause();
  if (event.code === "KeyR" && (game.state === GameState.GAME_OVER || game.state === GameState.VICTORY)) {
    overlay.classList.remove("hidden");
    overlay.querySelector("h2").textContent = "Gather every potion";
    overlay.querySelector("button").textContent = "Start Run";
  }
});

let previousTime = performance.now();

function frame(currentTime) {
  const dt = Math.min((currentTime - previousTime) / 1000, 0.033);
  previousTime = currentTime;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
