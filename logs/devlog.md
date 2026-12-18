# Developer Log

## 2026-12-19 — Coastal Storybook Overhaul & Deduplication
- Rebuilt the client shell (`index.html`, `src/styles/kibimori.css`) and 13 ES modules under `src/modules/` with Coastal Storybook styling, English naming, and Survival vs. Creative mode selection.
- Upgraded `src/modules/customization-studio.js` and `src/modules/rig-draw-studio.js` with expanded wardrobe/companion/island options, presets, swatches, two-pass seamless Cloud rendering, and part/full-sprite drawing with bone-rig preview.
- Added the Harbor Pier bubbling brass diving bell Easter egg (*Project Deep Tide* teaser) and greyed out Futsal 5v5, 8-Ball Pool, and Putt Party Golf with `"Planned for future update"` prompts while keeping modules intact.
- Resolved the `git rebase` state onto `origin/main`, pruned 68 legacy `js/`, quarantine, and redundant doc files (`c34b435`), and updated `scripts/smoke-check.mjs` to validate all 13 `src/` modules (`a2bd2e0`).
- Consolidated changelog and progress logs under `logs/`.
