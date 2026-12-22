import { POTION_TYPES, PotionState } from "./entities.js";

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
    const context = this.context;
    const angles = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
    const delivery = player.deliveryTime !== null;
    const phase = player.animationTime * (player.isMoving ? 11 : 2);
    const bob = delivery ? 0 : player.isMoving ? Math.abs(Math.sin(phase)) * 1.5 : Math.sin(phase) * 0.6;
    const stride = player.isMoving ? Math.sin(phase) * 3 : Math.sin(phase) * 0.5;

    context.save();
    context.translate(player.centerX, player.centerY);
    context.scale(1.12, 1.12);
    context.fillStyle = "rgba(4, 2, 14, 0.32)";
    context.beginPath();
    context.ellipse(0, 13, 12, 4, 0, 0, Math.PI * 2);
    context.fill();
    context.rotate(angles[player.facing] || 0);
    context.translate(0, -bob);

    context.lineCap = "round";
    context.lineJoin = "round";

    context.fillStyle = "#342347";
    context.beginPath();
    context.ellipse(-5, 11 + stride, 4, 3, -0.12, 0, Math.PI * 2);
    context.ellipse(5, 11 - stride, 4, 3, 0.12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = this.colors.gold;
    context.fillRect(-8, 11 + stride, 3, 1.5);
    context.fillRect(5, 11 - stride, 3, 1.5);

    const cloak = context.createLinearGradient(-11, -4, 11, 12);
    cloak.addColorStop(0, "#9572d6");
    cloak.addColorStop(0.55, "#674896");
    cloak.addColorStop(1, "#3b285d");
    context.fillStyle = cloak;
    context.beginPath();
    context.moveTo(-7, -3);
    context.quadraticCurveTo(-11, -1, -10, 6);
    context.lineTo(-8, 12);
    context.quadraticCurveTo(0, 16, 8, 12);
    context.lineTo(10, 6);
    context.quadraticCurveTo(11, -1, 7, -3);
    context.closePath();
    context.fill();
    context.strokeStyle = "#dcbf72";
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(-8, 5);
    context.quadraticCurveTo(0, 8 + Math.sin(phase) * (player.isMoving ? 0.7 : 0.2), 8, 5);
    context.stroke();
    context.fillStyle = "#dcbf72";
    context.beginPath();
    context.arc(0, 5, 1.4, 0, Math.PI * 2);
    context.fill();

    const armColor = "#7857a7";
    context.strokeStyle = armColor;
    context.lineWidth = 4;
    context.beginPath();
    if (delivery) {
      context.moveTo(-7, -1);
      context.quadraticCurveTo(-13, -9, -11, -15);
      context.moveTo(7, -1);
      context.quadraticCurveTo(13, -9, 11, -15);
    } else if (player.carriedPotions.length > 0) {
      context.moveTo(-7, 0);
      context.quadraticCurveTo(-7, 4, -3, 5);
      context.moveTo(7, 0);
      context.quadraticCurveTo(7, 4, 3, 5);
    } else {
      context.moveTo(-7, 0);
      context.lineTo(-10, 5 + stride * 0.25);
      context.moveTo(7, 0);
      context.lineTo(10, 5 - stride * 0.25);
    }
    context.stroke();
    context.fillStyle = "#f0c99a";
    context.beginPath();
    if (delivery) {
      context.arc(-11, -15, 2, 0, Math.PI * 2);
      context.arc(11, -15, 2, 0, Math.PI * 2);
    } else if (player.carriedPotions.length > 0) {
      context.arc(-3, 5, 2, 0, Math.PI * 2);
      context.arc(3, 5, 2, 0, Math.PI * 2);
    } else {
      context.arc(-10, 5 + stride * 0.25, 2, 0, Math.PI * 2);
      context.arc(10, 5 - stride * 0.25, 2, 0, Math.PI * 2);
    }
    context.fill();

    context.fillStyle = "#342347";
    context.beginPath();
    context.arc(0, -7, 9.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#dcbf72";
    context.lineWidth = 1.2;
    context.stroke();

    if (player.facing === "up") {
      context.strokeStyle = "rgba(241, 223, 138, 0.72)";
      context.beginPath();
      context.arc(0, -7, 5.5, 0.25, Math.PI - 0.25);
      context.stroke();
    } else {
      context.fillStyle = "#f0c99a";
      context.beginPath();
      context.ellipse(0, -6.5, 6.1, 6.8, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#563b68";
      context.beginPath();
      context.arc(0, -10.5, 6.8, Math.PI, Math.PI * 2);
      context.lineTo(6, -7);
      context.quadraticCurveTo(0, -11, -6, -7);
      context.closePath();
      context.fill();
      context.fillStyle = "#342347";
      context.beginPath();
      context.arc(-2.2, -6.2, 0.85, 0, Math.PI * 2);
      context.arc(2.2, -6.2, 0.85, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }

  drawCarriedPotions(player) {
    const potions = player.carriedPotions;
    if (potions.length === 0) return;

    const context = this.context;
    const visibleCount = Math.min(potions.length, 5);
    const spacing = 9;
    const bob = Math.sin(player.animationTime * (player.isMoving ? 11 : 2)) * 1.2;
    const spread = (visibleCount - 1) * spacing / 2 + 5;
    const x = Math.max(spread, Math.min(this.logicalWidth - spread, player.centerX));
    const y = player.y < 100 ? player.y + player.height + 5 : player.y - 7;
    context.save();
    context.translate(x, y + bob);
    for (let index = 0; index < visibleCount; index += 1) {
      const offsetX = (index - (visibleCount - 1) / 2) * spacing;
      this.drawPotionVial(context, offsetX, 0, 0.55, potions[index]);
    }
    if (potions.length > visibleCount) {
      context.fillStyle = this.colors.parchment;
      context.font = "800 8px Inter, system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText(`+${potions.length - visibleCount}`, visibleCount * spacing / 2 + 5, -4);
    }
    context.restore();
  }

  drawPotionVial(context, x, y, scale = 1, potion = null) {
    const variant = POTION_TYPES[potion?.type] || POTION_TYPES.moonwell;
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = variant.stopper;
    context.fillRect(-3.5, -11, 7, 3);
    context.fillStyle = variant.liquid;
    context.beginPath();
    context.moveTo(-2.5, -8);
    context.lineTo(2.5, -8);
    context.lineTo(2.5, -4);
    if (variant.form === "flask") {
      context.lineTo(5, 0);
      context.quadraticCurveTo(7, 7, 0, 8);
      context.quadraticCurveTo(-7, 7, -5, 0);
      context.lineTo(-2.5, -4);
    } else if (variant.form === "square") {
      context.lineTo(5, -1);
      context.lineTo(5, 6);
      context.lineTo(3, 8);
      context.lineTo(-3, 8);
      context.lineTo(-5, 6);
      context.lineTo(-5, -1);
      context.lineTo(-2.5, -4);
    } else if (variant.form === "tall") {
      context.lineTo(4, 0);
      context.lineTo(3, 7);
      context.lineTo(0, 9);
      context.lineTo(-3, 7);
      context.lineTo(-4, 0);
      context.lineTo(-2.5, -4);
    } else {
      context.quadraticCurveTo(6, -1, 5, 4);
      context.quadraticCurveTo(4, 9, 0, 9);
      context.quadraticCurveTo(-4, 9, -5, 4);
      context.quadraticCurveTo(-6, -1, -2.5, -4);
    }
    context.closePath();
    context.fill();
    context.strokeStyle = variant.stopper;
    context.lineWidth = 0.9;
    context.stroke();
    context.fillStyle = variant.highlight;
    context.fillRect(-2.5, 0, 1.4, 4);
    context.fillStyle = "rgba(255, 255, 255, 0.8)";
    context.beginPath();
    context.arc(1.5, 3, 1, 0, Math.PI * 2);
    context.fill();
    context.restore();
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
    if (potion.state === PotionState.CARRIED || potion.state === PotionState.DELIVERED) return;
    const context = this.context;
    const unstable = potion.state === PotionState.DROPPED;
    const delivering = potion.state === PotionState.DELIVERING;
    const bob = potion.state === PotionState.AVAILABLE
      ? Math.sin(potion.animationTime * 2.4) * 2
      : unstable ? Math.sin(potion.animationTime * 18) * 1.5 : 0;
    const deliveryProgress = delivering ? Math.max(0, Math.min(potion.deliveryAge / 0.72, 1)) : 0;

    context.save();
    context.translate(potion.centerX, potion.centerY + bob);
    if (delivering) {
      context.globalAlpha = 1 - deliveryProgress * 0.35;
      context.rotate(deliveryProgress * Math.PI * 2);
      context.scale(1 - deliveryProgress * 0.3, 1 - deliveryProgress * 0.3);
    }

    if (unstable || potion.state === PotionState.STABLE) {
      context.lineWidth = 1.6;
      if (unstable) {
        context.strokeStyle = "#ffb36b";
        context.setLineDash([2, 3]);
        context.beginPath();
        context.arc(0, 0, 17, 0, Math.PI * 2);
        context.stroke();
      }
      context.setLineDash([]);
      context.strokeStyle = unstable ? this.colors.gold : this.colors.success;
      context.beginPath();
      context.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * potion.stability);
      context.stroke();
      if (potion.state === PotionState.STABLE) {
        context.fillStyle = this.colors.success;
        context.beginPath();
        context.arc(11, -11, 4, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = this.colors.ink900;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(9, -11);
        context.lineTo(10.5, -9.5);
        context.lineTo(13, -12.5);
        context.stroke();
      }
    } else if (!delivering) {
      context.globalAlpha = 0.2;
      context.fillStyle = POTION_TYPES[potion.type]?.liquid || this.colors.violet;
      context.beginPath();
      context.arc(0, 0, 16, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }

    this.drawPotionVial(context, 0, 0, delivering ? 0.85 : 1, potion);
    context.restore();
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

  drawHud(levelIndex, levelName, score, potionCount, carriedCount, portalActive) {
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
    this.context.fillText(`LEFT ${potionCount}  •  HELD ${carriedCount}  •  SCORE ${score}`, this.logicalWidth - 24, 38);
    this.context.textAlign = "left";
    if (!portalActive) {
      this.context.fillStyle = this.colors.mist;
      this.context.font = "700 13px Inter, system-ui, sans-serif";
      this.context.fillText("Collect all potions to open the portal", 24, 82);
    }
  }

  drawNotice(message) {
    const context = this.context;
    context.save();
    context.font = "700 13px Inter, system-ui, sans-serif";
    const width = Math.min(context.measureText(message).width + 28, this.logicalWidth - 32);
    const x = (this.logicalWidth - width) / 2;
    const y = this.logicalHeight - 42;
    context.fillStyle = "rgba(9, 6, 23, 0.88)";
    context.strokeStyle = "rgba(241, 223, 138, 0.38)";
    context.beginPath();
    context.moveTo(x + 8, y);
    context.arcTo(x + width, y, x + width, y + 28, 8);
    context.arcTo(x + width, y + 28, x, y + 28, 8);
    context.arcTo(x, y + 28, x, y, 8);
    context.arcTo(x, y, x + width, y, 8);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = this.colors.parchment;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(message, this.logicalWidth / 2, y + 14, width - 18);
    context.restore();
  }
}
