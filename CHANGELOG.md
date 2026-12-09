# Changelog

All notable changes to **Kibimori** are recorded in this file.

## [0.5.2-pre-alpha.2] (`pre-alpha-0.5.2`) — 2026-12-10

### Added
- **Local Save File Export (`downloadSaveFile`):** Added `downloadSaveFile(state, customFilename)` in `js/core/state.js` so players can export a local `.json` save snapshot without a backend.
- **Consolidated Logs & Docs:** Created `logs/` (`logs/devlog.md`, `logs/error-log.md`) and updated `README.md`, `roadmap.md`, and `changelog.md`.

### Changed
- **Merged `pre-alpha-0.5.2` into `main`:** Promoted all `pre-alpha-0.5.2` stabilization changes onto `main` and removed the temporary `pre-alpha-0.5.2` branch locally and on `origin`.
- **Backend Archiving & Pending Modal Gating:** Isolated unready backend, auth, account slot, profile/friends, and trade modules under `_archive/future-backend/` and routed `Sign In`, `Sign Up`, `Report Bug / Feedback`, `Gift / Trade`, and `Profile & Friends` through `js/ui/backendPendingModal.js`.
- **Gesture-Gated `AudioContext`:** Deferred `AudioContext` initialization and resumption in `js/core/audio.js` until after a user gesture (`pointerdown` or `keydown`).

### Fixed
- Resolved `ReferenceError: getCurrentUser is not defined` in `js/main.js` and `js/core/state.js`.
- Resolved `ReferenceError: setupProfileModal is not defined` and `TypeError: null is not a function` in `js/main.js`.
- Resolved `ReferenceError: CREDITS_DATA is not defined`, `showBackendPendingModal is not defined`, and `playUiClick is not defined` in `js/ui/mainMenu.js` and repaired brace closures and stray tokens.
- Verified all 61 ES modules, named exports/imports, manifest JSON, and HTTP 200 at `http://localhost:5500` via `node .\scripts\smoke-check.mjs`.
