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
  }

  update(dt, input, bounds) {
    const direction = input.getDirection();
    const length = Math.hypot(direction.x, direction.y) || 1;
    this.moveX = direction.x / length;
    this.moveY = direction.y / length;
    this.x += this.moveX * this.speed * dt;
    this.y += this.moveY * this.speed * dt;
    this.x = Math.max(0, Math.min(bounds.width - this.width, this.x));
    this.y = Math.max(0, Math.min(bounds.height - this.height, this.y));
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
