export class InputManager {
  constructor() {
    this.keyboardKeys = new Set();
    this.pointerKeys = new Map();
    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) {
        event.preventDefault();
        this.keyboardKeys.add(event.code);
      }
    });
    window.addEventListener("keyup", (event) => this.keyboardKeys.delete(event.code));
    window.addEventListener("blur", () => this.clear());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.clear();
    });
  }

  press(code, pointerId = "direct") {
    this.pointerKeys.set(pointerId, code);
  }

  release(code, pointerId = "direct") {
    if (this.pointerKeys.get(pointerId) === code) {
      this.pointerKeys.delete(pointerId);
    }
  }

  releasePointer(pointerId) {
    this.pointerKeys.delete(pointerId);
  }

  clear() {
    this.keyboardKeys.clear();
    this.pointerKeys.clear();
  }

  isPressed(code) {
    if (this.keyboardKeys.has(code)) return true;
    for (const activeCode of this.pointerKeys.values()) {
      if (activeCode === code) return true;
    }
    return false;
  }

  getDirection() {
    return {
      x: (this.isPressed("ArrowRight") || this.isPressed("KeyD") ? 1 : 0)
        - (this.isPressed("ArrowLeft") || this.isPressed("KeyA") ? 1 : 0),
      y: (this.isPressed("ArrowDown") || this.isPressed("KeyS") ? 1 : 0)
        - (this.isPressed("ArrowUp") || this.isPressed("KeyW") ? 1 : 0),
    };
  }
}

export class CollisionSystem {
  static intersects(a, b) {
    if (!a || !b || a.active === false || b.active === false) return false;
    if (
      !Number.isFinite(a.x) || !Number.isFinite(a.y)
      || !Number.isFinite(b.x) || !Number.isFinite(b.y)
    ) {
      return false;
    }
    return a.x < b.x + b.width && a.x + a.width > b.x
      && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  static intersectsWithMargin(a, b, margin = 0) {
    if (!a || !b || a.active === false || b.active === false) return false;
    return a.x < b.x + b.width + margin
      && a.x + a.width > b.x - margin
      && a.y < b.y + b.height + margin
      && a.y + a.height > b.y - margin;
  }

  static canCollectPotion(player, potion) {
    if (!potion || !potion.canPickup) return false;
    return this.intersectsWithMargin(player, potion, 3);
  }

  static isInDeliveryZone(entity, portal) {
    return this.intersectsWithMargin(entity, portal, 2);
  }

  static hitsHazard(player, enemy) {
    // Inset slightly so grazing the empty corners of a triangular hazard feels fair.
    return this.intersectsWithMargin(player, enemy, -4);
  }

  static resolveWalls(player, walls) {
    // Run up to two passes to cleanly resolve corner overlaps against multiple walls.
    for (let pass = 0; pass < 2; pass += 1) {
      let resolvedAny = false;
      for (const wall of walls) {
        if (!this.intersects(player, wall)) continue;
        resolvedAny = true;
        const overlapLeft = player.x + player.width - wall.x;
        const overlapRight = wall.x + wall.width - player.x;
        const overlapTop = player.y + player.height - wall.y;
        const overlapBottom = wall.y + wall.height - player.y;
        const minimum = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
        if (minimum === overlapLeft) {
          player.x = wall.x - player.width;
          if (player.velocityX > 0) player.velocityX = 0;
        } else if (minimum === overlapRight) {
          player.x = wall.x + wall.width;
          if (player.velocityX < 0) player.velocityX = 0;
        } else if (minimum === overlapTop) {
          player.y = wall.y - player.height;
          if (player.velocityY > 0) player.velocityY = 0;
        } else if (minimum === overlapBottom) {
          player.y = wall.y + wall.height;
          if (player.velocityY < 0) player.velocityY = 0;
        }
      }
      if (!resolvedAny) break;
    }
  }

  static moveAndResolve(player, dt, walls, bounds) {
    // Axis-separated movement prevents corner snagging and keeps wall sliding stable.
    player.x += player.velocityX * dt;
    this.resolveWalls(player, walls);

    player.y += player.velocityY * dt;
    this.resolveWalls(player, walls);

    player.clampToBounds(bounds);
  }
}

export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.levelScore = 0;
    this.scoreAtLevelStart = 0;
    this.levelScores = new Map();
    this.currentLevelIndex = 0;
    this.awardedEvents = new Set();
    this.dropsInLevel = 0;
    this.lastBreakdown = null;
  }

  beginLevel(levelIndex = 0) {
    this.currentLevelIndex = levelIndex;
    this.scoreAtLevelStart = this.score;
    this.levelScore = 0;
    this.awardedEvents = new Set();
    this.dropsInLevel = 0;
    this.lastBreakdown = null;
  }

  restartLevelAttempt() {
    this.score = this.scoreAtLevelStart;
    this.levelScore = 0;
    this.awardedEvents = new Set();
    this.dropsInLevel = 0;
    this.lastBreakdown = null;
  }

  registerDrop() {
    this.dropsInLevel += 1;
  }

  collectPotion(potionId = null) {
    if (potionId !== null) {
      const key = `potion:${this.currentLevelIndex}:${potionId}`;
      if (this.awardedEvents.has(key)) return 0;
      this.awardedEvents.add(key);
    }
    const points = 100;
    this.levelScore += points;
    this.score += points;
    return points;
  }

  enterPortal({
    levelIndex = this.currentLevelIndex,
    deliveredCount = 0,
    timeRemaining = null,
    stability = 1,
    isTraining = false,
    isFinale = false,
  } = {}) {
    const key = `portal:${levelIndex}`;
    if (this.awardedEvents.has(key)) return this.lastBreakdown;
    this.awardedEvents.add(key);

    const delivery = deliveredCount * 100;
    const accuracyFactor = Math.max(0, 1 - this.dropsInLevel * 0.2);
    const accuracy = Math.round(accuracyFactor * 150);
    const timeBonus = timeRemaining !== null ? Math.round(Math.max(0, timeRemaining) * 5) : 0;
    const stabilityBonus = Math.round(Math.max(0, Math.min(1, stability)) * 100);
    const completionBonus = 250 + (isTraining ? 100 : 0) + (isFinale ? 500 : 0);

    const bonusTotal = delivery + accuracy + timeBonus + stabilityBonus + completionBonus;
    this.levelScore += bonusTotal;
    this.score += bonusTotal;

    this.lastBreakdown = {
      levelIndex,
      delivery,
      accuracy,
      timeBonus,
      stabilityBonus,
      completionBonus,
      total: this.levelScore,
    };

    const previous = this.levelScores.get(levelIndex);
    if (!previous || this.levelScore >= previous.total) {
      this.levelScores.set(levelIndex, { ...this.lastBreakdown });
    }
    return this.lastBreakdown;
  }

  getLevelScore(levelIndex) {
    return this.levelScores.get(levelIndex)?.total ?? 0;
  }
}
