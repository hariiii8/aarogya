# AAROGYA – Functional Refinement Audit

**Date:** 2026-12-21  
**Scope:** End-to-end functional, data-consistency, and workflow audit across all 8 screens (`Screen1Login`–`Screen8Profile`), `CowDetailView`, `SensorTrustCard`, `AarogyaChatBot`, and backend `/api/sensor/*` endpoints.

---

## 1. Key Findings
1. **Sensor Trust Integration (`CowDetailView.tsx` + `SensorTrustCard.tsx`):**
   - `CowDetailView.tsx` now calls `POST /api/sensor/validate` via `SensorTrustCard.tsx`, displaying `ALLOW` / `REVIEW` / `BLOCK` and `Trust Score` (0–100) separately from mastitis risk, badged as `DEMO / SIMULATED`.
2. **Mobile `AI BOT` Pill Spacing (`AarogyaChatBot.tsx`):**
   - On `390×844` mobile, `bottom-24` left the small `"AI BOT"` label pill touching the top border of `BottomNavigation`. Updating to `bottom-28 sm:bottom-24` gives clean clearance.
3. **Data Consistency & Single-Farm Integrity:**
   - All farm views operate on a single farm (`Velan Dairy & Cattle Farm`). No `Farm A/B/C` or federated learning is active.
   - `maspa_mastitis_6600.csv` and mock telemetry are clearly separated from live sensor ingestion; PostgreSQL is not yet connected (`DATABASE_URL` unset).
4. **Onboarding & Navigation:**
   - Scroll-to-top on screen/tab transitions is active in `App.tsx`.
   - `Screen4MyCows.tsx` has a local bundled cow image fallback for offline/failed external thumbnails.
