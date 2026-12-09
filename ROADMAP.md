# Kibimori - Long-Term Development Roadmap

**Current Milestone:** `pre-alpha-0.5.2` (Static Front-End Build and Backend Gating)  
**Last Updated:** 2026-12-10

---

## Vision Overview

Kibimori is a multiplayer ES-module web game blending cozy life-sim and town/farm routines with rapid mini-game bursts, player-drawn companions interpreted via AI, real-time day and season cycles, shared/co-op spaces, and player-driven trade and auction mechanics - backed by custom hand-drawn artwork and original audio/SFX.

---

## Phase 0: `pre-alpha-0.5.2` - Static Front-End Stabilization & Backend Gating (Current)

- **Archive Unready Backend Surface:** Isolate server, authentication, account slot, profile/friends, and trading/parcel modules under `_archive/future-backend/` so the static front-end runs standalone without requiring a live backend.
- **UI Gating & Pending Modal:** Route unimplemented backend entry points (`Sign In`, `Sign Up`, `Report Bug / Feedback`, `Gift / Trade`, and `Profile & Friends`) through `backendPendingModal.js` and style gated buttons with `.backend-pending-btn`.
- **Browser Audio & Runtime Hygiene:** Defer `AudioContext` creation and resumption until after a verified user gesture (`pointerdown` or `keydown`) to prevent autoplay warnings; ensure zero `ReferenceError` or `TypeError` crashes when account/profile modules are archived.
- **Automated Static Gate:** Maintain `scripts/smoke-check.mjs` to validate ES module syntax, named imports/exports, manifest JSON, and HTTP 200 delivery at `http://localhost:5500`.

---

## Phase 1: `alpha-0.6.x` - Core Single-Player & Co-Op Loop

- **World, Clock & Season Progression:** Stabilize real-time clock ticks, season changes, camera behavior, and scene transitions across `js/main.js` and core modules.
- **Farming, Gathering & Local Saves:** Complete planting, crop growth, harvesting, tool actions, inventory state, and local guest save persistence (`loadGame` / `saveGame`) in `js/core/state.js`.
- **Settings & Keybind Management:** Refine audio pack switching, volume controls, and customizable keybindings (`DEFAULT_KEYBINDS`, `KEYBIND_META`, `formatKeyLabel`) with reliable reset and conflict handling.
- **Multiplayer Room Stability:** Harden host/join session flows, peer synchronization, and room badge updates (`updateRoomBadge`) in `js/coop/multiplayer.js` and `js/ui/mainMenu.js`.

---

## Phase 2: `alpha-0.7.x` - AI-Interpreted Player-Drawn Pets & Mini-Games

- **Sketch-to-Pet Pipeline:** Build the drawing canvas, stroke processing, and AI interpretation flow that turns player drawings into pets with distinct traits, animations, and rig/visual assets.
- **Pet Care & Memory:** Implement feeding, daily care routines, mood/bond tracking, and memory entries (`pushMemory`).
- **Mini-Games & Pet Racing Arena:** Add short mini-games and a pet racing arena with clear rules, match flow, and rewards.
- **Art & Audio Integration:** Integrate hand-drawn background layers, character/pet rigs, and custom music/SFX cues across scenes and UI states.

---

## Phase 3: `beta-0.8.x` - Backend Service, Accounts & Cloud Saves

- **Backend Server Bring-Up:** Stand up the backend service from `_archive/future-backend/` with environment configuration, health checks, structured logging, and rate limiting.
- **Authentication & Account Lifecycle:** Restore sign-up, sign-in, sign-out, session handling, account recovery, and account deletion cleanly behind feature/environment flags.
- **Cloud Save Slots & Sync:** Support guest-to-account save migration, multi-slot cloud saves, version/conflict resolution, and offline fallback queues.
- **Bug & Feedback Intake:** Connect `Report Bug / Feedback` to a persistent submission endpoint with diagnostic metadata and anti-spam controls.

---

## Phase 4: `beta-0.9.x` - Social Profiles, Trading & Player Auction House

- **Player Profiles & Friends:** Restore profile modals/views, friend lists/requests, presence status, and privacy settings.
- **Gifting & Direct Trading:** Restore item/pet gifting, trade offers, parcel delivery/claiming, and atomic server-side validation to prevent item duplication or race conditions.
- **Player Auction House:** Activate listings, bidding/buyout flows, auction durations, escrow handling, and economy balancing (`auctionHouse.js`) with anti-exploit checks.

---

## Phase 5: `v1.0.0+` - Release Hardening, Security & Live Operations

- **Security & Economy Audit:** Review API auth, input sanitization, trade/auction atomicity, realtime message limits, and client error boundaries.
- **Performance & Cross-Browser QA:** Profile frame rates, asset loading times, memory stability over long sessions, and behavior across major browsers.
- **Release & Live Cadence:** Use semantic versioning, automated smoke and integration checks, staged releases, seasonal events, and ongoing bug triage.