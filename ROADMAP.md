# Kibimori — Long-Term Development Roadmap

**Active Branch:** `main`  
**Current Milestone:** `pre-alpha-0.5.2` (Static Front-End Build & Backend Gating)  
**Last Updated:** 2026-12-10

---

## Vision

Kibimori is a multiplayer ES-module web game blending cozy town/farm life-sim routines with short mini-games, player-drawn companions interpreted via AI, real-time day and seasonal cycles, shared/co-op rooms, and player-driven trading and auction mechanics, supported by custom hand-drawn art and audio/SFX.

---

## Phase 0: `pre-alpha-0.5.2` — Static Front-End Stabilization & Backend Gating (Current on `main`)

- **Archive Unready Backend Surface:** Keep server, auth, account slot, profile/friends, and trade/parcel modules isolated in `_archive/future-backend/` so `main` runs standalone on `http://localhost:5500`.
- **Backend Pending Modal Gating:** Route unimplemented backend actions (`Sign In`, `Sign Up`, `Report Bug / Feedback`, `Gift / Trade`, and `Profile & Friends`) through `js/ui/backendPendingModal.js` with `.backend-pending-btn` styling.
- **Gesture-Gated Audio & Clean Imports:** Defer `AudioContext` creation and resumption until `pointerdown` or `keydown` in `js/core/audio.js`, and maintain explicit top-level ES module imports across `js/main.js` and `js/ui/mainMenu.js`.
- **Local Save Export & Smoke Check:** Provide `downloadSaveFile()` in `js/core/state.js` and enforce `scripts/smoke-check.mjs` across all 61 ES modules.

---

## Phase 1: `alpha-0.6.x` — Core Single-Player & Co-Op Loop

- **World, Clock & Season Progression:** Refine real-time clock ticks, season changes, camera tracking, and scene transitions across `js/main.js` and core modules.
- **Farming, Gathering & Local Saves:** Stabilize planting, crop growth, harvesting, tool actions, inventory state, and local guest save persistence (`loadGame`, `saveGame`, `downloadSaveFile`) in `js/core/state.js`.
- **Settings & Keybind Polish:** Finalize audio pack switching, volume sliders, and customizable keybindings (`DEFAULT_KEYBINDS`, `KEYBIND_META`, `formatKeyLabel`) with reliable reset and conflict handling.
- **Multiplayer Room Stability:** Harden room hosting/joining, peer synchronization, and room badge updates (`updateRoomBadge`) in `js/coop/multiplayer.js` and `js/ui/mainMenu.js`.

---

## Phase 2: `alpha-0.7.x` — AI-Interpreted Player-Drawn Pets & Mini-Games

- **Sketch-to-Pet Pipeline:** Build the canvas sketch pad, stroke normalization, and AI interpretation flow that converts player drawings into pets with traits, animations, and rig/visual assets.
- **Pet Care & Memory:** Implement feeding, daily routines, mood/bond progression, and memory entries (`pushMemory`).
- **Mini-Games & Pet Racing Arena:** Add short party/arcade mini-games and a pet racing arena with clear rules, timers, and rewards.
- **Art & Audio Integration:** Integrate hand-drawn background layers, character/pet rigs, and custom music/SFX cues across scenes and UI states.

---

## Phase 3: `beta-0.8.x` — Backend Service, Accounts & Cloud Saves

- **Backend Server Bring-Up:** Stand up the backend service from `_archive/future-backend/` with environment configuration, health checks, structured logging, and rate limiting.
- **Authentication & Accounts:** Restore sign-up, sign-in, sign-out, session handling, recovery flows, and account deletion cleanly without breaking guest mode.
- **Cloud Save Slots & Sync:** Support guest-to-account save migration, cloud save slots, conflict resolution, and local JSON export/import backups.
- **Bug & Feedback Intake:** Connect `Report Bug / Feedback` to a real intake endpoint with diagnostic snapshots and anti-spam controls.

---

## Phase 4: `beta-0.9.x` — Social Profiles, Trading & Player Auction House

- **Player Profiles & Friends:** Restore profile views, friend lists/requests, presence indicators, and privacy controls.
- **Gifting & Direct Trading:** Restore item/pet gifting, trade offers, parcel delivery/claiming, and atomic server-side validation to prevent duplication or race conditions.
- **Player Auction House:** Activate listings, bidding/buyout flows, auction durations, escrow handling, and economy balancing (`auctionHouse.js`) with anti-exploit checks.

---

## Phase 5: `v1.0.0+` — Release Hardening, Security & Live Operations

- **Security & Economy Audit:** Harden API auth, input sanitization, trade/auction atomicity, realtime message bounds, and client error boundaries.
- **Performance & Cross-Browser QA:** Profile frame pacing, asset loading, memory stability over long sessions, and behavior across Chromium, Firefox, and Edge.
- **Release & Live Cadence:** Use semantic versioning, automated smoke and integration checks, staged releases, seasonal events, and ongoing bug triage.
