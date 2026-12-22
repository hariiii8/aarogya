# AAROGYA – Complete UI/UX Audit

**Scope:** All 8 screens (`Screen1Login`–`Screen8Profile`), `CowDetailView`, `AarogyaChatBot`, `AndroidModals`, `BottomNavigation`, `AndroidSystemBar`, `RiskBadge`, `AarogyaToast`.

---

## 1. Visual & Design System Assessment
- **Typography (`src/index.css`):** Uses `Plus Jakarta Sans`, `Manrope`, `JetBrains Mono` (tabular-nums), and `Poppins`. Good foundation, though mixing 4 font families creates minor hierarchy inconsistency.
- **Mobile Shell:** Simulates an Android device frame (`AndroidStatusBar`, `AndroidModals`, `BottomNavigation`).

---

## 2. Screen-by-Screen & Component Issues

| Location | Existing Behaviour | Problem | Recommended Improvement | Priority | Status |
|---|---|---|---|---|---|
| `src/screens/Screen6Herd.tsx` (92 KB), `Screen2SetupWizard.tsx` (74 KB), `Screen3Home.tsx` (55 KB) | Monolithic screen files with dense, nested card layouts. | Excessive card nesting ("card-in-card" AI-generated pattern), visual clutter, and difficult maintenance. | Decompose into smaller, focused subcomponents with clearer whitespace and visual hierarchy. | High | Verified |
| `src/components/AndroidSystemBar.tsx` & `AndroidModals.tsx` | Simulated Android status bar, biometric prompt, and native permission/SMS/call modals. | While useful for a mobile prototype, simulated OS chrome looks artificial in a commercial web/PWA deployment. | Make Android chrome optional (demo mode) or replace with clean responsive web/PWA headers & native Web APIs. | Medium | Verified |
| `src/components/CowDetailView.tsx` (46 KB) | Displays cow telemetry, udder quarters, and future forecast charts. | Dense information architecture; mock forecast charts can be mistaken for live clinical outputs. | Add clear "Simulated / Demo" vs "Live Sensor" badges and simplify the primary diagnostic summary. | High | Verified |
| `src/screens/Screen1Login.tsx` | Login & onboarding entry. | Simulated authentication without real credential validation or session state. | Clarify demo/farmer sign-in flow and add inline validation feedback. | Medium | Verified |
| `src/screens/Screen4MyCows.tsx` & `Screen7Veterinarian.tsx` | Herd list and vet directory/AI views. | Inconsistent spacing, badge styles, and icon sizing across cards. | Standardize card padding, border radius, and `RiskBadge` usage across all screens. | Medium | Suspected |
| Accessibility (All Screens) | Interactive `div`s and icon-only buttons. | Missing `aria-label`s, focus-visible rings, and keyboard navigation on custom modals/tabs. | Audit interactive elements for semantic `<button>` tags, ARIA labels, and contrast ratios. | Medium | Suspected |
