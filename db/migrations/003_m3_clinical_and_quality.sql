-- Migration 003: M3 Clinical outcome fields & sensor data-quality index
ALTER TABLE health_events ADD COLUMN IF NOT EXISTS severity TEXT;
ALTER TABLE health_events ADD COLUMN IF NOT EXISTS resolution_status TEXT DEFAULT 'OPEN';
ALTER TABLE health_events ADD COLUMN IF NOT EXISTS confirming_vet TEXT;
ALTER TABLE health_events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_sensor_readings_cow_type_time
  ON sensor_readings (cow_id, sensor_type, recorded_at DESC);
