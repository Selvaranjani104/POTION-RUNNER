# Potion Runner Architecture

Potion Runner is a dependency-free HTML5 Canvas game.

## Runtime

- `index.html` provides the canvas, controls, and start overlay.
- `styles.css` provides the page and game presentation.
- `src/main.js` initializes services and runs the browser animation frame loop.
- `src/game.js` owns top-level state and coordinates updates and rendering.

## Modules

- `src/entities.js`: player, enemies, potions, portal, and shared object data.
- `src/levels.js`: level definitions and level loading for all five stages.
- `src/systems.js`: keyboard input, collision detection, wall resolution, and scoring.
- `src/rendering.js`: Canvas drawing and HUD rendering.

## State Flow

`MENU -> PLAYING -> LEVEL_COMPLETE -> PLAYING` (repeated for levels 1-5), ending in `VICTORY`.

`PLAYING` may transition to `PAUSED` or `GAME_OVER`.

## Adding a Level

Append a level definition to `LEVELS` in `src/levels.js`. Use the existing schema for the player position, potions, enemies, walls, portal, name, and accent color. `LevelManager` loads it automatically and the HUD derives the level count from the level array.
