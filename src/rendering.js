export class RenderingSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.logicalWidth = 960;
    this.logicalHeight = 540;
    this.pixelRatio = 1;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.colors = {
      ink950: "#090617",
      ink900: "#100b24",
      ink800: "#17122f",
      ink700: "#28213f",
      parchment: "#f7f1dd",
      mist: "#bbb5cf",
      violet: "#7c5cff",
      violetLight: "#a68cff",
      gold: "#f1df8a",
      danger: "#ff7b91",
      success: "#72d9ae",
    };
  }

  resize() {
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(this.logicalWidth * this.pixelRatio);
    this.canvas.height = Math.round(this.logicalHeight * this.pixelRatio);
    this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    this.context.imageSmoothingEnabled = true;
    this.context.imageSmoothingQuality = "high";
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (this.logicalWidth / rect.width),
      y: (clientY - rect.top) * (this.logicalHeight / rect.height),
    };
  }

  clear(accent) {
    const gradient = this.context.createLinearGradient(0, 0, this.logicalWidth, this.logicalHeight);
    gradient.addColorStop(0, "#100a25");
    gradient.addColorStop(1, accent);
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
  }

  drawGrid() {
    this.context.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let x = 0; x < this.logicalWidth; x += 40) {
      this.context.fillRect(x, 0, 1, this.logicalHeight);
    }
    for (let y = 0; y < this.logicalHeight; y += 40) {
      this.context.fillRect(0, y, this.logicalWidth, 1);
    }
  }

  drawRect(object, color) {
    this.context.fillStyle = color;
    this.context.fillRect(object.x, object.y, object.width, object.height);
  }

  drawWall(wall) {
    this.context.fillStyle = this.colors.ink700;
    this.context.fillRect(wall.x, wall.y, wall.width, wall.height);
    this.context.strokeStyle = "rgba(166, 140, 255, 0.38)";
    this.context.strokeRect(wall.x + 2, wall.y + 2, wall.width - 4, wall.height - 4);
  }

  drawPlayer(player) {
    this.context.save();
    this.context.translate(player.centerX, player.centerY);
    this.context.fillStyle = this.colors.gold;
    this.context.beginPath();
    this.context.arc(0, 0, 17, 0, Math.PI * 2);
    this.context.fill();
    this.context.fillStyle = this.colors.ink700;
    this.context.beginPath();
    this.context.arc(0, 2, 10, 0, Math.PI * 2);
    this.context.fill();
    this.context.restore();
  }

  drawEnemy(enemy) {
    this.context.fillStyle = this.colors.danger;
    this.context.beginPath();
    this.context.moveTo(enemy.centerX, enemy.y);
    this.context.lineTo(enemy.x + enemy.width, enemy.y + enemy.height);
    this.context.lineTo(enemy.x, enemy.y + enemy.height);
    this.context.closePath();
    this.context.fill();
  }

  drawPotion(potion) {
    if (!potion.active) return;
    this.context.fillStyle = this.colors.violet;
    this.context.beginPath();
    this.context.moveTo(potion.centerX, potion.y);
    this.context.bezierCurveTo(potion.x + potion.width, potion.y + 8, potion.x + potion.width, potion.y + potion.height, potion.centerX, potion.y + potion.height);
    this.context.bezierCurveTo(potion.x, potion.y + potion.height, potion.x, potion.y + 8, potion.centerX, potion.y);
    this.context.fill();
    this.context.fillStyle = "#d9d1ff";
    this.context.fillRect(potion.centerX - 5, potion.y - 5, 10, 6);
  }

  drawPortal(portal, active) {
    this.context.save();
    this.context.translate(portal.centerX, portal.centerY);
    this.context.strokeStyle = active ? this.colors.gold : "#77708d";
    this.context.lineWidth = active ? 8 : 5;
    this.context.beginPath();
    this.context.ellipse(0, 0, 18, 25, 0, 0, Math.PI * 2);
    this.context.stroke();
    this.context.restore();
  }

  drawHud(levelIndex, levelName, score, potionCount, portalActive) {
    this.context.fillStyle = "rgba(9, 6, 23, 0.88)";
    this.context.fillRect(0, 0, this.logicalWidth, 68);
    this.context.strokeStyle = "rgba(166, 140, 255, 0.18)";
    this.context.beginPath();
    this.context.moveTo(24, 67);
    this.context.lineTo(this.logicalWidth - 24, 67);
    this.context.stroke();
    this.context.fillStyle = this.colors.parchment;
    this.context.font = "800 17px Inter, system-ui, sans-serif";
    this.context.fillText(`LEVEL ${levelIndex + 1}/5`, 24, 39);
    this.context.fillStyle = this.colors.violetLight;
    this.context.font = "700 16px Georgia, serif";
    this.context.fillText(levelName, 118, 38);
    this.context.textAlign = "right";
    this.context.fillStyle = this.colors.parchment;
    this.context.font = "800 15px Inter, system-ui, sans-serif";
    this.context.fillText(`POTIONS ${potionCount}  •  SCORE ${score}`, this.logicalWidth - 24, 38);
    this.context.textAlign = "left";
    if (!portalActive) {
      this.context.fillStyle = this.colors.mist;
      this.context.font = "700 13px Inter, system-ui, sans-serif";
      this.context.fillText("Collect all potions to open the portal", 24, 82);
    }
  }
}
