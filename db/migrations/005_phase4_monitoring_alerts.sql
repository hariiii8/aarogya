-- Migration 005: Phase 4 Persistent Early-Warning & Monitoring Alerts
CREATE TABLE IF NOT EXISTS monitoring_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cow_id UUID NOT NULL REFERENCES cows(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN (
    'HEALTH_WARNING',
    'SENSOR_WARNING',
    'DEVICE_WARNING',
    'DATA_QUALITY_WARNING',
    'ML_PREDICTION_WARNING'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'EXPIRED')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  explanation JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monitoring_alerts_cow_status ON monitoring_alerts (cow_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_monitoring_alerts_active_unique
  ON monitoring_alerts (cow_id, category, title)
  WHERE status IN ('ACTIVE', 'ACKNOWLEDGED');
