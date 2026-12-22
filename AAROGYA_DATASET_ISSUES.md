# AAROGYA Dataset Issues & Data Quality Report

**Dataset:** `maspa_mastitis_6600.csv` (6,600 rows × 18 columns)

## 1. Critical Issues (Blockers for 7–14 Day Future Prediction)
1. **Insufficient Longitudinal History (6 Days Max per Cow):**
   - Every single cow (`n = 1,100`) has **exactly 6 records** (`Day` 1 to 6).
   - **0 cows** have ≥ 7 days or ≥ 14 days of history. Constructing 7-day or 14-day historical windows is mathematically impossible.
2. **Zero Label Transitions (Static Cow-Level Labels):**
   - All 1,100 cows have `Label_Switches = 0`: 915 cows are `class1 = 0` on all 6 days, and 185 cows are `class1 = 1` on all 6 days.
   - Because no cow transitions from healthy (`0`) to mastitis (`1`), the dataset cannot support **future** mastitis onset prediction (24h, 48h, or 7-day horizon).
3. **100% Target Leakage in `Milk_visibility` (and Near-100% in `Pain`, `Hardness`):**
   - `Milk_visibility` has a **1.0000 Pearson correlation** with `class1` (5,490 zeros match `class1=0`; 1,110 ones match `class1=1`).
   - `Pain` (`r = 0.9870`) and `Hardness` (`r = 0.9771`) also nearly perfectly mirror `class1`. Including these features in a model will produce artificially inflated (~99–100%) accuracy that reflects current-state clinical signs rather than predictive capability.

## 2. Moderate / Schema & Sensor Issues
4. **Physiologically Implausible `Temperature` Values:**
   - Values range from `24` to `58` (integer-only). `5,454` of `6,600` rows (82.64%) are exactly `43`, and `36` rows are `24`. Normal bovine body temperature is ~38.0–39.3 °C.
5. **Breed Misspelling & Imbalance:**
   - `Breed` contains `'Jersey'` (6,498 rows, 98.45%) and `'hostlene'` (102 rows, 1.55% — misspelled Holstein).
6. **Column Name Typo:**
   - `Previous_Mastits_status` is missing an `i` in `Mastitis`, and is 99.64% zero (only 24 `1`s).
7. **Missing Core Sensor Features:**
   - `Rumination`, `Milk_conductivity`, `Milk_yield`, `Activity`, and `SCC` (Somatic Cell Count) are absent from `maspa_mastitis_6600.csv` despite being used in the AAROGYA frontend UI.
