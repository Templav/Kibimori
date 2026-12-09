# Kibimori

**Default Branch:** `main` (Includes `pre-alpha-0.5.2` Static Front-End & Backend Gating)  
**Local Server:** `http://localhost:5500`  
**Last Updated:** 2026-12-10

---

## Overview

Kibimori is a multiplayer ES-module web game combining cozy life-sim and town/farm routines with mini-games, player-drawn companions interpreted via AI, real-time day and season progression, co-op rooms, and trade/auction mechanics, paired with hand-drawn art and custom audio/SFX.

`main` now carries the latest `pre-alpha-0.5.2` static front-end build: unready backend, account, authentication, profile/friends, and trade/parcel modules remain isolated under `_archive/future-backend/`, backend-dependent UI controls open a closable pending modal via `backendPendingModal.js`, `AudioContext` waits for a user gesture in `js/core/audio.js`, and players can export their save state locally via `downloadSaveFile()`.

---

## Quick Start

1. Open a terminal in `C:\Projects\Kibimori`.
2. Start the static server on port `5500`:
   python -m http.server 5500
3. Open `http://localhost:5500` in your browser.
4. Run the smoke gate:
   node .\scripts\smoke-check.mjs

---

## Repository Layout

- `index.html` — Entry markup, HUD/menu mounts, and gated backend triggers (`.backend-pending-btn`).
- `js/main.js` — Application lifecycle, world/clock/camera/audio setup, multiplayer session wiring, and main menu setup.
- `js/core/` — Core state (`state.js` with `downloadSaveFile`), audio (`audio.js` with gesture-gated `AudioContext`), camera, clock, settings, credits data, and rigs.
- `js/ui/` — Main menu (`mainMenu.js`), input bindings (`inputBindings.js`), and `backendPendingModal.js`.
- `js/coop/` & `js/economy/` — Multiplayer room session logic and auction house mechanics.
- `_archive/future-backend/` — Archived server, auth, account slot, profile/friends, and trading modules for later backend phases.
- `scripts/smoke-check.mjs` — Validates all 61 ES modules, named exports/imports, manifest JSON, and HTTP 200 at `http://localhost:5500`.
- `logs/` — Consolidated development log (`logs/devlog.md`), error log (`logs/error-log.md`), and session log files.
- `roadmap.md` & `changelog.md` — Long-term development roadmap and release changelog.
