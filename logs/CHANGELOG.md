# Changelog

## 2026-12-19 — Coastal Storybook Overhaul & Repo Sync
- Rebuilt visual theme in `src/styles/kibimori.css` (Coastal Storybook palette, tactile buttons, locked `.planned-locked` styles).
- Rebuilt `src/modules/customization-studio.js` with expanded wardrobe/companion/island options, presets, swatches, and two-pass seamless Cloud rendering.
- Standardized in-game naming away from Japanese identifiers across `src/modules/locals-economy.js`, `src/modules/progression-sandbox.js`, `src/modules/overcooked-lunch.js`, `src/modules/uma-race-engine.js`, and `src/modules/island-world.js`.
- Added the Harbor Pier bubbling brass diving bell Easter egg (`Project Deep Tide` teaser).
- Greyed out Futsal 5v5, 8-Ball Pool, and Putt Party Golf in the UI/landmarks with `"Planned for future update"` prompts while keeping modules in place.
- Pushed overhaul (`18a86fa`) and legacy helpers (`2207101`: `js/ai.js`, `js/storage.js`) to `origin/main`.
