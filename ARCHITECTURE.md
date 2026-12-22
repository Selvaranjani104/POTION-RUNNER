# Potion Runner Architecture

Potion Runner is a dependency-free HTML5 Canvas game.

## Runtime

- `index.html` provides the canvas, controls, and multi-view main menu.
- `styles.css` provides the page and game presentation.
- `src/main.js` initializes services, manages menu navigation, and runs the browser animation frame loop.
- `src/game.js` owns top-level state and coordinates updates and rendering.

## Modules

- `src/entities.js`: player, enemies, potions, portal, and shared object data. The player tracks facing, gait, carried potions, and delivery state.
- `src/levels.js`: level definitions and level loading for all five stages.
- `src/systems.js`: keyboard input, collision detection, wall resolution, and scoring.
- `src/rendering.js`: Canvas drawing and HUD rendering.

The player keeps one consistent silhouette and palette across levels. `Player` tracks facing, movement, carried potion count, and delivery progress; the renderer uses those values for directional, idle, walk, carry, and portal-delivery poses.

Potions have explicit `available`, `carried`, `dropped`, `stable`, `delivering`, and `delivered` states. Dropped bottles bounce and must settle before pickup; keyboard Q or the mobile Drop button releases the carried group. Potions are delivered to the portal with a visible confirmation.

The player character is drawn from vector shapes in `RenderingSystem`, so its hood, cloak, trim, and potion styling stay consistent across all levels. Animation state is driven by the player's movement and collection/delivery events.

## State Flow

`MENU -> PLAYING -> LEVEL_COMPLETE -> PLAYING` (repeated for levels 1-5), ending in `VICTORY`.

`PLAYING` may transition to `PAUSED` or `GAME_OVER`.

The main menu offers Play Game, Level Selection, How to Play, Settings, and About. Level selection starts a fresh run at the chosen stage; the settings toggles control touch-pad visibility and reduced-motion styling.

## Adding a Level

Append a level definition to `LEVELS` in `src/levels.js`. Use the existing schema for the player position, potions, enemies, walls, portal, name, and accent color. `LevelManager` loads it automatically and the HUD derives the level count from the level array.
