# Kibimori - Full Session & Change Log

## 1. GitHub Pages & Repo Description Prep
- Planned initial push to GitHub, enabling GitHub Pages from branch main (/ root), and sharing the playtest link.
- Refined the GitHub repo description to remove AI mentions and avoid spoiling game features, keeping it short and intriguing.
- Handled PowerShell lacking gh CLI by updating description and website URL directly in GitHub repo About settings.

## 2. Accounts, Security, Profiles, 5 Save Slots, Trophies, Friends & Trading
- Built account sign-up (recovery email, username, password, confirm password) and sign-in (username/email + password) with salted SHA-256 hashing and failed-login lockouts.
- Added #4-character username tags (such as #1213, #AS31, #N1K4), an Early OG Playtester badge, email confirmation token with 'Thank you for playtesting my game in its early stages :)', account deletion, up to 5 save slots per account, trophies/awards, profile character card customization, friends list/invites, and gifting/trading.
- Grouped top HUD controls into folder menus, added a quick basic tutorial, removed the optional VLM URL field, and added rate-limited / duplicate-checked bug and feedback reporting.

## 3. Backend Server & Hosting Options
- Created server/index.js (Node HTTP server serving static assets and /api/* routes backed by server/data/kibimori_db.json) and js/core/backendClient.js.
- Reviewed hosting options: local/LAN, tunnels, cloud Node hosts (Render, Railway, Fly.io), static front-end + separate backend, and 24/7 VPS/Oracle Cloud Always Free with persistent disk and pm2.

## 4. Logs, Versioning & Branch Hygiene
- Consolidated log files, moved legacy logs into docs/, and set version to pre-alpha-0.5.2 in VERSION.json.
- Fixed README.md truncation and .gitignore path/newline issues (removing accidental C:\\Projects\\Kibimor.gitignore and ignoring server/data/).
- Created and committed to local branch pre-alpha-0.5.2 without pushing to GitHub.

## 5. Greyed-Out Backend Gate & Import Cleanup
- Moved backend, account, and trade modules into _archive/future-backend/ so active static gameplay stays clean while code is preserved for future server setup.
- Added js/ui/backendPendingModal.js and .backend-pending-btn styling so Sign In, Sign Up, Report Bug / Feedback, and Gift / Trade appear greyed out and open a closable notice ('Feature not implemented yet, backend server still has to be set up.').
- Cleaned leftover imports in js/core/state.js, js/main.js, and js/ui/mainMenu.js until scripts/smoke-check.mjs passed across all 61 ES modules.
