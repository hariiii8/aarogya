# AAROGYA – Functionality Audit

**Scope:** Interactive controls, navigation, forms, language switching, modals, alerts, APIs, and offline behaviour.

---

## 1. Functional Findings

| Location | Existing Behaviour | Problem | Recommended Improvement | Priority | Status |
|---|---|---|---|---|---|
| `src/App.tsx` (`currentLang`) | Supports `'en' | 'hi' | 'pa' | 'ta'`. | Translation coverage is uneven across screens; many labels remain hardcoded in English. | Centralize i18n dictionary and audit all 8 screens for missing translations. | High | Suspected |
| `src/App.tsx` (`isOffline`) | Simulated offline toggle in app state. | Toggling offline mode does not test real network/service-worker caching; API calls still attempt `fetch`. | Implement proper `navigator.onLine` listeners + graceful offline queue/banner. | Medium | Verified |
| `api/alerts/send-sms.ts` & `src/utils/alerts.ts` | Sends SMS via Gmail SMTP + carrier email-to-SMS gateways (`@jio`, etc.), or `dev-simulated` if `EMAIL_USER`/`EMAIL_PASS` are unset. | Carrier email-to-SMS gateways are unreliable in India and silently fall back to `dev-simulated` without clearly warning the user in UI. | Surface delivery mode (`smtp` vs `dev-simulated`) in the UI toast/modal; integrate a real SMS API (e.g., Twilio/MSG91) for production. | High | Verified |
| `api/gemini/chat.ts` | Calls `gemini-3.8-flash` and falls back to `generateFallbackVeterinaryResponse` on missing key or error. | Fallback returns `200 OK` with `source: 'offline-knowledge-base'`, which works reliably, but UI may not clearly indicate when it is in offline-KB mode vs live AI. | Display a subtle badge (`Live AI` vs `Offline Vet KB`) in `AarogyaChatBot.tsx`. | Medium | Verified |
| `src/screens/Screen1Login.tsx` & `Screen2SetupWizard.tsx` | Form inputs for farmer name, farm name, pincode, herd strength. | Minimal/no strict validation on phone numbers, pincodes, or herd counts. | Add schema validation (e.g., 6-digit pincode, 10-digit phone) with inline error messages. | Medium | Suspected |
| `src/screens/Screen5CowDiagnostic.tsx` | Resolves `cowId` from `herdList` or `COWS_DATA`. | Safe fallback to `allCows[0]`, but no explicit "Cow not found" state if an invalid ID is passed. | Add an explicit empty/not-found state with a "Back to Herd" action. | Low | Verified |
