# Changelog

All notable changes to **Kibimori** are recorded here.

## [pre-alpha-0.5.2] - 2026-12-10

### Changed
- **Backend Archiving:** Moved backend, account, auth, profile modal, and trade modules into `_archive/future-backend/` so the `pre-alpha-0.5.2` build runs as a self-contained static front-end.
- **Backend-Pending UI Gating:** Added `js/ui/backendPendingModal.js` and `.backend-pending-btn` styling/handlers for `Sign In`, `Sign Up`, `Report Bug / Feedback`, `Gift / Trade`, and `Profile & Friends`.
- **Gesture-Gated AudioContext:** Updated `js/core/audio.js` to defer `AudioContext` creation and resumption until after a user gesture (`pointerdown` or `keydown`), preventing pre-gesture autoplay warnings.
- **Static Module Compatibility:** Kept `"type": "module"` in `package.json` for Node ESM checks and replaced archived account/profile/trade calls in `js/main.js`, `js/core/state.js`, `js/ui/mainMenu.js`, and `js/ui/inputBindings.js` with safe guest/pending fallbacks.

### Fixed
- Fixed `Uncaught ReferenceError: getCurrentUser is not defined` in `js/main.js` and `js/core/state.js` (`getActiveSaveKey` -> `loadGame`).
- Fixed `Uncaught ReferenceError: setupProfileModal is not defined` and `Uncaught TypeError: null is not a function` in `js/main.js`.
- Fixed syntax and brace/template errors in `js/main.js` and `js/ui/mainMenu.js` (restoring missing closing braces on `loadSavedFeedback`, `getFeedbackAntiSpamState`, `recordFeedbackAntiSpam`, and `updateRoomBadge`, repairing the `account-strip` block, and removing stray tokens).
- Verified all 61 ES modules, named imports/exports, manifest JSON, and HTTP 200 at `http://localhost:5500` via `node .\scripts\smoke-check.mjs`.