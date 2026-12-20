# Kibimori — Architecture Overview

## Key Directories

- `index.html` — Full-bleed canvas, top/bottom HUD, slide-over drawer, modals, and mode overlays.
- `css/` — `tokens.css`, `layout.css`, `overlays.css`, and `styles.css`.
- `js/core/` — EventBus, RNG, real-time clock + sleep consensus, camera, audio, settings/keybinds, and save v4 state.
- `js/map/` — 2400x1600 zones, grid, 13 scene definitions, zone pet filtering, and Back/Forward navigator.
- `js/progression/` — 8-skill levelling, class tree (complements, soft conflicts, passive study, mentor buffs), and Community Build Board.
- `js/rig/` — Freeform custom-joint skeleton editor, silhouette auto-rigger, and hierarchical renderer.
- `js/race/`, `js/combat/`, `js/sports/`, `js/casino/` — Derby racing/cheering, Friendly Fighter Dojo, Sports & Crown Gauntlet, and Starlight Casino.
- `js/economy/`, `js/food/`, `js/jobs/`, `js/social/`, `js/world/`, `js/ui/`, `js/assets/` — Inventory, marketplace, auction house, shifts, wandering AI, gathering/kitchen/apartments, UI panels/modals, and manifest loader.
- `scripts/smoke-check.mjs` — Module syntax, import/export, DOM ID, and HTTP check.

## Persistence & Anti-Exploit

- `localStorage` stores save state (`kibimori_save_v4`), settings (`kibimori_settings_v1`), and feedback (`kibimori_feedback_v1`).
- `IndexedDB` (`kibimori_rigs_db`) stores custom-drawn skeletal rigs.
- Challenge and Casino modes enforce entry fees, cooldowns, skill-scaled bet caps, and daily wager/profit caps.