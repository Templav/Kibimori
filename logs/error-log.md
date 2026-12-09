# Kibimori Error Log - `pre-alpha-0.5.2` Cutover

**Date:** 2026-12-10  
**Environment:** Windows PowerShell, Node.js `v24.21.0`, local static server at `http://localhost:5500`

---

## Error Records

### ERR-001: `Uncaught ReferenceError: getCurrentUser is not defined` (`main.js:72:17`)
- **Context:** Browser startup after moving `accountManager.js` to `_archive/future-backend/`.
- **Cause:** Leftover `getCurrentUser()` call in `js/main.js`.
- **Fix:** Replaced `getCurrentUser()` references in `js/main.js` with `null` / guest fallbacks.

### ERR-002: PowerShell `Select-Object -Index` Conversion Error
- **Context:** Inspecting line slice in `js/main.js`.
- **Cause:** Passed `65..78` instead of `@(65..77)` to `-Index`.
- **Fix:** Used `@(65..77)` array indexing.

### ERR-003: `Uncaught ReferenceError: getCurrentUser is not defined` (`state.js:14:14` via `loadGame` at `state.js:150:15`)
- **Context:** Game state load during startup.
- **Cause:** `getActiveSaveKey` in `js/core/state.js` still referenced `getCurrentUser`.
- **Fix:** Updated `getActiveSaveKey` and `getCurrentUser` expressions in `js/core/state.js` to default to `GUEST_SAVE_KEY`.

### ERR-004: `AudioContext` Autoplay Warning (`audio.js:198`)
- **Context:** Page load before any user interaction.
- **Cause:** Browser blocked starting/resuming `AudioContext` prior to a user gesture.
- **Fix:** Deferred `AudioContext` creation/resumption in `js/core/audio.js` until `pointerdown` or `keydown`. *(Any `player.ts` warning comes from a browser extension, not Kibimori.)*

### ERR-005: `Uncaught ReferenceError: setupProfileModal is not defined` (`main.js:387:22`)
- **Context:** Initializing UI modals in `js/main.js` after archiving `profileModal.js`.
- **Cause:** Unremoved/unstubbed `setupProfileModal(...)` call.
- **Fix:** Stubbed `setupProfileModal` to route to `showBackendPendingModal`.

### ERR-006: `Uncaught TypeError: null is not a function` (`main.js:387:26`)
- **Context:** Immediately after replacing `setupProfileModal` with `null`.
- **Cause:** Token replacement left `null(...)` callable syntax.
- **Fix:** Restored clean `js/main.js` from Git and removed/stubbed `setupProfileModal` cleanly.

### ERR-007: `SyntaxError`s in `js/main.js` (`Unexpected token 'null'`, `':'`, `')'`)
- **Context:** Running `node .\scripts\smoke-check.mjs`.
- **Cause:** Regex replacements left stray `null`, `:`, or `)` tokens; direct `node --check js/main.js` on `.js` without module flag also showed `Cannot use import statement outside a module`.
- **Fix:** Restored `js/main.js` from Git history, applied clean patches, and verified with `.mjs` syntax checks and `smoke-check.mjs`.

### ERR-008: `SyntaxError`s in `js/ui/mainMenu.js` (`Illegal return statement`, `Unexpected token '}'`, `Missing } in template expression`, `Unexpected token ')'`, `Unexpected end of input`)
- **Context:** Running `node .\scripts\smoke-check.mjs`.
- **Cause:** Earlier edits removed closing braces on helper functions (`loadSavedFeedback`, `getFeedbackAntiSpamState`, `recordFeedbackAntiSpam`, `updateRoomBadge`), left an unclosed template expression in `account-strip`, and left stray `};` / `)` lines.
- **Fix:** Restored missing braces, repaired `account-strip`, and removed stray closing tokens.

### ERR-009: PowerShell Quote Parsing in Inline `node -e` & Missing `logs` Folder Check
- **Context:** Running inline JS containing escaped HTML quotes in PowerShell, and running `Get-ChildItem .\logs` before `logs` existed.
- **Cause:** PowerShell quote escaping in inline strings and running `Get-ChildItem .\logs` on a non-existent directory.
- **Fix:** Used single-quoted PowerShell here-strings (`@' ... '@`) and created `logs` before listing or moving log files.