# The Grapes Institute — Production Guide, Instructions & Master Upgrade Prompt

This document summarizes every production safeguard currently built into this codebase, step-by-step Hostinger deployment instructions, and a copy-paste **Master Prompt** for future AI upgrade sessions.

---

## 1. Current Production Status (Verified)

All automated checks pass on this codebase:
- **Build check**: `npm run build` (`node scripts/check-build.mjs`) — passes.
- **Lint check**: `npm run lint` (`node scripts/check-lint.mjs`) — 53 JS/MJS files checked, 0 missing `TGIApi` methods, 0 duplicate HTML IDs, 0 missing JS assets.
- **Automated tests**: `npm test` (`node --test tests/*.test.mjs`) — **40/40 passing** across 3 suites.
- **Health endpoint**: `GET /health` returns `{ "status": "ok", "service": "the-grapes-institute" }`.
- **Bootstrap endpoint**: `GET /api/v1/auth/bootstrap-status` reports whether first-run admin setup is required (without exposing secrets or non-admin emails).

### Key Fixes & Upgrades Included in This Version
1. **Hostinger / Reverse-Proxy Connectivity**:
   - Unified origin matching (`isOriginAllowedForRequest` in `src/security.js`) across CORS, CSRF mutation verification, and Socket.IO (`src/realtimeHub.js`) supporting apex ↔ `www.`, default ports (`:80`/`:443`), `x-forwarded-host`, `APP_URL`, and `ALLOWED_ORIGINS`.
   - Proxy-aware HTTPS detection (`isHttpsRequest` in `src/apiRoutes.js`) handling comma-separated/uppercase `x-forwarded-proto` for session cookies.
   - Socket.IO transport ordering set to `['polling', 'websocket']` for shared hosting compatibility.
   - Credentials enabled on promotional widget fallback requests (`tgi-coupon-widget.js`).
2. **Database Relationships & Migrations**:
   - Additive, MySQL 8.0 / MariaDB 10.6-safe migration `migrations/005_missing_foreign_keys_and_indexes.sql` adding 32 missing foreign keys and lookup indexes across 21 tables (documented in `DATABASE_RELATIONSHIP_REPORT.md`).
   - Automatic JSON fallback store at `data/cms-state.json` when MySQL is unavailable.
3. **Admin Dashboard Stability & First-Login Password Setup**:
   - All 18 runtime `<script>` tags embedded directly in both `AdminDashboard.html` and `AdminDashboardMobile.html` (zero duplicates, deterministic `?v=` cache-busting hashes injected by `server.js`).
   - `server.js` sends `Cache-Control: public, max-age=31536000, immutable` **only** when a `?v=` version hash is present; unversioned JS/CSS uses `max-age=300, must-revalidate`.
   - Missing/slow sub-feature panels show a clean fallback card with **Retry Section** and **Reload Dashboard** buttons instead of a blank white workspace.
   - All 7 admin sub-modules (`crud`, `file-manager`, `courses-io`, `coupons`, `course-catalog`, `offers-policies`, `users-crud`) synchronize via the `tgi:admin-control-ready` event with one-time initialization guards.
   - Missing heading titles (`master_crud`, `app_qr_manager`, `file_manager`) added.
   - Desktop sidebar `data-i18n` moved off buttons so Urdu/English translation never wipes out icons, labels, or badges.
   - UI preferences contract aligned between `src/platformControlRoutes.js` and `tgi-admin-control-center.js`, replacing nonexistent `ADMIN_STAFF` role fallback with `ADMISSIONS_OFFICER`.
   - Prominent **Set Your New Admin Dashboard Password** banner inside `<main>` whenever the logged-in admin has `password_source !== 'DASHBOARD'` (validates current password or `ADMIN_PASSCODE` server-side).
4. **Public UX Upgrades**:
   - **Cookies & Ad Transparency** banner (`public/assets/js/seo-adsense.js`) positioned at **bottom-left** on desktop (`md:left-6 md:right-auto`) and full-width on mobile.
   - **The Grapes Support Desk** (`public/assets/js/tgi-support-widget.js`) upgraded to a spacious readable window (`460×650` default), draggable by its header, dockable as a **full-height resizable right-side Aside drawer** (plus full-screen mode), with a compact horizontal quick-topics strip (`All Topics` toggle), hidden floating launcher when open, and a **Hide** button that docks a **Support** button immediately to the **left** of `#langToggleBtn`.

---

## 2. Hostinger Deployment & First-Login Checklist

> **Important**: Upload the updated project files directly from this workspace—do **not** deploy the older pre-packaged archive at `public/downloads/the-grapes-official-complete.zip`.

1. **Runtime**: Select **Node.js 20 or 22+** in Hostinger hPanel.
2. **Install & Build**:
   ```bash
   npm install --omit=dev
   npm run build
   ```
3. **Start Command**: `node server.js` (binds to `0.0.0.0` on `process.env.PORT || 3000`).
4. **Required Environment Variables** (configure in Hostinger, never commit secrets):
   - `NODE_ENV=production`
   - `APP_URL=https://yourdomain.com`
   - `ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com`
   - `JWT_SECRET` (strong random 32+ char secret)
   - `ADMIN_PASSCODE` *(optional; only if you want a temporary initial passcode before claiming a dashboard password)*
   - MySQL variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`) if using MySQL; otherwise the app runs cleanly on `data/cms-state.json`.
   - `GEMINI_API_KEY` *(only if using AI features)*.
5. **Database Migrations** (if using MySQL):
   - Apply `database.sql` for a fresh database, then run additive migrations `002` through `005` in order (or trigger them from Admin → **Safe Updates & SQL**).
6. **Clear Cache After Redeploy**:
   - Purge **LiteSpeed Cache** / **Cloudflare** cache and do a hard refresh (`Ctrl+Shift+R`) in the browser.
7. **First Admin Login**:
   - If `ADMIN_PASSCODE` is unset and the admin account has no password yet, visit `/login/Login.html` to claim your password immediately.
   - If you signed in with `ADMIN_PASSCODE` or an existing DB password, the amber **Set Your New Admin Dashboard Password** banner will appear right at the top of the Admin Dashboard—enter your current passcode/password and set a permanent personal password.
8. **Verify After Go-Live**:
   - Check `https://yourdomain.com/health` → `status: "ok"`.
   - Confirm Admin sidebar groups expand cleanly and sub-features (`All Records & Registrations (CRUD)`, `Mobile App QR & APK`, `Website File Manager`, `Courses`, `Promotions`, etc.) open with data.
   - Confirm Cookies banner appears bottom-left on desktop public pages.
   - Confirm Support Desk opens large, drags smoothly, docks right as Aside, and hides to the left of the Urdu/English button.

---

## 3. Architecture & Safety Map

- **Entry & Security**: `server.js`, `src/security.js`, `src/realtimeHub.js`, `src/registrationValidator.js`.
- **APIs**: `src/apiRoutes.js`, `src/platformControlRoutes.js`, `src/billingRoutes.js`, `src/emailOtpService.js`, `src/backupUpdateService.js`.
- **Storage**: `src/db.js`, `database.sql`, `migrations/002`–`005`, `data/cms-state.json`.
- **Admin UI**: `public/admin-dashboard/AdminDashboard.html`, `public/admin-dashboard-mobile/AdminDashboardMobile.html`, `public/assets/js/tgi-admin-*.js`.
- **Public Widgets**: `public/assets/js/tgi-support-widget.js`, `public/assets/js/seo-adsense.js`, `public/assets/js/tgi-coupon-widget.js`, `public/assets/js/tgi-i18n.js`.
- **Verification**: `scripts/check-build.mjs`, `scripts/check-lint.mjs`, `tests/*.test.mjs`.

### Rules That Must NEVER Be Broken
- Never hardcode API keys, passwords, or `ADMIN_PASSCODE` in source or client files.
- Never disable `verifySameOriginMutation`, RBAC checks, or server-side password verification.
- Never duplicate HTML `id` attributes or omit a method referenced on `window.TGIApi`.
- Never use `window.alert`, `window.confirm`, or `window.prompt`; use inline DOM UI and `textContent` (no untrusted `innerHTML`).
- Never mark unversioned `.js`/`.css` assets as `immutable`.
- Never rely solely on server-side HTML script injection for admin modules—keep script tags directly in `AdminDashboard.html` and `AdminDashboardMobile.html`.
- Always keep `npm run build`, `npm run lint`, and `npm test` (all 40+ tests) green after every change.

---

## 4. Master Prompt for Future AI Upgrades

Copy and paste the block below at the start of any future AI session:

```text
You are a senior full-stack engineer maintaining "The Grapes Institute" production web application (Node.js 22 / Express 4 / Socket.IO 4 / MySQL2 with JSON fallback at data/cms-state.json / vanilla JS + Tailwind Play CDN multi-page frontend).

FIRST, understand the architecture before editing:
- Server & security: server.js, src/security.js (isOriginAllowedForRequest, verifySameOriginMutation), src/realtimeHub.js (polling-first Socket.IO), src/apiRoutes.js (isHttpsRequest proxy-aware cookies, GET/PATCH /admin/profile), src/platformControlRoutes.js, src/db.js.
- Database migrations: database.sql and additive migrations/002..005. Any schema change must be a new numbered additive SQL migration (MySQL 8.0 / MariaDB 10.6 compatible).
- Admin Dashboard: public/admin-dashboard/AdminDashboard.html & AdminDashboardMobile.html directly include all 18 /assets/js/*.js scripts (server.js appends deterministic ?v=<hash> query params; only ?v= assets receive immutable Cache-Control).
- Admin modules communicate through window.TGIAdminControl (exposes switchAdminTab, loadPanel, showMissingPanelFallback, createPanelShell, showToast, registerLoader) and dispatch the 'tgi:admin-control-ready' CustomEvent. Sub-modules must use one-time init guards and listen for that event.
- First-login admin password setup banner lives in tgi-admin-control-center.js (shown only when GET /api/v1/admin/profile returns password_source !== 'DASHBOARD').
- Public widgets:
  * public/assets/js/seo-adsense.js: Cookies & Ad Transparency banner positioned bottom-left on desktop (md:left-6 md:right-auto).
  * public/assets/js/tgi-support-widget.js: Draggable floating support desk with resizable right-side full-height Aside drawer, full-screen toggle, collapsible quick topics, and Hide button that docks a Support button directly to the left of #langToggleBtn.

STRICT ENGINEERING & SECURITY RULES:
1. Make surgical edits only—preserve existing working features, design tokens (#14213D, #881349, #B43F71, #15803D, #FAF9F6), bilingual EN/UR support, and all API contracts.
2. Never hardcode secrets/passwords, never weaken CSRF/CORS/RBAC/cookie protections, and never expose ADMIN_PASSCODE, hashes, or internal hostnames to clients.
3. Never use window.alert/confirm/prompt or untrusted innerHTML; use safe DOM creation with textContent.
4. Preserve zero duplicate HTML IDs and keep all window.TGIApi client calls backed by real routes.
5. Keep desktop sidebar data-i18n attributes on inner label <span> elements (never on the outer <button> containing icons/badges).
6. For Hostinger compatibility: keep polling-first Socket.IO, proxy-aware x-forwarded-proto/x-forwarded-host handling, and non-immutable caching for unversioned static assets.
7. Do NOT add new npm dependencies unless strictly necessary.

VERIFICATION REQUIRED BEFORE FINISHING:
1. Run `npm run build` and `npm run lint` (0 errors, 0 duplicate IDs, 0 missing TGIApi methods, 0 missing JS assets).
2. Run `npm test` and confirm all automated tests pass (40/40+ passing).
3. Verify affected pages/endpoints and summarize changes concisely in plain language with key safeguards preserved.

MY REQUEST FOR THIS SESSION:
[DESCRIBE YOUR NEW FEATURE, FIX, OR UPGRADE HERE]
```
