# Kibimori Error Log — `pre-alpha-0.5.2`

**Date:** 2026-12-10  
**Environment:** Windows PowerShell, Node.js `v24.21.0`, local static server at `http://localhost:5500`

---

## Resolved Issues

### ERR-001: `Uncaught ReferenceError: getCurrentUser is not defined` (`main.js:72:17`)
- **Fix:** Replaced `getCurrentUser()` calls in `js/main.js` with safe guest/null fallbacks after archiving `accountManager.js`.

### ERR-002: PowerShell `Select-Object -Index` Range Argument Error
- **Fix:** Passed `@(65..77)` instead of `65..78` to `-Index`.

### ERR-003: `Uncaught ReferenceError: getCurrentUser is not defined` (`state.js:14:14` via `loadGame` at `state.js:150:15`)
- **Fix:** Updated `getActiveSaveKey` and `getCurrentUser` references in `js/core/state.js` to fall back cleanly to the guest save key.

### ERR-004: `AudioContext` Autoplay Warning (`audio.js:198`)
- **Fix:** Gated `AudioContext` initialization and `.resume()` in `js/core/audio.js` behind `pointerdown` / `keydown`. *(Any `player.ts` message in DevTools originates from a browser extension, not Kibimori.)*

### ERR-005 & ERR-006: `ReferenceError: setupProfileModal is not defined` & `TypeError: null is not a function` (`main.js:387`)
- **Fix:** Restored clean `js/main.js` from Git history and replaced `setupProfileModal` cleanly with a safe stub.

### ERR-007: `SyntaxError`s in `js/main.js` During Multi-Pass Edits
- **Fix:** Restored clean `js/main.js` from commit `161ceb7`, applied targeted patches, and verified via ESM checks and `scripts/smoke-check.mjs`.

### ERR-008: `SyntaxError`s in `js/ui/mainMenu.js`
- **Fix:** Restored missing closing braces on helper functions, fixed `account-strip` markup, removed stray tokens, and verified with `smoke-check.mjs`.

### ERR-009: Missing `logs` Directory on `Get-ChildItem .\logs`
- **Fix:** Created `logs` with `New-Item -ItemType Directory -Path $logsDir -Force` before moving or listing files.

### ERR-010 & ERR-011: Missing Top-Level Imports in `js/ui/mainMenu.js` (`CREDITS_DATA`, `showBackendPendingModal`, `playUiClick`)
- **Fix:** Restored top-level imports for `CREDITS_DATA`, `showBackendPendingModal`, and `UI_SFX_PACKS` / `applyAudioSettings` / `playUiClick`.
