-- Migration 002: Safe soft-archiving support for cows
ALTER TABLE cows ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
CREATE INDEX IF NOT EXISTS idx_cows_is_active ON cows (is_active);
