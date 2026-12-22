# AAROGYA — ESP32 Communication Contract & Backend Architecture

## 1. End-to-End Data Flow
`ESP32` → `POST /api/sensor/ingest` (Auth + Validation) → `Neon PostgreSQL (sensor_readings)` → `daily_cow_features` → `Monitoring Engine (monitoring_alerts)` → `Farmer Dashboard`

## 2. Authentication & Device Registration
- Register devices via `POST /api/devices` (requires `device_id`, `cow_id`, optional `firmware_version`).
- Assign/reassign or disable devices via `PATCH /api/devices/:deviceId`.
- Every `POST /api/sensor/ingest` request must include the `x-device-key` header matching `process.env.ESP32_DEVICE_KEY`.
- Disabled devices (`is_active = false`) and unassigned cows are rejected server-side.

## 3. Sensor Payload Format (`POST /api/sensor/ingest`)
```json
{
  "deviceId": "esp32-barn-01",
  "cowId": "C-024",
  "sensorId": "temp-01",
  "sensorType": "body_temperature",
  "temperature": 38.6,
  "unit": "C",
  "heartRate": 68,
  "activity": 1.2,
  "timestamp": "2026-12-22T08:00:00.000Z",
  "sequenceNumber": 104,
  "payloadVersion": "1.0"
}
```
- **Units:** `temperature` in `°C`, `heartRate` in `bpm`, `activity` in `g` / activity index.
- **Validation Gate:**
  - `ALLOW` (`VALID`): Normal range; included in daily summaries and baselines.
  - `REVIEW` (`SUSPICIOUS`): Unusual jump or borderline value; preserved and flagged for farmer/vet review.
  - `BLOCK` (`INVALID`): Missing or out-of-range reading; **never discarded** (stored with `raw_reading` JSON) and **excluded** from valid daily summaries.
- **Duplicate Protection:** Duplicate `(cow_id, sensor_id, timestamp)` or `reading_id` submissions are safely deduplicated without overwriting historical records.

## 4. Error Responses & Retry Behavior
- `401 Unauthorized`: Missing or invalid `x-device-key`.
- `403 Forbidden`: Device is disabled or not assigned to the target cow.
- `400 Bad Request`: Malformed JSON or missing required identifiers.
- `503 Service Unavailable`: Database temporarily unreachable (ESP32 should buffer locally and retry with exponential backoff).

## 5. ML Training & Veterinary Confirmation Safeguards
- **Veterinary Confirmation (`PATCH /api/health-events/:eventId`):** Requires `VET_CONFIRM_KEY` (fails closed when unset). Suspected mastitis is never auto-confirmed.
- **ML Training (`POST /api/ml/train`):** Blocked (`422`) until at least **50** eligible 7-day windows, **10** veterinarian-confirmed positive windows, and **10** confirmed negative windows exist.
- **ML Prediction (`POST /api/ml/predict`):** Returns `503` when no validated deployed model exists.
