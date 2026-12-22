# AAROGYA – Refinement Roadmap

**Goal:** Transform AAROGYA from a prototype into a commercially credible, ML-ready bovine health platform in structured phases.

---

## Phase 1: Foundation & Codebase Hygiene (Immediate)
- **Deduplicate Backend Fallback:** Import `api/_fallback.ts` in `server.ts` instead of maintaining two copies.
- **Fix `package.json` `start` Script & `metadata.json`:** Ensure `npm start` runs cleanly and clean up `metadata.json` name.
- **Clarify Demo vs. Live Mode:** Badge simulated Android modals, offline-KB AI responses, `dev-simulated` SMS, and mock ML forecasts clearly.
- *Dependencies:* None.

## Phase 2: UI/UX & Workflow Polish
- **Decompose Monolithic Screens:** Split `Screen6Herd.tsx` (92 KB), `Screen2SetupWizard.tsx` (74 KB), and `Screen3Home.tsx` (55 KB) into clean, reusable components.
- **Fix Onboarding & Navigation:** Default `hasCompletedSetup` to `false` for new users (with a "Demo Farm" option) and sync screen navigation with browser history.
- **Centralize i18n:** Complete translations for `en`, `hi`, `pa`, `ta` across all 8 screens.
- *Dependencies:* Phase 1.

## Phase 3: Data Persistence & Sensor Ingestion
- **Backend Database:** Introduce PostgreSQL/SQLite to store farm profiles, cow rosters, alert logs, and daily/session telemetry.
- **Real SMS/Alerting:** Integrate a production SMS provider (e.g., MSG91/Twilio) alongside email alerts.
- *Dependencies:* Phase 1.

## Phase 4: Genuine ML & Early Mastitis Prediction
- **Longitudinal Data Collection:** Collect ≥ 30–90 days per cow with healthy-to-mastitis transition labels and objective sensors (Rumination, EC, Yield, Activity, calibrated Temp, SCC).
- **Model Training & Calibration:** Train LightGBM/XGBoost with `StratifiedGroupKFold` (by `Cow_ID`) + Isotonic/Platt calibration, excluding leaking clinical-sign columns.
- **Inference API:** Deploy `/api/ml/predict` returning calibrated probability, horizon, and feature-level risk explanations.
- *Dependencies:* Phase 3 + Longitudinal Dataset.
