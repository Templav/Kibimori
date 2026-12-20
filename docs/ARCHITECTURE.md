# Architecture

- **Entry & UI:** `index.html` and `src/main.js` manage tab switching, modals, save migration (`suncrest_isle_v5`), studio controls, and the Read Me / Credits views.
- **World & AI:** `src/modules/island-world.js` handles Canvas rendering, camera clamping, and interaction prompts; `src/modules/sims-npc-ai.js` drives NPC schedules and activity spots.
- **Progression & Economy:** `src/modules/civ-progression.js` and `src/modules/locals-economy.js` cover eras, districts, policy cards, market supply pressure, cargo contracts, and barge rotations.
- **Customization & Audio:** `src/modules/customization-studio.js`, `src/modules/rig-draw-studio.js`, and `src/modules/core-pet-ux.js` handle avatars, rigs, perks, SFX, and procedural wave ambience.
- **Verification:** `scripts/smoke-check.mjs` syntax-checks every ES module under `src/` using Node `--check`.
