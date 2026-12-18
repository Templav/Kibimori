# Suncrest Isle

A **Coastal Storybook** living-island sandbox built with vanilla ES modules and HTML5 Canvas—no bundler required.

## What's Inside
- **Living Island Overworld (`src/modules/island-world.js`):** Walk with `WASD`/Arrow keys or tap-to-move, pet your companion (`Pip` by default), chop/mine/forage nodes, visit your Cottage to bathe or sleep, and watch Utility AI villagers rotate through daily routines.
- **Customization Catalogue & Rigging (`src/modules/customization-studio.js`, `src/modules/rig-draw-studio.js`):** Layer-ordered Islander wardrobe, presets, color swatches, two-pass seamless Cloud companion rendering, Cottage styling, and part/full-sprite drawing with live skeleton-rig previews.
- **Civ Council, Economy & Eco-Farm (`src/modules/civ-progression.js`, `src/modules/locals-economy.js`, `src/modules/spore-farming.js`):** Tech/Civic trees, policy cards, district adjacency plots, council dilemmas, dynamic market pricing, trade routes, and T-score biome farming.
- **Activities Hub (`src/modules/overcooked-lunch.js`, `src/modules/uma-race-engine.js`, `src/modules/casino-den.js`):** Drop-in/drop-out Seaside Bistro shifts, Suncrest Downs turf racing with track-going modifiers, and Velvet Casino Den tables.
- **Hidden Aquatic Easter Egg:** Check the bubbling brass diving bell off the tip of the Harbor Pier to uncover the *Project Deep Tide* teaser.

## Project Layout
```text
C:\Projects\Kibimori\
├── index.html
├── ROADMAP.md
├── VERSION.json
├── docs\HANDOVER.md
├── logs\
│   ├── CHANGELOG.md
│   ├── PROGRESS.md
│   ├── devlog.md
│   └── error-log.md
├── scripts\smoke-check.mjs
└── src\
    ├── main.js
    ├── styles\kibimori.css
    └── modules\ (13 ES modules)
```

## Quick Start
```powershell
Set-Location "C:\Projects\Kibimori"
node .\scripts\smoke-check.mjs
npx --yes serve . -l 8080
```
Open `http://localhost:8080` and pick **Survival** or **Creative** mode.

## Planned & Deferred Work
- **Locked Sports Arenas:** Futsal 5v5, 8-Ball Pool, and Putt Party Golf stay in the repo but are greyed out with a `"Planned for future update"` modal.
- **Multiplayer & Persistence:** Local `localStorage` + `.json` export/import are active now; Turso (`kibimori-prod`) and Render `server/` multiplayer wiring are tracked in `docs/HANDOVER.md` for a later phase.
