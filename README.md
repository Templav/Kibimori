# Kibimori (Suncrest Isle)

> A **Coastal Storybook** living-island sandbox, companion-care sim, and cozy economy game built with vanilla ES modules, HTML5 Canvas, and zero build-step overhead.

Kibimori began as an experimental browser life-sim and has evolved into **Suncrest Isle** (v0.5.0) — a warm, hand-crafted island world where you care for a companion (**Pip** by default), shape your Islander and cottage, manage civic policy and trade routes, work Bistro shifts, and explore quiet coastal secrets. It exists to prove how much depth, personality, and replayability you can pack into a local-first web codebase without heavy frameworks or mandatory cloud servers.

---

## Table of Contents
- [Identity & Creative Direction](#identity--creative-direction)
- [Core Features & Module Map](#core-features--module-map)
- [Visual System & Rendering Craft](#visual-system--rendering-craft)
- [Repository Layout](#repository-layout)
- [Prerequisites & Installation](#prerequisites--installation)
- [Usage & Controls](#usage--controls)
- [Persistence, Save Data & Deferred Backend](#persistence-save-data--deferred-backend)
- [Planned Features & Locks](#planned-features--locks)
- [Contributing](#contributing)
- [License](#license)

---

## Identity & Creative Direction
- **Setting:** **Suncrest Isle** — a sunlit harbor town, timber cottages, market stalls, civic plots, and surrounding coastal waters.
- **Visual Register:** **Coastal Storybook** — seafoam and warm parchment gradients (`src/styles/kibimori.css`), crisp ink outlines, tactile pressable buttons, and readable HUD pills rather than neon or cluttered dashboard chrome.
- **Naming & Localization:** English-first in-game terminology across UI, districts, food, tools, and activities, keeping the **Kibimori** repository identity intact while grounding the playable world in Suncrest Isle.
- **Play Modes:**
  - **Survival:** Resource gathering, energy/hunger management, tool progression, and shift-based income.
  - **Creative:** Low-friction sandbox exploration for testing customization, rigging, layouts, and systems.
- **Hidden Lore & Easter Eggs:** A bubbling brass diving bell off the tip of the Harbor Pier teases **Project Deep Tide** (future diving, reef exploration, and aquatic charters).

---

## Core Features & Module Map

| Module | Role |
| :--- | :--- |
| `src/main.js` | Application shell, state orchestration, tab/modal routing, save/import/export wiring, and HUD coordination. |
| `src/modules/island-world.js` | Walkable overworld, movement, gathering nodes (trees, veins, foraging), companion interaction, cottage routines, and NPC rendering. |
| `src/modules/core-pet-ux.js` | Web Audio synthesizer/SFX engine (`AudioEngine`) and guided onboarding progression (`TutorialManager`). |
| `src/modules/customization-studio.js` | Islander wardrobe, presets, swatches, cottage/flag styling, and two-pass seamless Cloud companion rendering (`Pip`). |
| `src/modules/rig-draw-studio.js` | Part/full-sprite drawing studio with live skeleton-rig previews. |
| `src/modules/progression-sandbox.js` | Tool tiers (`Wood` through `Crystal`) and food catalog/crafting/selling definitions. |
| `src/modules/civ-progression.js` | Tech/civic trees, district adjacency plots, governments, policy cards, and island council decisions. |
| `src/modules/locals-economy.js` | Commodities, trade routes, dynamic market pricing, and villager catalog. |
| `src/modules/sims-npc-ai.js` | Six-motive lifestyle simulation and utility-driven NPC daily routines. |
| `src/modules/spore-farming.js` | Biome/eco-farming loop with species and T-score cultivation mechanics. |
| `src/modules/overcooked-lunch.js` | Time-pressured Seaside Bistro shift gameplay. |
| `src/modules/uma-race-engine.js` | Suncrest Downs turf racing with track-condition modifiers. |
| `src/modules/casino-den.js` | Velvet Casino Den tables and side-room minigames. |

---

## Visual System & Rendering Craft
- **Single Active Stylesheet:** `index.html` loads `./src/styles/kibimori.css` directly, defining CSS custom properties for surface tints, ink borders, button shadows, and responsive drawer behavior.
- **Two-Pass Seamless Companions:** Companion rendering avoids visible internal seam artifacts by compositing silhouette/outline and interior fills cleanly across animation states.
- **Procedural Audio:** `AudioEngine` generates tactile feedback (chopping, mining, foraging, bells, chimes, fanfares) on demand with mute support and zero external audio asset blockers.

---

## Repository Layout
~~~text
C:\Projects\Kibimori\
├── index.html
├── LICENSE
├── package.json
├── package-lock.json
├── ROADMAP.md
├── VERSION.json
├── assets\
│   ├── manifest.json
│   └── sounds.json
├── docs\
│   ├── ARCHITECTURE.md
│   └── HANDOVER.md
├── logs\
│   ├── CHANGELOG.md
│   ├── PROGRESS.md
│   ├── devlog.md
│   └── error-log.md
├── scripts\
│   └── smoke-check.mjs
└── src\
    ├── main.js
    ├── styles\
    │   └── kibimori.css
    └── modules\
        ├── casino-den.js
        ├── civ-progression.js
        ├── core-pet-ux.js
        ├── customization-studio.js
        ├── island-world.js
        ├── locals-economy.js
        ├── overcooked-lunch.js
        ├── progression-sandbox.js
        ├── rig-draw-studio.js
        ├── sims-npc-ai.js
        ├── spore-farming.js
        └── uma-race-engine.js
~~~

---

## Prerequisites & Installation
- **Node.js** (v18+ recommended; verified with Node 24.x for running `scripts/smoke-check.mjs` and local static servers).
- **Modern browser** with ES module and HTML5 Canvas support.

~~~powershell
git clone https://github.com/Templav/Kibimori.git
Set-Location "C:\Projects\Kibimori"
node .\scripts\smoke-check.mjs
~~~

---

## Usage & Controls
Start a local HTTP server (avoiding `file://` CORS/module restrictions):

~~~powershell
Set-Location "C:\Projects\Kibimori"
npx --yes serve . -l 8080
~~~

Open `http://localhost:8080` in your browser:
- **Move:** `WASD` or Arrow keys, or click/tap on the island canvas.
- **Bond & Care:** Click your companion to pet them; feed and rest them via the sidebar/cottage actions.
- **Customize:** Open the Customization / Rigging views to swap outfits, palettes, companion shapes, and island accents.
- **Save Portability:** Export and import `.json` save snapshots from the UI.

---

## Persistence, Save Data & Deferred Backend
- **Active Today:** Client-side `localStorage` persistence plus `.json` save import/export so single-player sessions work offline and on static hosts.
- **Deferred Architecture:** Turso (`kibimori-prod`) database integration and Render `server/` multiplayer/auth services are intentionally **deferred** until single-player systems stabilize. See [docs/HANDOVER.md](docs/HANDOVER.md) for connection notes and secret-handling rules (never commit tokens or credentials).

---

## Planned Features & Locks
- **Locked Sports Arenas:** **Futsal 5v5**, **8-Ball Pool**, and **Putt Party Golf** remain represented in the codebase/UI shell but are greyed out with `.planned-locked` styling and `"Planned for future update"` notices until their gameplay passes ship.
- **Future Milestones:** Tracked in [ROADMAP.md](ROADMAP.md), with historical changes in [logs/CHANGELOG.md](logs/CHANGELOG.md) and [logs/devlog.md](logs/devlog.md).

---

## Contributing
1. Fork the repository and branch off `main`.
2. Keep changes scoped to vanilla ES modules and avoid reintroducing pruned legacy trees.
3. Run `node .\scripts\smoke-check.mjs` and test the live canvas build in a browser before opening a pull request.
4. Open an issue first for major architectural changes, new minigames, or backend schema proposals.

---

## License
Distributed under the terms of the [LICENSE](LICENSE) file in this repository.
