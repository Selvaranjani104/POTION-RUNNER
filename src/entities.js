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
    this.carriedPotions = [];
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
    this.carriedPotions = [];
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

  collectPotion(potion) {
    if (!potion.pickUp()) return false;
    this.carriedPotions.push(potion);
    return true;
  }

  dropPotions() {
    const potions = this.carriedPotions;
    this.carriedPotions = [];
    return potions;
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
    this.elapsed = 0;
  }

  update(dt) {
    this.elapsed += dt;
    const displacement = Math.sin(this.elapsed * this.speed / 60 + this.phase) * this.range;
    if (this.axis === "x") {
      this.x = this.startX + displacement;
    } else {
      this.y = this.startY + displacement;
    }
  }
}

export class Potion extends RectObject {
  constructor(x, y, type = "moonwell") {
    super({ x, y, width: 26, height: 32, kind: "potion" });
    this.type = type;
    this.state = PotionState.AVAILABLE;
    this.stability = 1;
    this.hasBeenCollected = false;
    this.animationTime = Math.random() * Math.PI * 2;
    this.velocityX = 0;
    this.velocityY = 0;
    this.dropAge = 0;
    this.deliveryAge = 0;
  }

  get canPickup() {
    return this.state === PotionState.AVAILABLE || this.state === PotionState.STABLE;
  }

  pickUp() {
    if (!this.canPickup) return false;
    this.state = PotionState.CARRIED;
    this.active = false;
    this.hasBeenCollected = true;
    return true;
  }

  drop(centerX, centerY, velocityX, velocityY) {
    this.x = centerX - this.width / 2;
    this.y = centerY - this.height / 2;
    this.state = PotionState.DROPPED;
    this.active = true;
    this.stability = 0;
    this.dropAge = 0;
    this.velocityX = velocityX;
    this.velocityY = velocityY;
  }

  beginDelivery(startX, startY, target, delay = 0) {
    this.x = startX - this.width / 2;
    this.y = startY - this.height / 2;
    this.state = PotionState.DELIVERING;
    this.active = false;
    this.deliveryStartX = this.x;
    this.deliveryStartY = this.y;
    this.deliveryTargetX = target.centerX - this.width / 2;
    this.deliveryTargetY = target.centerY - this.height / 2;
    this.deliveryAge = -delay;
  }

  update(dt, bounds) {
    this.animationTime += dt;
    if (this.state === PotionState.DROPPED) {
      this.dropAge += dt;
      this.velocityY += 600 * dt;
      this.velocityX *= Math.max(0, 1 - dt * 1.8);
      this.x += this.velocityX * dt;
      this.y += this.velocityY * dt;

      const floor = bounds.height - this.height - 8;
      if (this.y >= floor) {
        this.y = floor;
        if (Math.abs(this.velocityY) > 85 && this.dropAge < 0.8) {
          this.velocityY *= -0.28;
        } else {
          this.velocityY = 0;
        }
      }

      if (this.x < 0 || this.x > bounds.width - this.width) {
        this.x = Math.max(0, Math.min(bounds.width - this.width, this.x));
        this.velocityX *= -0.35;
      }

      const grounded = this.y >= floor && this.velocityY === 0;
      this.stability = grounded
        ? Math.min(this.stability + dt / 0.35, 1)
        : Math.max(this.stability - dt * 2, 0);
      if (this.stability >= 1) {
        this.state = PotionState.STABLE;
        this.velocityX = 0;
        this.velocityY = 0;
      }
    } else if (this.state === PotionState.DELIVERING) {
      this.deliveryAge += dt;
      const progress = Math.max(0, Math.min(this.deliveryAge / 0.72, 1));
      const eased = 1 - (1 - progress) ** 3;
      this.x = this.deliveryStartX + (this.deliveryTargetX - this.deliveryStartX) * eased;
      this.y = this.deliveryStartY + (this.deliveryTargetY - this.deliveryStartY) * eased
        - Math.sin(progress * Math.PI) * 32;
      if (progress === 1) {
        this.state = PotionState.DELIVERED;
      }
    }
  }
}

export const PotionState = Object.freeze({
  AVAILABLE: "available",
  CARRIED: "carried",
  DROPPED: "dropped",
  STABLE: "stable",
  DELIVERING: "delivering",
  DELIVERED: "delivered",
});

export const POTION_TYPES = Object.freeze({
  moonwell: { name: "Moonwell", liquid: "#66d9e8", stopper: "#f0df9b", highlight: "#c5fbff", form: "round" },
  ember: { name: "Ember", liquid: "#ff845d", stopper: "#f5cf7a", highlight: "#ffd0a1", form: "flask" },
  verdant: { name: "Verdant", liquid: "#83d66e", stopper: "#e5dc9a", highlight: "#d7ffc0", form: "square" },
  starlight: { name: "Starlight", liquid: "#9b78ff", stopper: "#f1df8a", highlight: "#e4d7ff", form: "tall" },
  rose: { name: "Rose", liquid: "#ed75b1", stopper: "#f3d8a4", highlight: "#ffd1e7", form: "round" },
});

export class Portal extends RectObject {
  constructor(x, y) {
    super({ x, y, width: 44, height: 54, kind: "portal" });
  }
}
