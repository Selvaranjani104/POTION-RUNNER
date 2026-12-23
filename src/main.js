import { Game, GameState } from "./game.js";
import { LEVELS } from "./levels.js";
import { InputManager } from "./systems.js";
import { AudioManager } from "./audio.js";

const canvas = document.querySelector("#game-canvas");
const overlay = document.querySelector("#start-screen");
const pauseButton = document.querySelector("#pause-button");
const dropButton = document.querySelector("#drop-button");
const mainMenuButton = document.querySelector("#main-menu-button");
const levelList = document.querySelector("#level-list");
const UNLOCKED_STORAGE_KEY = "potion-runner-unlocked";

function loadUnlockedLevel() {
  try {
    const saved = Number(localStorage.getItem(UNLOCKED_STORAGE_KEY));
    if (Number.isInteger(saved) && saved >= 0) {
      return Math.min(LEVELS.length - 1, saved);
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 0;
}

let unlockedLevel = loadUnlockedLevel();

function unlockLevel(index) {
  const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
  if (clamped > unlockedLevel) {
    unlockedLevel = clamped;
    try {
      localStorage.setItem(UNLOCKED_STORAGE_KEY, String(unlockedLevel));
    } catch {
      // Ignore storage errors in restricted environments.
    }
    renderLevelList();
  }
}

const input = new InputManager();
const audio = new AudioManager();
const game = new Game({
  canvas,
  input,
  overlay,
  pauseButton,
  dropButton,
  audio,
  onLevelUnlocked: unlockLevel,
});

game.levels.load(0);
game.render();

function setMenuVisibility(isVisible) {
  overlay.classList.toggle("hidden", !isVisible);
  document.body.classList.toggle("in-menu", isVisible);
  pauseButton.hidden = isVisible;
  mainMenuButton.hidden = isVisible;
}

function renderLevelList() {
  levelList.innerHTML = "";
  for (const [index, level] of LEVELS.entries()) {
    const isLocked = index > unlockedLevel;
    const button = document.createElement("button");
    button.className = "level-option";
    button.type = "button";
    button.dataset.levelIndex = String(index);
    button.disabled = isLocked;
    const numLabel = String(index + 1).padStart(2, "0");
    button.innerHTML = `<span class="level-number">${numLabel}</span><span class="level-name">${level.name}</span><span class="level-arrow" aria-hidden="true">${isLocked ? "🔒" : "→"}</span>`;
    levelList.append(button);
  }
}

function showMenu(view = "main") {
  input.clear();
  game.returnToMenu();
  if (view === "levels") renderLevelList();
  setMenuVisibility(true);
  for (const section of document.querySelectorAll("[data-menu-view]")) {
    section.hidden = section.dataset.menuView !== view;
  }
  const activeSection = document.querySelector(`[data-menu-view="${view}"]`);
  activeSection?.querySelector("button")?.focus({ preventScroll: true });
}

function startGame(levelIndex = 0) {
  input.clear();
  game.start(levelIndex);
  setMenuVisibility(false);
}

renderLevelList();
showMenu();

document.querySelector("#play-button").addEventListener("click", () => startGame());
document.querySelector("#guide-play-button").addEventListener("click", () => startGame());
document.querySelector("#about-play-button").addEventListener("click", () => startGame());

levelList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-level-index]");
  if (button) startGame(Number(button.dataset.levelIndex));
});

for (const button of document.querySelectorAll("[data-open-view]")) {
  button.addEventListener("click", () => showMenu(button.dataset.openView));
}

for (const button of document.querySelectorAll("[data-menu-back]")) {
  button.addEventListener("click", () => showMenu());
}

pauseButton.addEventListener("click", () => game.togglePause());
mainMenuButton.addEventListener("click", () => showMenu());
dropButton.addEventListener("click", () => game.dropPotions());

document.querySelector("#touch-setting").addEventListener("change", (event) => {
  document.querySelector(".touch-controls").classList.toggle("always-visible", event.target.checked);
});

document.querySelector("#motion-setting").addEventListener("change", (event) => {
  document.body.classList.toggle("reduced-motion", event.target.checked);
});

const muteSetting = document.querySelector("#mute-setting");
const volumeSetting = document.querySelector("#volume-setting");
if (muteSetting) {
  muteSetting.checked = audio.muted;
  muteSetting.addEventListener("change", (event) => {
    audio.setMuted(event.target.checked);
    audio.playButton();
  });
}
if (volumeSetting) {
  volumeSetting.value = String(Math.round(audio.volume * 100));
  volumeSetting.addEventListener("input", (event) => {
    audio.setVolume(Number(event.target.value) / 100);
  });
}

document.addEventListener("click", (event) => {
  if (event.target.closest("button")) {
    audio.ensureContext();
    audio.startMusic();
    audio.playButton();
  }
});

for (const button of document.querySelectorAll("[data-control]")) {
  const code = button.dataset.control;
  const press = (event) => {
    event.preventDefault();
    input.press(code, event.pointerId);
    if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
  };
  const release = (event) => {
    event.preventDefault();
    input.release(code, event.pointerId);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

window.addEventListener("pointerup", (event) => input.releasePointer(event.pointerId));
window.addEventListener("pointercancel", (event) => input.releasePointer(event.pointerId));

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "KeyP") game.togglePause();
  if (event.code === "KeyQ") game.dropPotions();
  if (event.code === "Escape" && game.state !== GameState.MENU) showMenu();
  if (event.code === "KeyR") {
    if (game.state === GameState.GAME_OVER) {
      game.restartLevel();
    } else if (game.state === GameState.VICTORY) {
      showMenu();
    }
  }
});

const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05;
let accumulator = 0;
let previousTime = performance.now();

function frame(currentTime) {
  const frameDt = Math.min(Math.max(0, (currentTime - previousTime) / 1000), MAX_FRAME_DT);
  previousTime = currentTime;
  accumulator += frameDt;

  while (accumulator >= FIXED_DT) {
    game.update(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
