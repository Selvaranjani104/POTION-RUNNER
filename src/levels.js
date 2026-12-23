import { Enemy, Potion, PotionState, POTION_TYPES, Portal } from "./entities.js";

const wall = (x, y, width, height) => ({ x, y, width, height, kind: "wall" });

export const LEVELS = [
  {
    name: "Magical Training",
    accent: "#a68cff",
    isTraining: true,
    player: { x: 60, y: 253 },
    potions: [[250, 254], [450, 130], [640, 380]],
    enemies: [{ x: 520, y: 250, axis: "y", range: 70, speed: 55 }],
    walls: [wall(340, 180, 28, 175), wall(730, 120, 28, 130)],
    portal: [860, 243],
    objectives: [
      "Move with WASD or Arrow Keys",
      "Collect all 3 training potions",
      "Avoid the patrolling hazard",
      "Deliver potions to the golden portal",
    ],
  },
  {
    name: "Enchanted Forest",
    accent: "#5cd692",
    player: { x: 55, y: 255 },
    potions: [[205, 125], [385, 410], [600, 130], [735, 395]],
    enemies: [
      { x: 305, y: 260, axis: "y", range: 115, speed: 75 },
      { x: 585, y: 265, axis: "x", range: 105, speed: 85 },
    ],
    walls: [
      wall(255, 0, 28, 175),
      wall(255, 345, 28, 195),
      wall(485, 170, 28, 195),
      wall(700, 130, 28, 170),
    ],
    portal: [865, 410],
  },
  {
    name: "Crystal Dungeon",
    accent: "#74b2ff",
    player: { x: 50, y: 253 },
    potions: [[200, 105], [460, 250], [515, 420], [745, 110]],
    enemies: [
      { x: 310, y: 210, axis: "y", range: 110, speed: 95 },
      { x: 480, y: 165, axis: "x", range: 105, speed: 100 },
      { x: 660, y: 310, axis: "y", range: 105, speed: 105 },
    ],
    walls: [
      wall(150, 175, 140, 26),
      wall(265, 0, 26, 175),
      wall(355, 260, 26, 280),
      wall(585, 0, 26, 240),
      wall(585, 345, 26, 195),
      wall(700, 210, 120, 26),
    ],
    portal: [875, 243],
  },
  {
    name: "Moonlit Meadow",
    accent: "#65d6a6",
    player: { x: 60, y: 250 },
    potions: [[230, 120], [530, 390], [820, 150]],
    enemies: [{ x: 420, y: 150, axis: "x", range: 100, speed: 80 }],
    walls: [wall(300, 0, 28, 190), wall(300, 250, 28, 290), wall(650, 120, 28, 280)],
    portal: [880, 430],
  },
  {
    name: "Crimson Crypt",
    accent: "#e75c78",
    player: { x: 50, y: 470 },
    potions: [[150, 90], [430, 90], [760, 170], [820, 430]],
    enemies: [
      { x: 280, y: 240, axis: "x", range: 140, speed: 110 },
      { x: 610, y: 310, axis: "y", range: 140, speed: 95 },
    ],
    walls: [wall(240, 180, 420, 28), wall(240, 330, 28, 210), wall(650, 0, 28, 230)],
    portal: [880, 70],
  },
  {
    name: "Toxic Gardens",
    accent: "#88d95f",
    player: { x: 50, y: 250 },
    potions: [[230, 70], [500, 250], [720, 70], [870, 440]],
    enemies: [
      { x: 330, y: 100, axis: "y", range: 100, speed: 130 },
      { x: 620, y: 340, axis: "x", range: 120, speed: 125 },
      { x: 780, y: 220, axis: "y", range: 100, speed: 140 },
    ],
    walls: [wall(180, 160, 220, 28), wall(500, 180, 28, 260), wall(700, 130, 180, 28)],
    portal: [880, 470],
  },
  {
    name: "Frostbound Keep",
    accent: "#70c8d9",
    player: { x: 60, y: 460 },
    potions: [[180, 70], [450, 140], [710, 70], [870, 300], [560, 440]],
    enemies: [
      { x: 300, y: 240, axis: "x", range: 180, speed: 150 },
      { x: 720, y: 390, axis: "y", range: 100, speed: 160 },
      { x: 500, y: 80, axis: "x", range: 110, speed: 145 },
    ],
    walls: [wall(130, 200, 700, 28), wall(130, 200, 28, 250), wall(800, 230, 28, 310)],
    portal: [880, 50],
  },
  {
    name: "The Alchemist's Zenith",
    accent: "#d99af8",
    player: { x: 50, y: 250 },
    potions: [[180, 70], [480, 70], [780, 70], [180, 430], [480, 430], [780, 430]],
    enemies: [
      { x: 300, y: 190, axis: "y", range: 150, speed: 180 },
      { x: 560, y: 350, axis: "x", range: 180, speed: 185 },
      { x: 760, y: 190, axis: "y", range: 150, speed: 190 },
      { x: 440, y: 270, axis: "x", range: 130, speed: 200 },
    ],
    walls: [wall(300, 0, 28, 130), wall(300, 410, 28, 130), wall(620, 130, 28, 280), wall(430, 230, 190, 28)],
    portal: [890, 250],
  },
  {
    name: "The Alchemist's Trial",
    accent: "#f1df8a",
    timeLimit: 75,
    stabilityTime: 0.75,
    player: { x: 50, y: 253 },
    potions: [[200, 105], [460, 105], [725, 105], [200, 415], [725, 415]],
    enemies: [
      { x: 300, y: 245, axis: "y", range: 130, speed: 135 },
      { x: 480, y: 195, axis: "x", range: 145, speed: 145 },
      { x: 640, y: 295, axis: "y", range: 130, speed: 150 },
      { x: 480, y: 350, axis: "x", range: 165, speed: 155 },
    ],
    walls: [
      wall(165, 185, 110, 26),
      wall(165, 330, 110, 26),
      wall(415, 240, 130, 26),
      wall(680, 185, 110, 26),
      wall(680, 330, 110, 26),
    ],
    portal: [875, 243],
  },
  {
    name: "Ultimate Potion Master",
    accent: "#f1df8a",
    isFinale: true,
    timeLimit: 90,
    stabilityTime: 0.9,
    player: { x: 48, y: 253 },
    potions: [[175, 100], [465, 100], [755, 100], [175, 420], [465, 420], [755, 420]],
    enemies: [
      { x: 265, y: 250, axis: "y", range: 135, speed: 155 },
      { x: 480, y: 185, axis: "x", range: 170, speed: 165 },
      { x: 685, y: 250, axis: "y", range: 135, speed: 170 },
      { x: 480, y: 355, axis: "x", range: 170, speed: 175 },
      { x: 480, y: 270, axis: "x", range: 120, speed: 185 },
    ],
    walls: [
      wall(145, 180, 95, 26),
      wall(145, 335, 95, 26),
      wall(415, 150, 130, 24),
      wall(415, 370, 130, 24),
      wall(715, 180, 95, 26),
      wall(715, 335, 95, 26),
    ],
    portal: [880, 243],
  },
];

export class LevelManager {
  constructor(player) {
    this.player = player;
    this.index = 0;
  }

  load(index) {
    this.index = index;
    const level = LEVELS[index];
    this.player.resetForLevel(level.player.x, level.player.y);
    this.walls = level.walls.map((item) => ({ ...item }));
    this.enemies = level.enemies.map((item) => new Enemy(item));
    const potionTypes = Object.keys(POTION_TYPES);
    this.potions = level.potions.map(([x, y], potionIndex) => {
      const typeIndex = (potionIndex + index) % potionTypes.length;
      return new Potion(x, y, potionTypes[typeIndex]);
    });
    this.portal = new Portal(...level.portal);
    return level;
  }

  get current() {
    return LEVELS[this.index];
  }

  get complete() {
    return this.potions.every((potion) => [
      PotionState.CARRIED,
      PotionState.DELIVERING,
      PotionState.DELIVERED,
    ].includes(potion.state));
  }

  get remaining() {
    return this.potions.filter((potion) => potion.canPickup || potion.state === PotionState.DROPPED).length;
  }

  get finished() {
    return this.index >= LEVELS.length - 1;
  }
}
