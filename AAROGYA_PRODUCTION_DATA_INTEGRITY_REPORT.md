# AAROGYA – Production Data Integrity Report

**Date:** 2026-12-21  
**Project:** AAROGYA – Bovine Health & Mastitis Guard (`c:\Users\Admin\OneDrive\Desktop\aarogya`)

---

## 1. LIVE vs. DEMO Mode Architecture
- **Default Mode:** `LIVE` (`dataMode = 'live'` in [LiveHerdBanner.tsx](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/src/components/LiveHerdBanner.tsx)). Never automatically switches to `DEMO` mode.
- **Explicit Demo Toggle:** Users can explicitly switch between `LIVE` and `DEMO` modes via the `Switch to Demo` / `Switch to Live` control.
- **Safe Cow Archiving:** Added `is_active BOOLEAN NOT NULL DEFAULT TRUE` to `cows` in [001_initial_schema.sql](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/db/migrations/001_initial_schema.sql), `archiveCowInNeon()` in [api/db/queries.ts](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/api/db/queries.ts), `POST /api/cows/:id/archive` in [server.ts](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/server.ts), and `archiveLiveCow()` in [cowsApi.ts](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/src/utils/cowsApi.ts).

---

## 2. Integration Status by Screen
- **Fully Connected to Neon:** `LiveHerdBanner.tsx` (in `Screen3Home.tsx` & `Screen4MyCows.tsx`), `SensorTrustCard.tsx` (in `CowDetailView.tsx`), and all `/api/cows/*` + `/api/sensor/*` endpoints.
- **Still Requires Full Live Replacement:** The underlying cow cards and charts in `Screen3Home.tsx`, `Screen4MyCows.tsx`, `Screen6Herd.tsx`, and `CowDetailView.tsx` still render `COWS_DATA` / `localStorage` demo data when Neon has 0 registered cows, clearly badged as `DEMO / SIMULATED`.

---

## 3. Test, Lint & Build Results
- **Automated Tests (`npx tsx --test tests/*.test.ts`):** **15/15 passed** (0 failed, 0 skipped).
- **`npm run lint` (`tsc --noEmit`):** **Passed (0 errors)**.
- **`npm run build` (`vite build`):** **Passed**.
