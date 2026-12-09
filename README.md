# Kibimori — Cozy Sandbox, Pet Rigging, Sports, Combat & Casino

**Kibimori** is a browser-based 2D hand-drawn sandbox and pet-life game built with modular ES modules, Canvas2D, `localStorage`, and `IndexedDB`.

## Screenshots

> **[placeholder image]** — *Main Menu & Kibimori Central Hub (2400x1600 hand-drawn island, day/night lighting & weather)*

> **[placeholder image]** — *Draw Anything + Freeform AI Skeleton Studio (custom joints, parent linking & live walk animation)*

> **[placeholder image]** — *Derby Stadium, Friendly Sparring Dojo, Sports Complex & Crown Gauntlet*

> **[placeholder image]** — *Starlight Casino Lounge (Slots, Roulette & Derby Wagering) & Skills / Class Progression Tree*

## Features

- **Main Menu & Playtest Feedback:** Single Player or Multiplayer (Host / Join room codes), Video/Audio/Custom Keybind settings, editable Credits (`js/core/creditsData.js`), and Bug Reports / Feedback with automatic diagnostics.
- **Shared Hub & 13 Maps:** Navigate with `<-` / `->` history buttons or the map selector across the Central Hub, Personal Bedroom (Apartments), Sunbeam Farmstead, Whispering Forest, Crystal Mines, Silver Lake, Town Kitchen, Lantern Plaza, Berry Grove, Derby Stadium, Sparring Dojo, Sports Complex, Crown Gauntlet, and Starlight Casino.
- **Skills, Class Tree & Community:** 8 SkyBlock-style skills, Class Specialization Tree (synergies, soft conflicts, passive study & Friend Mentor buffs), and Community Build Board with capped top-contributor bonuses.
- **Draw Anything + Freeform Skeleton Studio:** Freehand drawing with mirror symmetry and undo, custom joint placement (`Head`, `Torso`, `Arm`, `Hand`, `Leg`, `Foot`, `Tail`, `Wing`, `Custom`), parent linking, live animation preview, and `IndexedDB` storage.
- **Derby, Dojo, Sports, Gauntlet & Casino:** Derby racing & cheering, friendly Smash/Fighter sparring (Light, Heavy, Block, timed Parry, customizable Ability 1/2 & Ultimate), Mini Football, Basketball, Volleyball, 8-Ball Pool, Crown Gauntlet, and Starlight Casino (Slots, Roulette, Derby Wagering) with anti-exploit caps.
- **Hybrid Audio:** `plinkfx` game SFX, `uisfx` UI sound packs, cozy ambient synth, and optional `assets/sounds.json` overrides.

## Controls & Custom Keybinds

Rebind keys anytime under **Menu -> Settings -> Keybinds**:

- **Overworld Camera:** Drag to pan, scroll to zoom, `WASD` or Arrow keys to pan, `Esc` to close drawers.
- **Fighter Dojo:** Move (`A`/`D` or `<-`/`->`), Jump (`W`/`Space`), Block/Parry (`L` or `Shift`), Light (`J`), Heavy (`K`), Ability 1 (`U`), Ability 2 (`I`), Ultimate (`O`).
- **Sports & Crown Gauntlet:** Move (`WASD` / Arrows), Jump/Strike (`Space` / `J`), Dash/Dive/Spike (`K`), or aim and click on the 8-Ball Pool felt.

## Local Run

- Run `node .\scripts\smoke-check.mjs` to verify modules, exports, DOM IDs, and routes.
- Run `python -m http.server 5500` and open `http://localhost:5500` in your browser.

## Documentation

- [Project Architecture](docs/ARCHITECTURE.md)
- [Development Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)