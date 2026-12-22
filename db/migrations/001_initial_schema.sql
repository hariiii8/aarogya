-- AAROGYA Single-Farm Longitudinal Schema (Neon PostgreSQL Free Tier)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS cows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  breed TEXT,
  date_of_birth DATE,
  lactation_number INTEGER,
  days_in_milk INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE cows ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS sensors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  sensor_type TEXT NOT NULL,
  sensor_identifier TEXT NOT NULL UNIQUE,
  unit TEXT NOT NULL,
  installation_date DATE,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sensor_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  sensor_id UUID REFERENCES sensors(id) ON DELETE SET NULL,
  sensor_type TEXT NOT NULL,
  raw_value DOUBLE PRECISION,
  unit TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  validation_status TEXT NOT NULL CHECK (validation_status IN ('VALID', 'SUSPICIOUS', 'INVALID')),
  trust_score INTEGER NOT NULL CHECK (trust_score >= 0 AND trust_score <= 100),
  validation_reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  source TEXT NOT NULL,
  raw_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_cow_time ON sensor_readings (cow_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_time ON sensor_readings (sensor_id, recorded_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sensor_readings_idempotency
  ON sensor_readings (cow_id, sensor_type, recorded_at, raw_value)
  WHERE raw_value IS NOT NULL;

CREATE TABLE IF NOT EXISTS health_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_date DATE NOT NULL,
  observed_at TIMESTAMPTZ,
  diagnosed_at TIMESTAMPTZ,
  clinical_confirmation BOOLEAN NOT NULL DEFAULT FALSE,
  confirmation_source TEXT,
  treatment_start DATE,
  recovery_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_health_events_cow_date ON health_events (cow_id, event_date DESC);

CREATE TABLE IF NOT EXISTS daily_cow_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  feature_date DATE NOT NULL,
  daily_milk_yield DOUBLE PRECISION,
  average_temperature DOUBLE PRECISION,
  average_conductivity DOUBLE PRECISION,
  rumination_minutes DOUBLE PRECISION,
  scc DOUBLE PRECISION,
  measurement_coverage DOUBLE PRECISION NOT NULL,
  missing_feature_count INTEGER NOT NULL,
  data_quality_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cow_id, feature_date)
);

CREATE TABLE IF NOT EXISTS cow_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  feature_name TEXT NOT NULL,
  baseline_value DOUBLE PRECISION,
  observation_count INTEGER NOT NULL,
  calculation_period_start DATE NOT NULL,
  calculation_period_end DATE NOT NULL,
  confidence_status TEXT NOT NULL CHECK (confidence_status IN ('VALID', 'INSUFFICIENT')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cow_id, feature_name)
);

CREATE TABLE IF NOT EXISTS model_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL UNIQUE,
  model_type TEXT NOT NULL,
  training_dataset_version TEXT NOT NULL,
  evaluation_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  training_period_start DATE,
  training_period_end DATE,
  status TEXT NOT NULL DEFAULT 'CANDIDATE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  prediction_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  prediction_horizon TEXT NOT NULL CHECK (prediction_horizon IN ('24h', '48h', '72h')),
  risk_score DOUBLE PRECISION,
  risk_category TEXT,
  model_version TEXT NOT NULL REFERENCES model_versions(version),
  input_window_start DATE NOT NULL,
  input_window_end DATE NOT NULL,
  prediction_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_cow_time ON predictions (cow_id, prediction_timestamp DESC);
