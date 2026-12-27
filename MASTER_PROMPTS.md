# Master Prompts Library — The Grapes Institute

Copy and paste the right prompt below whenever you start a new AI session to upgrade, debug, audit, or deploy this repository without losing existing fixes or security safeguards.

---

## 1. Universal Upgrade Master Prompt (Use for Most Sessions)

```text
You are a senior full-stack engineer maintaining "The Grapes Institute" production web application (Node.js 22 / Express 4 / Socket.IO 4 / MySQL2 with JSON fallback at data/cms-state.json / vanilla JS + Tailwind Play CDN multi-page frontend).

ARCHITECTURE SUMMARY:
- Server & security: server.js, src/security.js (isOriginAllowedForRequest, verifySameOriginMutation), src/realtimeHub.js (polling-first Socket.IO), src/apiRoutes.js (isHttpsRequest proxy-aware cookies, GET/PATCH /admin/profile), src/platformControlRoutes.js, src/db.js.
- Database migrations: database.sql and additive migrations/002..005. Every schema change must be a new numbered additive SQL migration (MySQL 8.0 / MariaDB 10.6 compatible).
- Admin Dashboard: public/admin-dashboard/AdminDashboard.html & AdminDashboardMobile.html directly embed all 18 /assets/js/*.js scripts (server.js injects deterministic ?v=<hash> query params; only ?v= assets get immutable Cache-Control).
- Admin coordination: window.TGIAdminControl exposes switchAdminTab, loadPanel, showMissingPanelFallback, createPanelShell, showToast, and registerLoader, and dispatches 'tgi:admin-control-ready'. All sub-modules use one-time init guards and listen for that event.
- First-login password setup banner: tgi-admin-control-center.js (shown only when GET /api/v1/admin/profile returns password_source !== 'DASHBOARD').
- Public widgets:
  * public/assets/js/seo-adsense.js — Cookies & Ad Transparency banner positioned bottom-left on desktop (md:left-6 md:right-auto).
  * public/assets/js/tgi-support-widget.js — Draggable floating Support Desk with resizable full-height right-side Aside drawer, full-screen toggle, compact quick-topics strip, and Hide button that docks a Support button immediately to the left of #langToggleBtn.

STRICT ENGINEERING & SECURITY RULES:
1. Make surgical edits only—preserve working features, design tokens (#14213D, #881349, #B43F71, #15803D, #FAF9F6), bilingual EN/UR support, and all existing API contracts.
2. Never hardcode secrets/passwords, never weaken CSRF/CORS/RBAC/cookie protections, and never expose ADMIN_PASSCODE, hashes, or internal hostnames to clients.
3. Never use window.alert/confirm/prompt or untrusted innerHTML; use safe DOM creation with textContent.
4. Preserve zero duplicate HTML IDs and keep all window.TGIApi calls backed by real routes.
5. Keep desktop sidebar data-i18n attributes on inner label <span> elements (never on the outer <button>).
6. Keep polling-first Socket.IO, proxy-aware x-forwarded-proto/x-forwarded-host handling, and non-immutable caching for unversioned static assets.
7. Do NOT add new npm dependencies unless strictly necessary.

VERIFICATION REQUIRED:
1. Run `npm run build` and `npm run lint` (0 errors, 0 duplicate IDs, 0 missing TGIApi methods, 0 missing JS assets).
2. Run `npm test` and confirm all automated tests pass (40/40+).
3. Summarize changes concisely in plain language with key safeguards preserved.

MY REQUEST:
[DESCRIBE YOUR NEW FEATURE, FIX, OR UPGRADE HERE]
```

---

## 2. New Feature Prompt

```text
Follow UPGRADE_AND_DEPLOYMENT_GUIDE.md and MASTER_PROMPTS.md strictly.
Add this new feature end-to-end (backend API + validation + RBAC + DB/JSON fallback persistence + desktop & mobile UI + bilingual EN/UR labels + automated test coverage):

FEATURE:
[DESCRIBE FEATURE, WHO CAN ACCESS IT, AND EXPECTED FLOW]

Requirements:
- Add server-side validation, RBAC checks, and audit logging.
- If adding database columns or tables, add migrations/006_<name>.sql (additive & safe for MySQL 8.0 / MariaDB 10.6) and mirror it in src/db.js.
- If adding an Admin Dashboard tab/module, register it directly in BOTH AdminDashboard.html and AdminDashboardMobile.html, add its title to activateAdminTab, wire it through window.TGIAdminControl + 'tgi:admin-control-ready', and never leave a blank panel fallback.
- Verify with `npm run build`, `npm run lint`, and `npm test` (all passing).
```

---

## 3. Bug Fix & Production Debugging Prompt

```text
Follow UPGRADE_AND_DEPLOYMENT_GUIDE.md and MASTER_PROMPTS.md strictly.
Diagnose the root cause BEFORE editing code, then apply the smallest safe fix for:

ISSUE:
[DESCRIBE SYMPTOMS, PAGE/URL, USER ROLE, AND SCREENSHOT/ERROR]

Requirements:
- Reproduce and verify the root cause directly in code or tests.
- Check both desktop and mobile pages, plus Hostinger reverse-proxy behavior (apex/www., x-forwarded-proto, x-forwarded-host, ?v= asset caching).
- Do not overwrite unrelated working code or weaken security checks.
- Verify with `npm run build`, `npm run lint`, and `npm test`.
```

---

## 4. Database Schema & Migration Prompt

```text
Follow UPGRADE_AND_DEPLOYMENT_GUIDE.md and DATABASE_RELATIONSHIP_REPORT.md.
Create the next numbered additive SQL migration in migrations/ (starting after 005_missing_foreign_keys_and_indexes.sql) for:

CHANGE:
[DESCRIBE NEW TABLES, COLUMNS, FOREIGN KEYS, OR INDEXES]

Requirements:
- Must be safe and additive for MySQL 8.0 and MariaDB 10.6 (no destructive DROP TABLE/COLUMN).
- Mirror the new fields/relationships inside src/db.js so the automatic JSON fallback store stays in sync.
- Update DATABASE_RELATIONSHIP_REPORT.md and confirm listMigrationFiles() reports additive_safe: true.
- Verify with `npm run build`, `npm run lint`, and `npm test`.
```

---

## 5. Security & Pre-Hostinger Release Audit Prompt

```text
Follow UPGRADE_AND_DEPLOYMENT_GUIDE.md.
Run a pre-deployment security and release check on this repository before uploading to Hostinger:
1. Confirm no hardcoded secrets, API keys, passwords, or ADMIN_PASSCODE values appear in source or client JS.
2. Confirm CORS, verifySameOriginMutation, RBAC middleware, and proxy-aware Secure session cookies remain enforced.
3. Confirm AdminDashboard.html and AdminDashboardMobile.html directly embed all runtime scripts with zero duplicates and deterministic ?v= hashes.
4. Confirm unversioned JS/CSS assets do not send immutable Cache-Control headers.
5. Run `npm run build`, `npm run lint`, and `npm test` and report exact pass/fail counts plus any blockers.
```

---

## 6. Compare & Merge From Another GitHub Version Prompt

```text
Compare this workspace carefully against [GITHUB_REPO_URL] before editing any file:
1. Clone the target repo into a temporary folder outside the workspace (e.g., /tmp/compare-repo) and remove it when finished.
2. Check git branches, latest commits, added files, and diffs against this workspace.
3. Report ONLY features genuinely missing from this version—do NOT revert or overwrite fixes in this workspace (Hostinger proxy/origin/cookie fixes, migration 005, admin dashboard script embedding & password setup banner, bottom-left cookie banner, and draggable/aside/hideable support widget).
4. Merge only the requested missing features, then verify with `npm run build`, `npm run lint`, and `npm test`.
```
