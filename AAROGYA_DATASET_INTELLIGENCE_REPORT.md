# AAROGYA – Dataset Intelligence & ML Feasibility Report

**Date:** 2026-12-21  
**Dataset:** `maspa_mastitis_6600.csv`  
**Objective:** Assess whether the available dataset can support a scientifically defensible, individualized bovine mastitis prediction engine using 7–14 days of historical health data per cow.

---

## 1. Executive Summary
- **Go / No-Go Verdict:** **NO-GO for 7–14 day future mastitis prediction** on the current dataset; **CONDITIONAL GO** only for *current-observation* (same-day) mastitis classification using udder measurements—and even then, only after removing leaking clinical-sign features (`Milk_visibility`, `Pain`, `Hardness`).
- **Key Blockers:**
  1. Every cow (`n = 1,100`) has **exactly 6 days** of records (`Day` 1–6). **0 cows** have ≥ 7 or ≥ 14 days of history.
  2. **Zero label transitions:** 915 cows are `class1 = 0` for all 6 days, and 185 cows are `class1 = 1` for all 6 days. No cow transitions from healthy to mastitis, making future onset prediction impossible.
  3. **100% Target Leakage:** `Milk_visibility` has a `1.0000` Pearson correlation with `class1`, while `Pain` (`r = 0.9870`) and `Hardness` (`r = 0.9771`) nearly perfectly mirror `class1`.

---

## 2. Dataset Structure
- **Filename & Format:** `maspa_mastitis_6600.csv` (CSV, UTF-8 without BOM)
- **Number of Files:** 1 dataset file in the project root
- **File Size:** 422,719 bytes (412.81 KB)
- **Dimensions:** 6,600 records × 18 columns
- **Duplicate Rows:** 0
- **Missing Values:** 0 across all 18 columns (0.00%)

---

## 3. Complete Column Analysis

| Column | Type | Unique | Missing | Min | Max | Mean | Median | Std Dev | ML Suitability |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| `Cow_ID` | string | 1,100 | 0 (0%) | — | — | — | — | — | ID only (use for GroupKFold) |
| `Day` | int64 | 6 | 0 (0%) | 1 | 6 | 3.50 | 3.50 | 1.71 | Index only (6 days max) |
| `Breed` | string | 2 | 0 (0%) | — | — | — | — | — | Low (98.45% Jersey; `'hostlene'` typo) |
| `Months after giving birth` | int64 | 6 | 0 (0%) | 1 | 6 | 3.33 | 3.00 | 1.69 | Moderate (`r = -0.0107`) |
| `Previous_Mastits_status` | int64 | 2 | 0 (0%) | 0 | 1 | 0.0036 | 0.00 | 0.06 | Low (only 24 `1`s; typo in name) |
| `IUFL` | int64 | 136 | 0 (0%) | 130 | 322 | 206.43 | 231.00 | 48.45 | Moderate-High (`r = 0.4021`) |
| `EUFL` | int64 | 146 | 0 (0%) | 152 | 372 | 239.49 | 271.00 | 56.24 | Moderate-High (`r = 0.4075`) |
| `IUFR` | int64 | 140 | 0 (0%) | 130 | 343 | 205.82 | 232.00 | 47.39 | Moderate-High (`r = 0.3802`) |
| `EUFR` | int64 | 135 | 0 (0%) | 151 | 393 | 239.26 | 272.00 | 55.59 | Moderate-High (`r = 0.3813`) |
| `IURL` | int64 | 134 | 0 (0%) | 130 | 327 | 200.79 | 230.00 | 44.61 | Moderate (`r = 0.1561`) |
| `EURL` | int64 | 125 | 0 (0%) | 152 | 367 | 233.19 | 265.00 | 51.83 | Moderate (`r = 0.1648`) |
| `IURR` | int64 | 126 | 0 (0%) | 121 | 315 | 198.63 | 230.00 | 41.31 | Low-Moderate (`r = 0.0646`) |
| `EURR` | int64 | 122 | 0 (0%) | 151 | 360 | 230.33 | 264.00 | 48.13 | Low-Moderate (`r = 0.0715`) |
| `Temperature` | int64 | 12 | 0 (0%) | 24 | 58 | 43.86 | 43.00 | 3.01 | Low (implausible values) |
| `Hardness` | int64 | 2 | 0 (0%) | 0 | 1 | 0.1636 | 0.00 | 0.37 | Excluded (leakage `r = 0.9771`) |
| `Pain` | int64 | 2 | 0 (0%) | 0 | 1 | 0.1664 | 0.00 | 0.37 | Excluded (leakage `r = 0.9870`) |
| `Milk_visibility` | int64 | 2 | 0 (0%) | 0 | 1 | 0.1682 | 0.00 | 0.37 | Excluded (100% leakage `r = 1.0000`) |
| `class1` | int64 | 2 | 0 (0%) | 0 | 1 | 0.1682 | 0.00 | 0.37 | Target variable |

### Udder Measurement Columns (`IUFL`, `EUFL`, `IUFR`, `EUFR`, `IURL`, `EURL`, `IURR`, `EURR`)
These 8 continuous/integer columns represent **Inner (I)** and **External (E)** udder measurements across the four quarters: **Front Left (UFL)**, **Front Right (UFR)**, **Rear Left (URL)**, and **Rear Right (URR)**. Front-quarter measurements (`IUFL`, `EUFL`, `IUFR`, `EUFR`) show substantially stronger separation between `class1 = 0` and `class1 = 1` (`r = 0.38–0.41`, Mann-Whitney U $p < 10^{-130}$) than rear-quarter measurements (`r = 0.06–0.16`).

---

## 4. Data Quality Assessment
See [AAROGYA_DATASET_ISSUES.md](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/AAROGYA_DATASET_ISSUES.md) for the full issue log. Key findings:
- **Zero missing values** (`report-assets/5_missing_values.png`).
- **`Temperature` anomalies:** 82.64% of records (`5,454`) are exactly `43`, `36` records are `24`, and values reach `58` (`report-assets/3_temperature_distribution.png`). These are not physiologically valid bovine body temperatures in °C.
- **Typographical issues:** `'hostlene'` instead of `'Holstein'` in `Breed`; `Previous_Mastits_status` missing an `i`.

---

## 5. Target Variable Analysis (`class1`)
- **Class 0:** 5,490 records (**83.18%**)
- **Class 1:** 1,110 records (**16.82%**)
- **Imbalance:** Moderately imbalanced (~5:1 ratio).
- **Clinical Meaning:** The dataset contains no accompanying clinical codebook defining `0` vs `1`, though `Milk_visibility = 1`, `Pain = 1`, `Hardness = 1`, and elevated udder measurements strongly align `class1 = 1` with mastitis-positive observations.
- **Suitability:** Suitable for *current-state* binary classification, **not** for future onset prediction because labels are static per cow.

![Target Class Distribution](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/report-assets/1_class_distribution.png)

---

## 6. Cow-Wise Longitudinal Analysis
- **Total Unique Cows:** 1,100 (`cow1` through `cow1100`)
- **Records per Cow:** Min = **6**, Max = **6**, Mean = **6.00**, Median = **6.00** (`report-assets/2_records_per_cow.png`)
- **Sequential Days:** 1,100 / 1,100 cows have sequential `Day` 1–6 with 0 duplicate days.
- **Label Consistency:** 915 cows are strictly `class1 = 0` across all 6 days; 185 cows are strictly `class1 = 1` across all 6 days. **0 cows** switch labels.
- **Window Availability:**
  - **7-day historical windows:** **0 cows** (0 valid windows)
  - **14-day historical windows:** **0 cows** (0 valid windows)

Full cow-wise statistics are saved in [AAROGYA_DATASET_STATISTICS.csv](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/AAROGYA_DATASET_STATISTICS.csv).

![Cow Timelines](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/report-assets/6_cow_timelines.png)

---

## 7. Individual Baseline Feasibility
- **Feasible:** Within-cow 6-day mean, standard deviation, min/max, and day-to-day delta for udder measurements (`IUFL`–`EURR`).
- **Not Feasible:** 7-day or 14-day rolling baselines, pre-onset deviation tracking, or healthy-to-mastitis baseline shifts (because no cow transitions from `0` to `1`).

---

## 8. Data Leakage Investigation
- **Direct Target Leakage:** `Milk_visibility` (`r = 1.0000`), `Pain` (`r = 0.9870`), and `Hardness` (`r = 0.9771`) directly encode `class1`.
- **Cow-Level Leakage:** Because each cow has 6 static-labeled rows, a **random train/test split** will place days from the same cow in both train and test sets, causing severe data leakage and inflated metrics.
- **Recommended Split:** **Cow-wise `GroupKFold` / `StratifiedGroupKFold`** grouped by `Cow_ID` to evaluate generalization to unseen cows.

![Correlation Heatmap](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/report-assets/7_correlation_heatmap.png)

---

## 9. 7–14-Day Prediction Feasibility
- **Current-Observation Classification vs. Future Prediction:** Classifying whether a cow has mastitis *today* (`t`) is fundamentally different from predicting whether a healthy cow will develop mastitis in *24h, 48h, or 7 days* (`t + k`).
- **Verdict:** **0** 7-day windows and **0** 14-day windows can be constructed. **24h, 48h, and 7-day future prediction horizons are NOT supportable** with `maspa_mastitis_6600.csv`.

---

## 10. Sensor Data Availability

| Feature | Available? | Current Data Type | Future Integration |
|---|---|---|---|
| Temperature | Yes (flawed) | `int64` (24–58) | Calibrate/replace with °C body temp sensor |
| Rumination | No | N/A | Collar/bolus sensor required |
| Milk conductivity | No | N/A | Inline milking parlor EC sensor required |
| Milk yield | No | N/A | Automated milk meter required |
| Activity | No | N/A | Pedometer/accelerometer required |
| Udder hardness | Yes (leaking) | `int64` (0/1) | Keep as clinical ground-truth log, not early predictor |
| Pain | Yes (leaking) | `int64` (0/1) | Keep as clinical ground-truth log, not early predictor |
| Milk visibility | Yes (leaking) | `int64` (0/1) | Keep as clinical ground-truth log, not early predictor |

See [AAROGYA_ML_FEATURE_READINESS.csv](file:///c:/Users/Admin/OneDrive/Desktop/aarogya/AAROGYA_ML_FEATURE_READINESS.csv) for the complete table.

---

## 11. ML Architecture Recommendations
- **Recommended Models (for current-state tabular classification without leaking features):**
  1. **LightGBM / XGBoost** — Best suited for tabular udder measurements + lactation metadata; handles non-linearities and class imbalance (`scale_pos_weight`).
  2. **Random Forest** — Strong, interpretable baseline.
  3. **Logistic Regression** — Linear baseline for calibration benchmarking.
- **Not Recommended:** **LSTM, GRU, Temporal CNN** — Deep sequence models require long, variable, transitioning time-series (e.g., 14–60+ days per cow with onset events). With only 6 static days per cow, sequence models will overfit and offer no advantage over tabular GBDTs.

---

## 12. Probability Calibration Feasibility
- Raw tree/GBDT scores are **not** true probabilities, especially under 83.18% / 16.82% class imbalance.
- **Strategy:** Use **Isotonic Regression** or **Platt Scaling (Sigmoid)** via `CalibratedClassifierCV` on out-of-fold `GroupKFold` predictions.
- **Evaluation Metrics:** **Brier Score**, **Reliability Diagrams**, **PR-AUC** (primary for imbalanced data), **ROC-AUC**, **Precision**, **Recall**, and **F1-score**.

---

## 13. Recommended Training Strategy
1. Exclude `Cow_ID`, `Day`, `Milk_visibility`, `Pain`, and `Hardness`.
2. Use `StratifiedGroupKFold` (5 folds) grouped by `Cow_ID`.
3. Train **Logistic Regression**, **Random Forest**, **XGBoost**, and **LightGBM** with class-weight balancing.
4. Apply post-hoc probability calibration and evaluate with PR-AUC and Brier Score.

---

## 14. Additional Data Requirements
To enable genuine **7–14 day individualized future mastitis prediction**, collect:
1. **30–90+ consecutive days** of daily/milking-session telemetry per cow.
2. **Pre-onset & transition labels** (cows transitioning from `class1 = 0` → `class1 = 1` with exact onset timestamps).
3. **Objective physiological sensors:** Rumination, Milk Electrical Conductivity (EC), Milk Yield, Activity, and calibrated Body Temperature (°C) + SCC ground truth.

---

## 15. Risks and Limitations
- Training on `Milk_visibility`/`Pain`/`Hardness` will yield ~99–100% test accuracy that **fails completely** in real-world early warning.
- `Temperature` values (`43`–`58`) indicate unit/sensor/synthetic artifacts.
- Breed generalization is limited (98.45% Jersey).

---

## 16. Final Go/No-Go Recommendation
- **7–14 Day Future Prediction:** **NO-GO** until longitudinal transition data (≥ 30 days/cow) is collected.
- **Current-State Mastitis Screening (Udder Measurements):** **CONDITIONAL GO** using **LightGBM/XGBoost** with `StratifiedGroupKFold` and probability calibration, excluding leaking clinical-sign columns.
