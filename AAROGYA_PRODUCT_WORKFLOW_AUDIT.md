# AAROGYA – Product Workflow Audit

**Farmer Journey:** Login → Farm Setup → Dashboard → Herd → Individual Cow → Health Monitoring → Risk Assessment → Alerts → Veterinary Assistance

---

## 1. Workflow Evaluation

| Stage / Location | Existing Behaviour | Problem | Recommended Improvement | Priority | Status |
|---|---|---|---|---|---|
| **1. Login → Setup** (`Screen1Login.tsx`, `Screen2SetupWizard.tsx`) | `hasCompletedSetup` defaults to `true` in `App.tsx` unless explicitly set to `'false'` in `localStorage`. | New users may bypass `Screen2SetupWizard` or see pre-populated mock farm data (`Velan Dairy`) immediately. | Default `hasCompletedSetup` to `false` for fresh sessions, with a clear "Skip / Use Demo Farm" option. | High | Verified |
| **2. Dashboard → Individual Cow** (`Screen3Home.tsx` → `Screen5CowDiagnostic.tsx`) | Clicking a cow opens `CowDetailView`. | Return navigation relies on `previousScreen` state; browser back button exits the app instead of returning to Home/Herd. | Integrate URL/history state so browser/Android back button navigates cleanly. | Medium | Verified |
| **3. Risk Assessment → Alerts** (`CowDetailView.tsx` → `AndroidModals.tsx` / `alerts.ts`) | Farmer can trigger SMS/Call Vet modals. | Alert history is not persisted; no audit trail of when a vet was contacted or an alert was sent. | Persist alert & vet-contact logs in `localStorage` (and backend DB in Phase 3). | Medium | Verified |
| **4. Herd Analytics** (`Screen6Herd.tsx`) | 6 sub-sections (`health_analytics`, `analytics`, `scc`, `farm_map`, `recommendations`, `regional`). | Too many sub-tabs inside a single 92 KB screen; farmers may miss critical actionable alerts. | Surface top 3 actionable herd alerts at the top and streamline sub-navigation. | Medium | Verified |
| **5. Vet Assistance / Ask AI** (`Screen7Veterinarian.tsx`, `AarogyaChatBot.tsx`) | Both a Vet tab (`ask_ai` subsection) and a floating `AarogyaChatBot` exist. | Two separate AI chat entry points with overlapping functionality. | Unify chat state/history between `Screen7Veterinarian` and `AarogyaChatBot`. | Low | Verified |
