# Kibimori Error & Debugging Log

Engineering log of issues, root causes, fixes, and verification steps for **Kibimori**.

## ERR-001: Git Commit Rejected Due to Missing Author Identity
- **Date:** 2026-12-09
- **Environment:** Windows PowerShell, Git (`C:\Projects\Kibimori`)
- **Symptom:** `git commit` failed with `Author identity unknown` and `fatal: unable to auto-detect email address`.
- **Root Cause:** Git `user.name` and `user.email` were not configured globally or locally on the workstation.
- **Resolution:** Set `user.name` and `user.email` via `git config --global`, then committed staged changes.
- **Verification:** Checked `git config --global --list` and confirmed commit creation in `git log -n 1`.

## ERR-002: Empty Files Committed on Initial Populate Attempt
- **Date:** 2026-12-09
- **Environment:** Git `main` branch (`e8c0aaf`)
- **Symptom:** Commit succeeded with 0 content lines in files that had not yet been written.
- **Root Cause:** New files were created and committed before writing contents in VS Code.
- **Resolution:** Write file contents locally, verify in browser and `git diff`, and push updates.
- **Verification:** Checked `git status` and `git diff` prior to committing.

## ERR-003: `mkdir` and `New-Item` `ResourceExists` During Module Setup
- **Date:** 2026-12-09
- **Environment:** Windows PowerShell (`C:\Projects\Kibimori`)
- **Symptom:** `New-Item` failed with `ResourceExists` / `WriteError` on `css\`, `js\`, and module `.js` files.
- **Root Cause:** Directories and target files already existed on disk.
- **Resolution:** Audited existing files with `Get-ChildItem` and used `New-Item -ItemType Directory -Force` for folders.
- **Verification:** Confirmed all expected paths under `C:\Projects\Kibimori` via `Get-ChildItem`.