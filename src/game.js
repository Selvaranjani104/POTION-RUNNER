import { Player } from "./entities.js";
import { LEVELS, LevelManager } from "./levels.js";
import { CollisionSystem, ScoreManager } from "./systems.js";
import { RenderingSystem } from "./rendering.js";

export const GameState = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  GAME_OVER: "game_over",
  VICTORY: "victory",
});

export class Game {
  constructor({ canvas, input, overlay, pauseButton }) {
    this.renderer = new RenderingSystem(canvas);
    this.input = input;
    this.overlay = overlay;
    this.pauseButton = pauseButton;
    this.player = new Player(60, 250);
    this.levels = new LevelManager(this.player);
    this.score = new ScoreManager();
    this.state = GameState.MENU;
    this.levelTransitionTimer = 0;
  }

  start(levelIndex = 0) {
    this.score.reset();
    const selectedLevel = Number.isInteger(levelIndex) ? levelIndex : 0;
    this.levels.index = Math.max(0, Math.min(LEVELS.length - 1, selectedLevel));
    this.loadLevel();
    this.state = GameState.PLAYING;
    this.pauseButton.innerHTML = '<span aria-hidden="true">Ⅱ</span><span>Pause</span>';
  }

  returnToMenu() {
    this.state = GameState.MENU;
  }

  loadLevel() {
    this.levels.load(this.levels.index);
    this.score.beginLevel();
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.state = GameState.PAUSED;
      this.pauseButton.innerHTML = '<span aria-hidden="true">▶</span><span>Resume</span>';
    } else if (this.state === GameState.PAUSED) {
      this.state = GameState.PLAYING;
      this.pauseButton.innerHTML = '<span aria-hidden="true">Ⅱ</span><span>Pause</span>';
    }
  }

  loseLife() {
    this.state = GameState.GAME_OVER;
    this.player.isMoving = false;
    this.player.moveX = 0;
    this.player.moveY = 0;
  }

  update(dt) {
    if (this.state === GameState.PLAYING || this.state === GameState.LEVEL_COMPLETE) {
      this.player.updateAnimation(dt);
    }
    if (this.state === GameState.PLAYING) {
      this.player.update(dt, this.input, {
        width: this.renderer.logicalWidth,
        height: this.renderer.logicalHeight,
      });
      CollisionSystem.resolveWalls(this.player, this.levels.walls);

      for (const enemy of this.levels.enemies) {
        enemy.update(dt);
        if (CollisionSystem.intersects(this.player, enemy)) {
          this.loseLife();
        }
      }

      for (const potion of this.levels.potions) {
        if (potion.active && CollisionSystem.intersects(this.player, potion)) {
          potion.active = false;
          this.player.collectPotion();
          this.score.collectPotion();
        }
      }

      if (this.levels.complete && CollisionSystem.intersects(this.player, this.levels.portal)) {
        this.score.enterPortal();
        this.player.beginDelivery(this.levels.portal);
        this.state = GameState.LEVEL_COMPLETE;
        this.levelTransitionTimer = 1.2;
      }
    } else if (this.state === GameState.LEVEL_COMPLETE) {
      this.levelTransitionTimer -= dt;
      if (this.levelTransitionTimer <= 0) {
        if (this.levels.finished) {
          this.state = GameState.VICTORY;
        } else {
          this.levels.index += 1;
          this.loadLevel();
          this.state = GameState.PLAYING;
        }
      }
    }
  }

  render() {
    const level = this.levels.current;
    this.renderer.clear(level.accent);
    this.renderer.drawGrid();

    for (const wall of this.levels.walls) this.renderer.drawWall(wall);
    for (const enemy of this.levels.enemies) this.renderer.drawEnemy(enemy);
    for (const potion of this.levels.potions) this.renderer.drawPotion(potion);
    this.renderer.drawPortal(this.levels.portal, this.levels.complete);
    this.renderer.drawPlayer(this.player);

    const remaining = this.levels.potions.filter((potion) => potion.active).length;
    this.renderer.drawHud(this.levels.index, level.name, this.score.score, remaining, this.levels.complete);

    if (this.state === GameState.PAUSED) this.drawCenteredMessage("Paused", "Press P or Resume to continue");
    if (this.state === GameState.GAME_OVER) this.drawCenteredMessage("Caught!", "Press R to restart");
    if (this.state === GameState.LEVEL_COMPLETE) this.drawCenteredMessage("Level Complete!", `Score: ${this.score.score}`);
    if (this.state === GameState.VICTORY) this.drawCenteredMessage("Potion Master!", `Final score: ${this.score.score}`);
  }

  drawCenteredMessage(title, subtitle) {
    const context = this.renderer.context;
    const width = this.renderer.logicalWidth;
    const height = this.renderer.logicalHeight;
    context.fillStyle = "rgba(9, 6, 23, 0.82)";
    context.fillRect(0, 64, width, height - 64);
    context.textAlign = "center";
    context.fillStyle = "rgba(247, 241, 221, 0.98)";
    context.font = "700 42px Georgia, 'Times New Roman', serif";
    context.fillText(title, width / 2, height / 2 - 4);
    context.fillStyle = "#a68cff";
    context.fillRect(width / 2 - 38, height / 2 + 18, 76, 2);
    context.fillStyle = "#bbb5cf";
    context.font = "700 17px Inter, system-ui, sans-serif";
    context.fillText(subtitle, width / 2, height / 2 + 58);
    context.textAlign = "left";
  }
}
