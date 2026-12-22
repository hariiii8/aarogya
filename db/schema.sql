-- AAROGYA Single-Farm Sensor Readings Schema (PostgreSQL / Vercel Postgres compatible)
CREATE TABLE IF NOT EXISTS sensor_readings (
  reading_id TEXT PRIMARY KEY,
  cow_id TEXT NOT NULL,
  sensor_id TEXT NOT NULL,
  sensor_type TEXT NOT NULL,
  reading_value DOUBLE PRECISION,
  unit TEXT NOT NULL,
  reading_timestamp TIMESTAMPTZ NOT NULL,
  raw_reading JSONB NOT NULL,
  validation_status TEXT NOT NULL CHECK (validation_status IN ('VALID', 'SUSPICIOUS', 'INVALID')),
  trust_score INTEGER NOT NULL CHECK (trust_score >= 0 AND trust_score <= 100),
  gate_decision TEXT NOT NULL CHECK (gate_decision IN ('ALLOW', 'REVIEW', 'BLOCK')),
  validation_reasons JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_cow_id ON sensor_readings (cow_id);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_id ON sensor_readings (sensor_id);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_timestamp ON sensor_readings (reading_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_cow_sensor_time
  ON sensor_readings (cow_id, sensor_id, sensor_type, reading_timestamp DESC);

-- Idempotency index to prevent duplicate ingestion for identical cow/sensor/type/timestamp/value
CREATE UNIQUE INDEX IF NOT EXISTS idx_sensor_readings_idempotency
  ON sensor_readings (cow_id, sensor_id, sensor_type, reading_timestamp, reading_value)
  WHERE reading_value IS NOT NULL;
