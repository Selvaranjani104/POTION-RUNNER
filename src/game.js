import { Player, PotionState } from "./entities.js";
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
  constructor({ canvas, input, overlay, pauseButton, dropButton, audio = null, onLevelUnlocked = null }) {
    this.renderer = new RenderingSystem(canvas);
    this.input = input;
    this.overlay = overlay;
    this.pauseButton = pauseButton;
    this.dropButton = dropButton;
    this.audio = audio;
    this.onLevelUnlocked = onLevelUnlocked;
    this.player = new Player(60, 250);
    this.levels = new LevelManager(this.player);
    this.score = new ScoreManager();
    this.state = GameState.MENU;
    this.levelTransitionTimer = 0;
    this.dropNoticeTimer = 0;
    this.dropNotice = "";
    this.lastDeliveredCount = 0;
    this.trainingMoved = false;
    this.timeRemaining = null;
    this.gameOverReason = "Caught!";
    this.carriedStability = 1;
    this.jostleCooldown = 0;
    this.particles = [];
    this.fadeAlpha = 0;
    this.deliveryRingAge = 0;
  }

  start(levelIndex = 0) {
    this.score.reset();
    this.dropNoticeTimer = 0;
    this.dropNotice = "";
    this.lastDeliveredCount = 0;
    const selectedLevel = Number.isInteger(levelIndex) ? levelIndex : 0;
    this.levels.index = Math.max(0, Math.min(LEVELS.length - 1, selectedLevel));
    this.loadLevel();
    this.state = GameState.PLAYING;
    this.pauseButton.innerHTML = '<span aria-hidden="true">Ⅱ</span><span>Pause</span>';
  }

  returnToMenu() {
    this.state = GameState.MENU;
  }

  restartLevel() {
    this.dropNoticeTimer = 0;
    this.dropNotice = "";
    this.lastDeliveredCount = 0;
    this.score.restartLevelAttempt();
    this.loadLevel();
    this.state = GameState.PLAYING;
    this.pauseButton.innerHTML = '<span aria-hidden="true">Ⅱ</span><span>Pause</span>';
  }

  loadLevel() {
    this.levels.load(this.levels.index);
    this.score.beginLevel(this.levels.index);
    this.trainingMoved = false;
    this.timeRemaining = this.levels.current.timeLimit ?? null;
    this.gameOverReason = "Caught!";
    this.carriedStability = 1;
    this.jostleCooldown = 0;
    this.particles = [];
    this.fadeAlpha = 1;
    this.deliveryRingAge = 0;
  }

  spawnParticles(x, y, color, count = 10, speed = 90) {
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= 80) this.particles.shift();
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const mag = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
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

  loseLife(reason = "Caught!") {
    this.state = GameState.GAME_OVER;
    this.gameOverReason = reason;
    this.player.stop();
    this.audio?.playGameOver();
  }

  dropPotions() {
    if (this.state !== GameState.PLAYING || this.player.carriedPotions.length === 0) return false;

    const potions = this.player.dropPotions();
    this.score.registerDrop();
    this.dropNotice = `Dropped ${potions.length} potion${potions.length === 1 ? "" : "s"} — let them settle, then collect again`;
    this.dropNoticeTimer = 2.2;
    potions.forEach((potion, index) => {
      const angle = -Math.PI / 2 + index * (Math.PI * 2 / potions.length);
      potion.drop(
        this.player.centerX,
        this.player.centerY,
        Math.cos(angle) * 125,
        Math.sin(angle) * 125 - 25,
      );
    });
    return true;
  }

  update(dt) {
    if (this.state === GameState.PLAYING || this.state === GameState.LEVEL_COMPLETE || this.state === GameState.VICTORY) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - dt * 2.2);
      for (let i = this.particles.length - 1; i >= 0; i -= 1) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
    if (this.state === GameState.VICTORY && Math.random() < dt * 8) {
      const colors = ["#f1df8a", "#a68cff", "#72d9ae", "#ff845d"];
      this.spawnParticles(
        120 + Math.random() * (this.renderer.logicalWidth - 240),
        120 + Math.random() * (this.renderer.logicalHeight - 200),
        colors[Math.floor(Math.random() * colors.length)],
        4,
        75,
      );
    }
    if (this.state === GameState.PLAYING || this.state === GameState.LEVEL_COMPLETE) {
      this.player.updateAnimation(dt);
      const stabilityTime = this.levels.current.stabilityTime ?? 0.35;
      for (const potion of this.levels.potions) {
        potion.update(dt, {
          width: this.renderer.logicalWidth,
          height: this.renderer.logicalHeight,
        }, stabilityTime);
      }
    }
    if (this.state === GameState.PLAYING) {
      if (this.timeRemaining !== null) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining === 0) {
          this.loseLife("Time's Up!");
          return;
        }
      }
      this.dropNoticeTimer = Math.max(0, this.dropNoticeTimer - dt);
      this.jostleCooldown = Math.max(0, this.jostleCooldown - dt);
      const bounds = {
        width: this.renderer.logicalWidth,
        height: this.renderer.logicalHeight,
      };
      this.player.updateVelocity(dt, this.input);
      if (this.player.isMoving) this.trainingMoved = true;
      const preVx = this.player.velocityX;
      const preVy = this.player.velocityY;
      CollisionSystem.moveAndResolve(this.player, dt, this.levels.walls, bounds);

      // Carried potion stability system
      if (this.player.carriedPotions.length > 0) {
        const jostled = (Math.abs(preVx) > 60 && this.player.velocityX === 0)
          || (Math.abs(preVy) > 60 && this.player.velocityY === 0);
        if (jostled && this.jostleCooldown === 0) {
          this.carriedStability = Math.max(0, this.carriedStability - 0.12);
          this.jostleCooldown = 0.28;
          this.audio?.playCollision();
        }
        const drainRate = this.levels.current.stabilityDrain ?? 0.045;
        if (this.player.isMoving) {
          this.carriedStability = Math.max(0, this.carriedStability - drainRate * dt);
        } else {
          this.carriedStability = Math.min(1, this.carriedStability + 0.35 * dt);
        }

        if (this.carriedStability <= 0) {
          this.dropPotions();
          this.carriedStability = 1;
          this.dropNotice = "Potions destabilized! Let them settle, then recollect.";
          this.dropNoticeTimer = 2.6;
        } else if (this.carriedStability < 0.3 && this.dropNoticeTimer === 0) {
          this.dropNotice = "Low stability! Pause briefly to steady your potions";
          this.dropNoticeTimer = 0.9;
        }
      } else {
        this.carriedStability = 1;
      }

      for (const enemy of this.levels.enemies) {
        enemy.update(dt);
        if (CollisionSystem.hitsHazard(this.player, enemy)) {
          this.loseLife();
          break;
        }
      }

      if (this.state === GameState.PLAYING) {
        this.levels.potions.forEach((potion, index) => {
          if (CollisionSystem.canCollectPotion(this.player, potion)) {
            if (!this.player.canCarryMore) {
              this.dropNotice = `Carry limit reached (${this.player.maxCarry}) — drop potions to pick up more`;
              this.dropNoticeTimer = 1.5;
              return;
            }
            const firstPickup = !potion.hasBeenCollected;
            if (this.player.collectPotion(potion) && firstPickup) {
              this.score.collectPotion(index);
              this.audio?.playPickup();
              this.spawnParticles(potion.centerX, potion.centerY, "#f1df8a", 10, 95);
            }
          }
        });

        if (this.levels.complete && CollisionSystem.isInDeliveryZone(this.player, this.levels.portal)) {
          this.lastDeliveredCount = this.player.carriedPotions.length;
          this.score.enterPortal({
            levelIndex: this.levels.index,
            deliveredCount: this.lastDeliveredCount,
            timeRemaining: this.timeRemaining,
            stability: this.carriedStability,
            isTraining: Boolean(this.levels.current.isTraining),
            isFinale: Boolean(this.levels.current.isFinale),
          });
          this.player.carriedPotions.forEach((potion, index) => {
            const offset = (index - (this.lastDeliveredCount - 1) / 2) * 9;
            potion.beginDelivery(
              this.player.centerX + offset,
              this.player.centerY - 5,
              this.levels.portal,
              index * 0.045,
            );
          });
          this.player.beginDelivery(this.levels.portal);
          this.deliveryRingAge = 0;
          this.spawnParticles(this.levels.portal.centerX, this.levels.portal.centerY, "#f1df8a", 18, 120);
          this.audio?.playDelivery();
          if (this.levels.finished) {
            this.audio?.playVictory();
          } else {
            this.audio?.playLevelComplete();
            this.onLevelUnlocked?.(this.levels.index + 1);
          }
          this.state = GameState.LEVEL_COMPLETE;
          this.levelTransitionTimer = 1.4;
        }
      }
    } else if (this.state === GameState.LEVEL_COMPLETE) {
      this.deliveryRingAge += dt;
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
    const levelIndex = this.levels.index;
    const time = this.player.animationTime;
    this.renderer.drawEnvironment(levelIndex, time);

    for (const potion of this.levels.potions) this.renderer.drawPotionStation(potion, levelIndex, time);
    for (const wall of this.levels.walls) this.renderer.drawWall(wall, levelIndex);
    for (const enemy of this.levels.enemies) this.renderer.drawEnemy(enemy);
    for (const potion of this.levels.potions) this.renderer.drawPotion(potion);
    this.renderer.drawPortal(this.levels.portal, this.levels.complete, levelIndex, time);
    this.renderer.drawPlayer(this.player);
    if (this.player.carriedPotions.length > 0 && this.carriedStability < 0.35) {
      this.renderer.drawStabilityWarning(this.player, this.carriedStability, time);
    }
    if (this.player.deliveryTime === null) this.renderer.drawCarriedPotions(this.player);

    // Draw delivery ripple ring & active magical particles
    const ctx = this.renderer.context;
    if (this.state === GameState.LEVEL_COMPLETE) {
      const progress = Math.min(1, this.deliveryRingAge / 1.1);
      ctx.save();
      ctx.strokeStyle = "#f1df8a";
      ctx.globalAlpha = 1 - progress;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.levels.portal.centerX, this.levels.portal.centerY, 18 + progress * 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (this.particles.length > 0) {
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (this.fadeAlpha > 0) {
      ctx.fillStyle = `rgba(9, 6, 23, ${this.fadeAlpha})`;
      ctx.fillRect(0, 0, this.renderer.logicalWidth, this.renderer.logicalHeight);
    }

    this.renderer.drawHud(
      this.levels.index,
      LEVELS.length,
      level.name,
      this.score.score,
      this.levels.remaining,
      this.player.carriedPotions.length,
      this.levels.complete,
      this.timeRemaining,
      this.player.carriedPotions.length > 0 ? this.carriedStability : null,
    );

    if (level.isTraining && this.state === GameState.PLAYING) {
      const tip = this.getTrainingTip();
      if (tip) this.renderer.drawNotice(tip);
    } else if (this.dropNoticeTimer > 0) {
      this.renderer.drawNotice(this.dropNotice);
    }

    if (this.dropButton) {
      this.dropButton.disabled = this.state !== GameState.PLAYING || this.player.carriedPotions.length === 0;
    }

    if (this.state === GameState.PAUSED) this.drawCenteredMessage("Paused", "Press P or Resume to continue");
    if (this.state === GameState.GAME_OVER) this.drawCenteredMessage(this.gameOverReason, "Press R to restart");
    if (this.state === GameState.LEVEL_COMPLETE) {
      const breakdown = this.score.lastBreakdown;
      const summary = breakdown
        ? `${this.lastDeliveredCount} delivered  •  Level +${breakdown.total} (Stability +${breakdown.stabilityBonus}, Time +${breakdown.timeBonus}, Accuracy +${breakdown.accuracy})`
        : `${this.lastDeliveredCount} potions secured`;
      this.drawCenteredMessage("Delivery Confirmed", summary);
    }
    if (this.state === GameState.VICTORY) this.drawCenteredMessage("Ultimate Potion Master!", `Final score: ${this.score.score}  •  Press R for Menu`);
  }

  getTrainingTip() {
    if (this.dropNoticeTimer > 0) return this.dropNotice;
    if (!this.trainingMoved) return "Tutorial: Use WASD or Arrow Keys to move";
    if (!this.levels.complete) {
      const total = this.levels.potions.length;
      const done = total - this.levels.remaining;
      if (done === 0) return "Objective: Walk over the glowing potion station to collect it";
      return `Objective: Collect potions (${done}/${total}) — watch the patrolling hazard`;
    }
    return "Objective: Enter the golden portal to deliver your potions (press Q to test dropping)";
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
