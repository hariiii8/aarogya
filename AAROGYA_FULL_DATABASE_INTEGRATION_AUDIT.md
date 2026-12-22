# AAROGYA – Full Database Integration Audit

**Date:** 2026-12-21  
**Project:** AAROGYA – Bovine Health & Mastitis Guard (`c:\Users\Admin\OneDrive\Desktop\aarogya`)  
**Scope:** Single-farm (`Velan Dairy & Cattle Farm`), Neon PostgreSQL Free tier (`green-mountain-47015344`).

## 1. Current Architecture & Integration Gaps
- **PostgreSQL (`api/db/neon.ts`, `db/migrations/001_initial_schema.sql`):** Live Neon connectivity and all 8 tables (`cows`, `sensors`, `sensor_readings`, `health_events`, `daily_cow_features`, `cow_baselines`, `model_versions`, `predictions`) are verified.
- **Gap 1 — Cow Management:** `src/App.tsx` and `src/data/mockData.ts` still use `localStorage` (`aarogya_farm_setup_data`) and static `COWS_DATA` without `/api/cows` CRUD endpoints.
- **Gap 2 — Sensor Ingestion:** `api/sensor/ingest.ts` uses an in-memory + JSONL store instead of writing to Neon `sensor_readings`.
- **Gap 3 — Historical & Feature Endpoints:** No `/api/cows/:id/history`, `/api/cows/:id/daily-features`, `/api/cows/:id/health-events`, or `/api/cows/:id/baseline` endpoints exist yet.
- **Gap 4 — Frontend Live Data:** Dashboard (`Screen3Home.tsx`) and `Screen4MyCows.tsx` do not yet fetch from `/api/cows` with `LIVE DATABASE DATA` vs `SIMULATED DEMO DATA` indicators.
