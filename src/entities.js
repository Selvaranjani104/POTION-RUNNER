export class RectObject {
  constructor({ x, y, width, height, kind = "object" }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.kind = kind;
    this.active = true;
  }

  get centerX() {
    return this.x + this.width / 2;
  }

  get centerY() {
    return this.y + this.height / 2;
  }
}

export class Player extends RectObject {
  constructor(x, y) {
    super({ x, y, width: 34, height: 34, kind: "player" });
    this.speed = 220;
    this.moveX = 0;
    this.moveY = 0;
    this.facing = "down";
    this.isMoving = false;
    this.animationTime = 0;
    this.carriedPotions = 0;
    this.deliveryTime = null;
  }

  resetForLevel(x, y) {
    this.x = x;
    this.y = y;
    this.moveX = 0;
    this.moveY = 0;
    this.facing = "down";
    this.isMoving = false;
    this.animationTime = 0;
    this.carriedPotions = 0;
    this.deliveryTime = null;
  }

  updateAnimation(dt) {
    this.animationTime += dt;
    if (this.deliveryTime !== null) {
      this.deliveryTime += dt;
    }
  }

  update(dt, input, bounds) {
    const direction = input.getDirection();
    const length = Math.hypot(direction.x, direction.y);
    this.isMoving = length > 0;

    if (this.isMoving) {
      this.moveX = direction.x / length;
      this.moveY = direction.y / length;
      if (Math.abs(direction.x) > Math.abs(direction.y)) {
        this.facing = direction.x > 0 ? "right" : "left";
      } else {
        this.facing = direction.y > 0 ? "down" : "up";
      }
    } else {
      this.moveX = 0;
      this.moveY = 0;
    }

    this.x += this.moveX * this.speed * dt;
    this.y += this.moveY * this.speed * dt;
    this.x = Math.max(0, Math.min(bounds.width - this.width, this.x));
    this.y = Math.max(0, Math.min(bounds.height - this.height, this.y));
  }

  collectPotion() {
    this.carriedPotions += 1;
  }

  beginDelivery(target) {
    const dx = target.centerX - this.centerX;
    const dy = target.centerY - this.centerY;
    this.facing = Math.abs(dx) > Math.abs(dy)
      ? dx > 0 ? "right" : "left"
      : dy > 0 ? "down" : "up";
    this.isMoving = false;
    this.moveX = 0;
    this.moveY = 0;
    this.deliveryTime = 0;
  }
}

export class Enemy extends RectObject {
  constructor({ x, y, width = 32, height = 32, axis = "x", range = 120, speed = 90 }) {
    super({ x, y, width, height, kind: "enemy" });
    this.startX = x;
    this.startY = y;
    this.axis = axis;
    this.range = range;
    this.speed = speed;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt) {
    const displacement = Math.sin(performance.now() / 1000 * this.speed / 60 + this.phase) * this.range;
    if (this.axis === "x") {
      this.x = this.startX + displacement;
    } else {
      this.y = this.startY + displacement;
    }
  }
}

export class Potion extends RectObject {
  constructor(x, y) {
    super({ x, y, width: 24, height: 30, kind: "potion" });
  }
}

export class Portal extends RectObject {
  constructor(x, y) {
    super({ x, y, width: 44, height: 54, kind: "portal" });
  }
}
