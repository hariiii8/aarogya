# AAROGYA – Complete Codebase Audit

**Project:** AAROGYA – Bovine Health & Mastitis Guard  
**Date:** 2026-12-21  
**Scope:** Full-stack TypeScript codebase (`src/`, `api/`, `server.ts`, root configs). No source files were modified.

---

## 1. Architecture Summary
- **Frontend:** React 19 + Vite 8 + Tailwind CSS 4 + `motion` (Framer Motion) + `lucide-react` (`src/App.tsx` manages state-based routing across 8 screens, no `react-router-dom`).
- **Backend (Dual Mode):**
  - Local dev/prod: Express server in `server.ts` (341 lines) + compiled `server.js`.
  - Serverless (Vercel): `api/health.ts`, `api/gemini/chat.ts`, `api/alerts/send-email.ts`, `api/alerts/send-sms.ts`, `api/_shared.ts`, `api/_fallback.ts`.
- **Persistence:** Client-side `localStorage` (`aarogya_farm_setup_data`, `aarogya_farm_setup_completed`). No backend database (PostgreSQL/SQLite/Supabase) exists.
- **AI & Messaging:** `@google/genai` (`gemini-3.8-flash` with offline fallback) and `nodemailer` (Gmail SMTP + carrier email-to-SMS gateways).

---

## 2. Identified Issues

| Location | Existing Behaviour | Problem | Recommended Improvement | Priority | Status |
|---|---|---|---|---|---|
| `server.ts` & `api/_fallback.ts` | Duplicate veterinary fallback logic in both `server.ts` and `api/_fallback.ts`. | Violates DRY; updates to veterinary knowledge must be synced manually across two files. | Have `server.ts` import `generateFallbackVeterinaryResponse` from `api/_fallback.ts`. | High | Verified |
| `package.json` (`start` script) | `"start": "node server.ts"` | `node` cannot execute `.ts` directly without `tsx` or a compiled `server.js` unless Node's experimental strip-types is enabled. | Point `start` to `tsx server.ts` or compile `server.ts` to `dist/server.js`. | High | Verified |
| `src/App.tsx` | State-based `currentScreen` routing (`screen_1_login` through `screen_8_profile`) without URL sync. | Browser back button, deep links, and page refresh lose navigation state. | Sync screen/tab state with URL hash or lightweight router. | Medium | Verified |
| `src/data/mockData.ts` & `cowHealthData.ts` | 64 KB + 28 KB of hardcoded herd, telemetry, and forecast data. | No backend persistence; all cow telemetry is static mock data. | Introduce a backend data layer (REST/DB) while keeping mock data as demo fallback. | High | Verified |
| `src/assets/images/` | 30+ high-resolution `.jpg` files (~0.4–1.1 MB each). | Bloats repository and potential bundle size if statically imported. | Audit unused images, compress active assets, and lazy-load where possible. | Medium | Verified |
| `metadata.json` | `"name": "Remix Remix ... AAROGYA"` | Repeated `"Remix "` prefix in app metadata. | Clean up `name` to `"AAROGYA – Bovine Health & Mastitis Guard"`. | Low | Verified |
| `src/App.tsx` | No `localStorage` schema versioning or migration. | Schema changes in `FarmSetupData` can break returning users' stored state. | Add a `schemaVersion` key and migration helper. | Medium | Suspected |
