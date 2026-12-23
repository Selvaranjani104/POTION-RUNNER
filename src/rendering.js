import { POTION_TYPES, PotionState } from "./entities.js";
import { getEnvironment } from "./environments.js";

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

  drawEnvironment(levelIndex, time = 0) {
    const env = getEnvironment(levelIndex);
    const context = this.context;
    const width = this.logicalWidth;
    const height = this.logicalHeight;

    // Background gradient
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, env.bgTop);
    gradient.addColorStop(1, env.bgBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    // Subtle atmospheric vignette / radial glow
    const glow = context.createRadialGradient(width * 0.55, height * 0.45, 40, width * 0.55, height * 0.45, 460);
    glow.addColorStop(0, env.glowColor);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    // Subtle grid for visual consistency across environments
    this.drawGrid();

    // Terrain / pathways connecting key landmarks
    if (env.pathPoints && env.pathPoints.length > 1) {
      context.save();
      context.lineCap = "round";
      context.lineJoin = "round";
      context.strokeStyle = env.pathFill;
      context.lineWidth = 44;
      context.beginPath();
      env.pathPoints.forEach(([px, py], i) => {
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      });
      context.stroke();

      context.strokeStyle = env.pathStroke;
      context.lineWidth = 1.5;
      context.setLineDash([8, 12]);
      context.stroke();
      context.restore();
    }

    // Environment-specific decorative elements
    for (const item of env.decor) {
      this.drawDecorItem(item, env, time);
    }

    // Ambient floating particles (fireflies, embers, spores, snow, stardust)
    context.save();
    context.fillStyle = env.particleColor;
    for (let i = 0; i < 18; i += 1) {
      const seed = i * 97.31 + levelIndex * 31.7;
      const px = ((seed * 13.7 + time * (env.id === "frost" ? 10 : 6) * (i % 2 === 0 ? 1 : -0.6)) % width + width) % width;
      const py = ((seed * 7.3 + (env.id === "crypt" ? -time * 14 : env.id === "frost" ? time * 18 : Math.sin(time * 0.9 + i) * 14)) % (height - 72) + (height - 72)) % (height - 72) + 70;
      const alpha = 0.28 + 0.35 * Math.abs(Math.sin(time * 1.4 + i));
      context.globalAlpha = alpha;
      context.beginPath();
      context.arc(px, py, env.id === "frost" ? 2.1 : 1.7, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  drawDecorItem(item, env, time) {
    const context = this.context;
    context.save();
    if (item.type === "moon") {
      context.fillStyle = "rgba(241, 223, 138, 0.14)";
      context.beginPath();
      context.arc(item.x, item.y, item.r * 1.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(247, 241, 221, 0.24)";
      context.beginPath();
      context.arc(item.x, item.y, item.r, 0, Math.PI * 2);
      context.fill();
    } else if (item.type === "tree") {
      context.fillStyle = "rgba(18, 46, 38, 0.55)";
      context.beginPath();
      context.arc(item.x, item.y, item.r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(101, 214, 166, 0.22)";
      context.lineWidth = 1.5;
      context.stroke();
    } else if (item.type === "mushroom") {
      context.fillStyle = "rgba(101, 214, 166, 0.28)";
      context.beginPath();
      context.arc(item.x, item.y, 7, Math.PI, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(247, 241, 221, 0.28)";
      context.fillRect(item.x - 2, item.y, 4, 6);
    } else if (item.type === "stone") {
      context.fillStyle = "rgba(218, 224, 200, 0.14)";
      context.beginPath();
      context.ellipse(item.x, item.y, 12, 7, 0.2, 0, Math.PI * 2);
      context.fill();
    } else if (item.type === "pillar" || item.type === "starPillar") {
      context.fillStyle = item.type === "starPillar" ? "rgba(66, 45, 104, 0.55)" : "rgba(66, 39, 57, 0.55)";
      context.strokeStyle = item.type === "starPillar" ? "rgba(241, 223, 138, 0.3)" : "rgba(231, 92, 120, 0.28)";
      context.lineWidth = 1.4;
      context.fillRect(item.x - 10, item.y - 10, 20, 20);
      context.strokeRect(item.x - 10, item.y - 10, 20, 20);
    } else if (item.type === "brazier") {
      const flicker = 0.75 + Math.sin(time * 9 + item.x) * 0.2;
      context.fillStyle = "rgba(42, 25, 37, 0.7)";
      context.beginPath();
      context.arc(item.x, item.y, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(255, 132, 93, ${0.45 * flicker})`;
      context.beginPath();
      context.arc(item.x, item.y - 2, 5.5, 0, Math.PI * 2);
      context.fill();
    } else if (item.type === "banner") {
      context.fillStyle = "rgba(180, 48, 76, 0.28)";
      context.beginPath();
      context.moveTo(item.x - 9, item.y);
      context.lineTo(item.x + 9, item.y);
      context.lineTo(item.x + 9, item.y + 24);
      context.lineTo(item.x, item.y + 18);
      context.lineTo(item.x - 9, item.y + 24);
      context.closePath();
      context.fill();
    } else if (item.type === "skull") {
      context.fillStyle = "rgba(247, 241, 221, 0.16)";
      context.beginPath();
      context.arc(item.x, item.y, 6, 0, Math.PI * 2);
      context.fill();
    } else if (item.type === "pool") {
      context.fillStyle = "rgba(116, 206, 78, 0.16)";
      context.beginPath();
      context.ellipse(item.x, item.y, item.rx, item.ry, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(136, 217, 95, 0.28)";
      context.lineWidth = 1.2;
      context.stroke();
    } else if (item.type === "vine" || item.type === "fern") {
      context.strokeStyle = "rgba(136, 217, 95, 0.26)";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(item.x, item.y, 12, 0.2, Math.PI * 1.4);
      context.stroke();
    } else if (item.type === "crystal") {
      context.translate(item.x, item.y);
      context.scale(item.s, item.s);
      context.fillStyle = "rgba(130, 218, 238, 0.26)";
      context.strokeStyle = "rgba(218, 247, 255, 0.36)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, -14);
      context.lineTo(8, 0);
      context.lineTo(0, 12);
      context.lineTo(-8, 0);
      context.closePath();
      context.fill();
      context.stroke();
    } else if (item.type === "snowdrift") {
      context.fillStyle = "rgba(218, 247, 255, 0.08)";
      context.beginPath();
      context.ellipse(item.x, item.y, item.rx, item.ry, 0, 0, Math.PI * 2);
      context.fill();
    } else if (item.type === "runeTile") {
      context.strokeStyle = env.pathStroke;
      context.lineWidth = 1.2;
      context.beginPath();
      context.moveTo(item.x, item.y - 12);
      context.lineTo(item.x + 12, item.y);
      context.lineTo(item.x, item.y + 12);
      context.lineTo(item.x - 12, item.y);
      context.closePath();
      context.stroke();
    } else if (item.type === "astroRing") {
      context.strokeStyle = "rgba(241, 223, 138, 0.11)";
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(item.x, item.y, item.r, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }

  drawPotionStation(potion, levelIndex, time = 0) {
    const env = getEnvironment(levelIndex);
    const context = this.context;
    const pulse = 0.75 + Math.sin(time * 2.5 + potion.stationX) * 0.2;
    context.save();
    context.translate(potion.stationX, potion.stationY);
    context.fillStyle = "rgba(9, 6, 23, 0.42)";
    context.beginPath();
    context.ellipse(0, 6, 20, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = env.stationColor;
    context.globalAlpha = 0.35 * pulse;
    context.lineWidth = 1.6;
    context.beginPath();
    context.ellipse(0, 6, 18, 10, 0, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.55;
    context.fillStyle = env.wallTop;
    context.fillRect(-10, 3, 20, 6);
    context.restore();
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

  drawWall(wall, levelIndex = 0) {
    const env = getEnvironment(levelIndex);
    this.context.fillStyle = env.wallFill;
    this.context.fillRect(wall.x, wall.y, wall.width, wall.height);
    this.context.fillStyle = env.wallTop;
    this.context.fillRect(wall.x, wall.y, wall.width, Math.min(8, wall.height));
    this.context.strokeStyle = env.wallStroke;
    this.context.strokeRect(wall.x + 1.5, wall.y + 1.5, wall.width - 3, wall.height - 3);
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

  drawPortal(portal, active, levelIndex = 0, time = 0) {
    const env = getEnvironment(levelIndex);
    const context = this.context;
    const pulse = active ? 1 + Math.sin(time * 4) * 0.06 : 1;
    context.save();
    context.translate(portal.centerX, portal.centerY);

    // Delivery platform base
    context.fillStyle = "rgba(9, 6, 23, 0.55)";
    context.beginPath();
    context.ellipse(0, 20, 28, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = active ? env.portalColor : env.wallStroke;
    context.lineWidth = 1.4;
    context.stroke();

    // Active glow
    if (active) {
      context.fillStyle = "rgba(241, 223, 138, 0.16)";
      context.beginPath();
      context.ellipse(0, 0, 24 * pulse, 30 * pulse, 0, 0, Math.PI * 2);
      context.fill();
    }

    // Main gate ring
    context.strokeStyle = active ? this.colors.gold : "#77708d";
    context.lineWidth = active ? 7 : 5;
    context.beginPath();
    context.ellipse(0, 0, 18, 25, 0, 0, Math.PI * 2);
    context.stroke();

    // Inner rune ring
    context.strokeStyle = active ? env.stationColor : "rgba(187, 181, 207, 0.3)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(0, 0, 12, 18, 0, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  drawStabilityWarning(player, stability, time = 0) {
    const context = this.context;
    const pulse = 0.5 + 0.5 * Math.sin(time * 14);
    context.save();
    context.strokeStyle = stability < 0.2 ? "#ff7b91" : "#f1df8a";
    context.globalAlpha = 0.45 + 0.45 * pulse;
    context.lineWidth = 2.2;
    context.setLineDash([4, 4]);
    context.beginPath();
    context.arc(player.centerX, player.centerY, 24 + pulse * 3, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  drawHud(levelIndex, totalLevels, levelName, score, potionCount, carriedCount, portalActive, timeRemaining = null, stability = null) {
    const context = this.context;
    const width = this.logicalWidth;
    const totalPotions = potionCount + carriedCount;
    const collectedCount = carriedCount;

    // Top bar container
    context.fillStyle = "rgba(9, 6, 23, 0.9)";
    context.fillRect(0, 0, width, 68);
    context.strokeStyle = "rgba(241, 223, 138, 0.2)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, 67.5);
    context.lineTo(width, 67.5);
    context.stroke();

    // Left: Current level & name
    context.textAlign = "left";
    context.fillStyle = this.colors.violetLight;
    context.font = "800 11px Inter, system-ui, sans-serif";
    context.fillText(`LEVEL ${levelIndex + 1} / ${totalLevels}`, 24, 26);
    context.fillStyle = this.colors.parchment;
    context.font = "700 16px Georgia, serif";
    context.fillText(levelName, 24, 48, 220);

    // Subtle vertical divider
    context.strokeStyle = "rgba(166, 140, 255, 0.16)";
    context.beginPath();
    context.moveTo(256, 16);
    context.lineTo(256, 52);
    context.stroke();

    // Center-left: Delivery progress bar
    const progX = 276;
    const progW = 148;
    const progRatio = totalPotions > 0 ? Math.max(0, Math.min(1, collectedCount / totalPotions)) : 1;
    context.fillStyle = portalActive ? this.colors.gold : this.colors.mist;
    context.font = "800 10px Inter, system-ui, sans-serif";
    context.fillText(
      portalActive ? `PORTAL OPEN  (${collectedCount}/${totalPotions})` : `DELIVERY  ${collectedCount}/${totalPotions}`,
      progX,
      25,
    );
    context.fillStyle = "rgba(255, 255, 255, 0.1)";
    context.fillRect(progX, 34, progW, 9);
    context.fillStyle = portalActive ? this.colors.gold : this.colors.violetLight;
    context.fillRect(progX, 34, progW * progRatio, 9);
    context.strokeStyle = "rgba(255, 255, 255, 0.22)";
    context.strokeRect(progX, 34, progW, 9);

    // Center-right: Potion stability bar
    const stabX = 448;
    const stabW = 132;
    const stabValue = stability !== null ? Math.max(0, Math.min(1, stability)) : 1;
    const stabLow = stability !== null && stability < 0.3;
    const stabColor = stability === null
      ? "rgba(187, 181, 207, 0.35)"
      : stabLow ? this.colors.danger : stability < 0.6 ? this.colors.gold : this.colors.success;
    context.fillStyle = stabLow ? this.colors.danger : this.colors.mist;
    context.font = "800 10px Inter, system-ui, sans-serif";
    context.fillText(
      stability === null ? "STABILITY  --" : stabLow ? "STABILITY LOW" : `STABILITY  ${Math.round(stabValue * 100)}%`,
      stabX,
      25,
    );
    context.fillStyle = "rgba(255, 255, 255, 0.1)";
    context.fillRect(stabX, 34, stabW, 9);
    context.fillStyle = stabColor;
    context.fillRect(stabX, 34, stabW * stabValue, 9);
    context.strokeStyle = stabLow ? this.colors.danger : "rgba(255, 255, 255, 0.22)";
    context.strokeRect(stabX, 34, stabW, 9);

    // Right: Timer & Score
    context.textAlign = "right";
    if (timeRemaining !== null) {
      const lowTime = timeRemaining <= 15;
      context.fillStyle = lowTime ? this.colors.danger : this.colors.gold;
      context.font = "800 11px Inter, system-ui, sans-serif";
      context.fillText(`TIME  ${Math.ceil(timeRemaining)}s`, width - 172, 25);
      context.fillStyle = lowTime ? this.colors.danger : this.colors.parchment;
      context.font = "800 15px Inter, system-ui, sans-serif";
      context.fillText(`${Math.floor(timeRemaining / 60)}:${String(Math.floor(timeRemaining % 60)).padStart(2, "0")}`, width - 172, 47);
    }

    context.fillStyle = this.colors.mist;
    context.font = "800 10px Inter, system-ui, sans-serif";
    context.fillText("SCORE", width - 24, 25);
    context.fillStyle = this.colors.parchment;
    context.font = "800 18px Inter, system-ui, sans-serif";
    context.fillText(score.toLocaleString(), width - 24, 48);

    // Compact objective indicator beneath top bar
    context.textAlign = "left";
    const objectiveText = portalActive
      ? "Objective: Deliver all carried potions to the golden portal"
      : `Objective: Collect ${potionCount} remaining potion${potionCount === 1 ? "" : "s"}`;
    context.fillStyle = portalActive ? this.colors.gold : this.colors.mist;
    context.font = "700 12px Inter, system-ui, sans-serif";
    context.fillText(objectiveText, 24, 84);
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
