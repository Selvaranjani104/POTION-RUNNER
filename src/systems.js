export class InputManager {
  constructor() {
    this.keys = new Set();
    window.addEventListener("keydown", (event) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) {
        event.preventDefault();
        this.keys.add(event.code);
      }
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
  }

  press(code) {
    this.keys.add(code);
  }

  release(code) {
    this.keys.delete(code);
  }

  getDirection() {
    return {
      x: (this.keys.has("ArrowRight") || this.keys.has("KeyD") ? 1 : 0)
        - (this.keys.has("ArrowLeft") || this.keys.has("KeyA") ? 1 : 0),
      y: (this.keys.has("ArrowDown") || this.keys.has("KeyS") ? 1 : 0)
        - (this.keys.has("ArrowUp") || this.keys.has("KeyW") ? 1 : 0),
    };
  }
}

export class CollisionSystem {
  static intersects(a, b) {
    return a.active !== false && b.active !== false
      && a.x < b.x + b.width && a.x + a.width > b.x
      && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  static resolveWalls(player, walls) {
    for (const wall of walls) {
      if (!this.intersects(player, wall)) continue;
      const overlapLeft = player.x + player.width - wall.x;
      const overlapRight = wall.x + wall.width - player.x;
      const overlapTop = player.y + player.height - wall.y;
      const overlapBottom = wall.y + wall.height - player.y;
      const minimum = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
      if (minimum === overlapLeft) player.x = wall.x - player.width;
      if (minimum === overlapRight) player.x = wall.x + wall.width;
      if (minimum === overlapTop) player.y = wall.y - player.height;
      if (minimum === overlapBottom) player.y = wall.y + wall.height;
    }
  }
}

export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.levelScore = 0;
  }

  collectPotion() {
    this.levelScore += 100;
    this.score += 100;
  }

  enterPortal() {
    this.levelScore += 250;
    this.score += 250;
  }

  beginLevel() {
    this.levelScore = 0;
  }
}
