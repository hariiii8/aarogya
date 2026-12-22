# AAROGYA – Backend Integration Report

**Date:** 2026-12-21  
**Target Project:** `c:\Users\Admin\OneDrive\Desktop\aarogya`  
**Read-Only Reference Sources:**
1. `C:\Users\Admin\OneDrive\Desktop\gri\AAROGYA_SENSOR_TRUST_AI`
2. `C:\Users\Admin\OneDrive\Desktop\gri\AAROGYA_CROSS_FARM_FEDERATED_AI`

---

## 1. Architectural Decision (Single-Farm Scope)
AAROGYA currently operates with **one farm** (`Velan Dairy & Cattle Farm`). Per project requirements:
- **No multi-farm simulation** (`Farm A`, `Farm B`, `Farm C`) was introduced.
- **Cross-farm federated learning** (`AAROGYA_CROSS_FARM_FEDERATED_AI`, built on Flower `flwr` + `scikit-learn` `joblib` models) was **not activated** in the production workflow and is documented below for future multi-farm expansion.

---

## 2. Inspection Findings

### `AAROGYA_SENSOR_TRUST_AI`
- **Structure:** Standalone Python package (`pyproject.toml` with `requires-python = ">=3.15"`, `dependencies = []` despite importing `pandas`, `numpy`, `scikit-learn`, `joblib`).
- **Modules:** `sensor_validator.py`, `multi_sensor_validator.py`, `sensor_trust_score.py`, `ml_anomaly_detector.py` (`ml_anomaly_model.joblib` Isolation Forest), `sensor_aware_risk_gate.py`.
- **Key Limitations:** Uses demo thresholds (`25–45 °C` temperature range) and synthetic demo data; `ml_anomaly_model.joblib` was trained on synthetic readings and cannot be treated as a clinically validated anomaly detector.

### `AAROGYA_CROSS_FARM_FEDERATED_AI`
- **Structure:** Flower (`flwr`) + `scikit-learn` federated learning research repo (`quickstart-sklearn`, `src/`, `models/flower/*.joblib`, `data/farm_a..c/`).
- **Future Adaptation:** When AAROGYA expands to multiple farms, each farm node can run a local `flwr` client training on its own private `DailyTelemetry` database, aggregating model weights via `FedAvg` on a central Flower server without sharing raw cow records.

---

## 3. Implemented Integration
- **Created [api/sensor/validate.ts](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/api/sensor/validate.ts):**
  - TypeScript-native `evaluateSensorTrust(input)` and Vercel serverless handler `POST /api/sensor/validate`.
  - Validates `temperatureC` (physiological bovine bounds `35.0–43.0 °C`, clinical bounds `37.5–41.5 °C`, sequential jump `|ΔT| > 2.0 °C`), `conductivityMsCm` (`2.0–12.0 mS/cm`), `ruminationMinutes` (`0–900 min/day`), and `milkYieldLiters` (`0–80 L/day`).
  - Computes `trustScore` (`0–100`) and `gateDecision` (`ALLOW` ≥ 80, `REVIEW` 60–79 or `SUSPICIOUS`, `BLOCK` < 60 or `INVALID`).
- **Updated [server.ts](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/server.ts):**
  - Registered `POST /api/sensor/validate` alongside `/api/health`, `/api/gemini/chat`, `/api/alerts/send-sms`, and `/api/alerts/send-email`.

---

## 4. Verification, Thresholds & Limitations
- **Automated Tests (`npx tsx --test tests/sensor-validate.test.ts`):** 4/4 tests passing (valid reading → `ALLOW`, missing temperature → `BLOCK` with `rawReading` preserved, out-of-range readings → `BLOCK` with `rawReading` preserved, suspicious temperature/jump → `REVIEW`).
- **`npm run lint` (`tsc --noEmit`) & `npm run build` (`vite build`):** Verified after all edits (0 errors).
- **Frontend Connection Status:** Connected. `CowDetailView.tsx` renders `SensorTrustCard.tsx`, which calls `POST /api/sensor/validate` via `src/utils/sensorTrust.ts`, labels readings as `DEMO / SIMULATED`, and displays `ALLOW` / `REVIEW` / `BLOCK` + `Trust Score` separately from mastitis risk.
- **Provisional Thresholds:** `temperatureC` (`35.0–43.0 °C` valid; `37.5–41.5 °C` clinical), `conductivityMsCm` (`2.0–12.0 mS/cm`), `ruminationMinutes` (`0–900 min/day`), and `milkYieldLiters` (`0–80 L/day`) are provisional and require real-farm calibration.
- **Trust Score ≠ Mastitis Risk:** `trustScore` (0–100) measures *sensor data reliability* only and is never presented as a mastitis risk score.
- **Database Connection Status:** **PostgreSQL is NOT yet connected** (`DATABASE_URL` is unset). `db/schema.sql` defines the target `sensor_readings` table and indexes. In local development, `api/sensor/store.ts` uses `file-jsonl`; in `NODE_ENV=production` without `DATABASE_URL`, it honestly reports `{ saved: false, mode: 'unconfigured' }` rather than faking persistence. Recommended free-tier Vercel-compatible options: **Neon** or **Supabase** (`DATABASE_URL` + `psql $DATABASE_URL -f db/schema.sql`).
- **Mastitis Prediction Status:** Neither `AAROGYA_SENSOR_TRUST_AI` nor `AAROGYA_CROSS_FARM_FEDERATED_AI` provides clinically validated future mastitis prediction. Real longitudinal cow telemetry (≥ 30–90 days/cow with onset transition labels) is still required before deploying live ML risk forecasting.
