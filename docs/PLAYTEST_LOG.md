# Kibimori - Dev & Issue Log

## Current State
- Version: pre-alpha-0.5.2 (local branch, unpublished).
- Backend & account modules are archived under _archive/future-backend/ and gated in the UI by backendPendingModal.js.
- smoke-check.mjs passes across 61 ES modules and HTTP 200 on http://localhost:5500.

## Resolved Issues
- Fixed README.md truncation and .gitignore path/newline formatting.
- Removed stale imports pointing to moved auth, accountManager, and profileModal modules.
