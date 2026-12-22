# AAROGYA – Neon PostgreSQL + Longitudinal Cow Data Implementation Plan

**Date:** 2026-12-21  
**Scope:** Single-farm (`Velan Dairy & Cattle Farm`), Neon PostgreSQL Free tier (₹0).

## 1. Driver & Connection Architecture
- **Driver:** `pg` (`Pool`) + `@types/pg` — works in both local Express (`server.ts`) and Vercel Serverless (`api/`).
- **Credentials:** Exclusively via `process.env.DATABASE_URL` (`sslmode=require`). Never exposed to frontend.
- **Free-Tier Safeguards:** `max: 5` pool connections, `idleTimeoutMillis: 10000`, honest `{ connected: false }` when `DATABASE_URL` is unset.

## 2. Schema (8 Tables, UUID PKs, TIMESTAMPTZ, Idempotent)
1. `cows`
2. `sensors`
3. `sensor_readings` (preserves `raw_payload`, `validation_status`, `trust_score`, `validation_reasons`)
4. `health_events` (onset, observed, diagnosed, clinical confirmation source, treatment, recovery)
5. `daily_cow_features`
6. `cow_baselines`
7. `predictions`
8. `model_versions`

## 3. Longitudinal Feature & Baseline Engine
- **7-Day Feature-Window Builder (`api/ml/features.ts`):** Chronological 7-day window, preserves missingness & coverage, excludes `INVALID` readings, distinguishes `INSUFFICIENT_HISTORY` from `VALID`.
- **Individual Baselines:** Calculated only when `observation_count >= 7`; otherwise marked `INSUFFICIENT`.
