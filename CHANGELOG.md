# Changelog

## Version 4.1.0 — Hostinger Reliability, Admin Stability & UX Upgrades
- **Hostinger & Reverse-Proxy Connectivity**: Unified origin checks (`isOriginAllowedForRequest` in `src/security.js`) across CORS, CSRF mutation verification, and Socket.IO (`src/realtimeHub.js`) with apex ↔ `www.` and default port normalization; added `isHttpsRequest` proxy-aware HTTPS detection in `src/apiRoutes.js`; ordered Socket.IO transports `['polling', 'websocket']`; added `credentials: 'include'` on coupon fallback fetch.
- **Database Integrity**: Added `migrations/005_missing_foreign_keys_and_indexes.sql` (32 additive foreign keys and indexes across 21 tables) and updated `DATABASE_RELATIONSHIP_REPORT.md`.
- **Admin Dashboard Stability & First-Login Setup**: Embedded all 18 runtime `<script>` tags directly in `AdminDashboard.html` and `AdminDashboardMobile.html`; served `immutable` `Cache-Control` only for `?v=` versioned JS/CSS in `server.js`; added missing heading titles (`master_crud`, `app_qr_manager`, `file_manager`); added missing-panel fallback UI with Retry/Reload; synchronized 7 admin sub-modules on `tgi:admin-control-ready` with one-time init guards; aligned UI preferences contract and replaced `ADMIN_STAFF` fallback with `ADMISSIONS_OFFICER`; moved desktop `data-i18n` off sidebar `<button>` elements; enabled all 12 sidebar groups open by default; added top **Set Your New Admin Dashboard Password** banner whenever `password_source !== 'DASHBOARD'`.
- **Public UX Upgrades**: Moved **Cookies & Ad Transparency** banner (`public/assets/js/seo-adsense.js`) to bottom-left on desktop; redesigned **The Grapes Support Desk** (`public/assets/js/tgi-support-widget.js`) with spacious readable layout, draggable header, resizable full-height right-side Aside drawer, full-screen toggle, collapsible quick topics strip, and Hide button docking directly to the left of `#langToggleBtn`.
- **Documentation & Future Upgrade Prompts**: Added `UPGRADE_AND_DEPLOYMENT_GUIDE.md` and `MASTER_PROMPTS.md`.

---

# Changelog — Version 4.0.0

## Security, Encryption & SMTP Reliability
- Upgraded secret encryption to AES-256-GCM `enc:v2:` with fallback decryption chain (`SETTINGS_ENCRYPTION_KEY`, `CREDENTIAL_SECRET`, `SESSION_SECRET`, `LEGACY_SETTINGS_ENCRYPTION_KEYS`) and transparent `enc:v2:` migration.
- Added Hostinger (`smtp.hostinger.com`:465 TLS) and Titan (`smtp.titan.email`:587 STARTTLS) SMTP presets defaulting to `noreply@thegrapesofficial.com` with SPF/DKIM/DMARC DNS checklist.
- Fixed silent SMTP password loss/mismatch with explicit password retention vs `clear_password`, `/admin/email-settings/diagnostics`, and classified SMTP error messages.
- Enforced magic-byte file signature checks (`verifyMagicBytesForExt`) and blocked direct `/uploads/prv_*` static access.

## API Client & Cache Integrity
- Added `AbortController` 20s timeout, idempotent `GET` retries (2x), and descriptive network errors in `public/assets/js/api-client.js`.
- Added missing `TGIApi` methods (`adminCreatePromotion`, `adminUpdateApiConfig`, `adminVerifySmtp`, plus Hero/Media/Jobs/RBAC APIs).
- Added deterministic SHA-256 `?v=` query versioning on `/assets/js/*.js` tags and `Cache-Control: no-store` on served HTML in `server.js`.

## Granular RBAC & Admin Sidebar Architecture
- Implemented `requireAdminPermission(module, action)` across admin routes (`src/rbacMiddleware.js`, `billingRoutes.js`, `teacherHealthRoutes.js`, `chatSupportRoutes.js`, `packRoutes.js`, `apiRoutes.js`, `platformControlRoutes.js`, `heroMediaJobsRoutes.js`).
- Reorganized Admin Dashboard sidebar into 12 collapsible, searchable, RBAC-filtered groups synced with `localStorage` + `/api/v1/admin/ui-preferences` (`tgi-admin-control-center.js`).

## Hero CMS, Private Media ACL Vault & Recruitment Pipeline
- Added multi-slide Hero Carousel CMS (`POST/PATCH/archive/restore` + snapshot rollback) and bilingual EN/UR public carousel hydrator (`tgi-recruitment-hero-media.js`).
- Added Private Media & Lecture Vault under `data/private_media/`, ACL grants (`STUDENT`/`AGENT`/`COURSE`/`ROLE`/`GROUP`), HTTP `Range: bytes=...` `206` streaming, gated downloads, 1–5 star ratings, comments/moderation, and access audit logs.
- Added Partner Employers, Jobs & Eligibility Engine, honeypot-protected applications, interview scheduler & scorecards, student interview tracker, soft archive/restore lifecycles, promo `per_user_limit`, and immutable audit annotations.
