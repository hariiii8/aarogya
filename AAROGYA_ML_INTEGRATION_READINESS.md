# AAROGYA – ML Integration Readiness Audit

**Objective:** Evaluate what is required to replace mock predictions with a genuine, individualized 7–14 day bovine mastitis prediction engine.

---

## 1. Current State vs. Target Architecture
- **Current State:** All risk percentages (`riskPercentage`), SCC trends (`TelemetryDataPoint`), and `FutureForecastPoint` arrays in `src/data/mockData.ts` and `src/data/cowHealthData.ts` are **static mock data**.
- **Dataset Reality (`maspa_mastitis_6600.csv`):** As established in `AAROGYA_DATASET_INTELLIGENCE_REPORT.md`, the current CSV has only **6 days per cow**, **0 label transitions**, **100% target leakage** in `Milk_visibility`, and **no** Rumination, Milk Conductivity, Milk Yield, Activity, or SCC columns.

---

## 2. ML Integration Gaps

| Component / File | Existing Behaviour | Gap / Problem | Recommended Improvement | Priority | Status |
|---|---|---|---|---|---|
| **Backend Database** (`server.ts`, `api/`) | No database; only stateless `/api/gemini/chat` and `/api/alerts/*`. | Cannot store or query 7–14 day per-cow time-series sensor history. | Add a time-series/relational DB (e.g., PostgreSQL/Supabase or SQLite) for cow telemetry logs. | Critical | Verified |
| **ML Inference Endpoint** (`api/`) | No `/api/predict` or Python/ONNX inference service. | Frontend cannot request real-time calibrated mastitis probabilities. | Add `/api/ml/predict` endpoint (e.g., LightGBM/XGBoost model via FastAPI microservice or ONNX Runtime). | Critical | Verified |
| **Cow-Specific Baselines** (`src/types.ts`) | `Cow` interface stores only a single snapshot (`scc`, `temperature`, `ruminationMinutes`, `activityPercentage`). | No rolling 7–14 day baseline (`mean`, `std`, `z-score`, `delta`) per cow. | Extend data model with `CowBaseline` and `DailyTelemetry[]` arrays. | High | Verified |
| **Prediction Metadata** (`src/types.ts`) | `FutureForecastPoint` lacks `modelVersion`, `predictionTimestamp`, `horizonHours`, and `featureAttributions`. | Cannot audit when a prediction was made or explain *why* risk increased (e.g., SHAP/top features). | Add `predictionTimestamp`, `horizon` (`24h`/`48h`/`7d`), and `topRiskDrivers[]` to forecast types. | High | Verified |
| **Mock vs. Real Transparency** (`CowDetailView.tsx`) | Displays mock forecasts as if they were live clinical predictions. | Risk of misleading farmers if deployed without real ML. | Label mock/demo forecasts clearly until live ML inference is connected. | Critical | Verified |
