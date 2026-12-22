-- Migration 004: ESP32 Device Registration & Health Monitoring
CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_identifier TEXT NOT NULL UNIQUE,
  cow_id UUID REFERENCES cows(id) ON DELETE SET NULL,
  firmware_version TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DISABLED')),
  last_seen_at TIMESTAMPTZ,
  last_rssi_dbm INTEGER,
  last_battery_pct INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_devices_cow_id ON devices (cow_id);
