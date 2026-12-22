export class RenderingSystem {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
  }

  clear(accent) {
    const gradient = this.context.createLinearGradient(0, 0, this.canvas.width, this.canvas.height);
    gradient.addColorStop(0, "#100a25");
    gradient.addColorStop(1, accent);
    this.context.fillStyle = gradient;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawGrid() {
    this.context.fillStyle = "rgba(255, 255, 255, 0.025)";
    for (let x = 0; x < this.canvas.width; x += 40) {
      this.context.fillRect(x, 0, 1, this.canvas.height);
    }
    for (let y = 0; y < this.canvas.height; y += 40) {
      this.context.fillRect(0, y, this.canvas.width, 1);
    }
  }

  drawRect(object, color) {
    this.context.fillStyle = color;
    this.context.fillRect(object.x, object.y, object.width, object.height);
  }

  drawWall(wall) {
    this.context.fillStyle = "#2d2941";
    this.context.fillRect(wall.x, wall.y, wall.width, wall.height);
    this.context.strokeStyle = "rgba(202, 194, 255, 0.35)";
    this.context.strokeRect(wall.x + 2, wall.y + 2, wall.width - 4, wall.height - 4);
  }

  drawPlayer(player) {
    this.context.save();
    this.context.translate(player.centerX, player.centerY);
    this.context.fillStyle = "#f7e95b";
    this.context.beginPath();
    this.context.arc(0, 0, 17, 0, Math.PI * 2);
    this.context.fill();
    this.context.fillStyle = "#49305f";
    this.context.beginPath();
    this.context.arc(0, 2, 10, 0, Math.PI * 2);
    this.context.fill();
    this.context.restore();
  }

  drawEnemy(enemy) {
    this.context.fillStyle = "#ff617c";
    this.context.beginPath();
    this.context.moveTo(enemy.centerX, enemy.y);
    this.context.lineTo(enemy.x + enemy.width, enemy.y + enemy.height);
    this.context.lineTo(enemy.x, enemy.y + enemy.height);
    this.context.closePath();
    this.context.fill();
  }

  drawPotion(potion) {
    if (!potion.active) return;
    this.context.fillStyle = "#8d74ff";
    this.context.beginPath();
    this.context.moveTo(potion.centerX, potion.y);
    this.context.bezierCurveTo(potion.x + potion.width, potion.y + 8, potion.x + potion.width, potion.y + potion.height, potion.centerX, potion.y + potion.height);
    this.context.bezierCurveTo(potion.x, potion.y + potion.height, potion.x, potion.y + 8, potion.centerX, potion.y);
    this.context.fill();
    this.context.fillStyle = "#d9cfff";
    this.context.fillRect(potion.centerX - 5, potion.y - 5, 10, 6);
  }

  drawPortal(portal, active) {
    this.context.save();
    this.context.translate(portal.centerX, portal.centerY);
    this.context.strokeStyle = active ? "#fff59a" : "#77708d";
    this.context.lineWidth = active ? 8 : 5;
    this.context.beginPath();
    this.context.ellipse(0, 0, 18, 25, 0, 0, Math.PI * 2);
    this.context.stroke();
    this.context.restore();
  }

  drawHud(levelIndex, levelName, score, potionCount, portalActive) {
    this.context.fillStyle = "rgba(8, 5, 24, 0.78)";
    this.context.fillRect(0, 0, this.canvas.width, 64);
    this.context.fillStyle = "#ffffff";
    this.context.font = "800 18px Inter, system-ui, sans-serif";
    this.context.fillText(`LEVEL ${levelIndex + 1}/5 - ${levelName}`, 24, 38);
    this.context.textAlign = "right";
    this.context.fillText(`Potions ${potionCount}  |  Score ${score}`, this.canvas.width - 24, 38);
    this.context.textAlign = "left";
    if (!portalActive) {
      this.context.fillStyle = "#c7bedf";
      this.context.font = "700 14px Inter, system-ui, sans-serif";
      this.context.fillText("Collect all potions to open the portal", 24, 82);
    }
  }
}
