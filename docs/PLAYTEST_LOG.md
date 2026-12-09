# Kibimori — Dev & Issue Log (Merged)

## Recent Development Notes
- **Account & Save Slots:** Added `#4-char` player tags, recovery email sign-up/sign-in, 5 save slots per account, OG playtester badge, trophies, and friends list/invites.
- **Economy & Social:** Added gift parcels, player trade proposals, town bartering, and anti-spam feedback rate limiting.
- **UI & Controls:** Grouped top HUD actions into collapsible folder menus, added custom keybind rebinding in Settings, and added a concise quick starter guide.
- **Backend Prep (`server/index.js`):** Built standalone Node HTTP/JSON API for future deployment; intentionally not published yet.

## Resolved & Tracked Issues
- **Resolved — Broken `./storage.js` import in orphaned `js/ui.js`:** Quarantined unused legacy root script so `smoke-check.mjs` passes module import validation.
- **Resolved — Node v24 `undici` assertion during local HTTP checks:** Switched `scripts/smoke-check.mjs` to `node:http` with response stream draining.
- **Resolved — Missing HUD/modal DOM IDs in `index.html`:** Rebuilt `index.html` with all HUD buttons, folder menus, overlays, and modals, and added DOM ID verification to `smoke-check.mjs`.
- **Tracked — Client-side vs. server persistence:** Browser storage works offline/statically, while `server/index.js` writes to `server/data/kibimori_db.json` when run locally or on a future host.