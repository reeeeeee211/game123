# GEMINI.md

## Project Overview

This project is a 2D platformer game prototype named "Void Shadow". It is built using the [Phaser 3](https://phaser.io/) game engine.

The game features a player character with the ability to move, jump, attack, and dash. The world consists of multiple rooms with platforms, enemies, and a final boss. The graphics are simple and procedurally generated directly in the code, meaning there are no external image assets. Sound effects are also procedurally generated using the Web Audio API.

The main game logic is contained in `game.js`, which defines the game's configuration, scenes, and core mechanics.

## Building and Running

This is a web-based project and requires a local web server to run correctly due to browser security policies (CORS).

1.  **Start a local server:**
    *   If you have Python installed, you can run the following command in the project's root directory:
        ```bash
        python -m http.server
        ```
    *   Alternatively, you can use other tools like Node.js's `http-server` or VS Code's Live Server extension.

2.  **Access the game:**
    *   Open your web browser and navigate to `http://localhost:8000/` (or the appropriate address for your server). You should see the game running.
    *   The main entry point is `index.html`.

## Development Conventions

*   **Game Engine:** The project uses Phaser 3, included via a CDN in `index.html`.
*   **File Structure:**
    *   `index.html`: The main HTML file that loads the game.
    *   `game.js`: Contains all the core game logic.
    *   `style.css`: Provides basic styling for the game container.
*   **Code Style:** The code in `game.js` is written in JavaScript (ES5/ES6). It follows a standard Phaser 3 structure with `preload`, `create`, and `update` functions.
*   **Assets:** All visual assets (player, enemies, platforms, etc.) are created at runtime using Phaser's texture creation capabilities. This means you won't find any `.png` or `.jpg` files for sprites.
*   **Sound:** Sound effects are generated on the fly using the Web Audio API, triggered by in-game actions like jumping or attacking.
