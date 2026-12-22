import test from 'node:test';
import assert from 'node:assert/strict';
import { createCowInNeon, getCowHistoryFromNeon, ingestSensorToNeon } from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M2 ESP32: valid payload, out-of-range BLOCK, duplicate prevention, and unknown cow', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const code = 'TEMP-M2-001';
  await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);

  try {
    await createCowInNeon({ cow_code: code, name: 'ESP32TestCow', breed: 'Jersey' });

    const ok = await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.6,
      unit: '°C',
      recordedAt: '2026-12-21T08:00:00Z',
    });
    assert.equal(ok.saved, true);
    assert.equal(ok.duplicate, false);
    assert.equal(ok.validation?.gateDecision, 'ALLOW');

    // Duplicate reading
    const dup = await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.6,
      unit: '°C',
      recordedAt: '2026-12-21T08:00:00Z',
    });
    assert.equal(dup.saved, true);
    assert.equal(dup.duplicate, true);

    // Out-of-range reading (BLOCKED but preserved)
    const bad = await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 48.0,
      unit: '°C',
      recordedAt: '2026-12-21T09:00:00Z',
    });
    assert.equal(bad.saved, true);
    assert.equal(bad.validation?.gateDecision, 'BLOCK');

    const hist = await getCowHistoryFromNeon(code);
    assert.equal(hist.records.length, 2);

    // Unknown cow
    const unknown = await ingestSensorToNeon({
      cowCode: 'UNKNOWN-COW-999',
      sensorType: 'temperature',
      value: 38.5,
    });
    assert.equal(unknown.saved, false);
  } finally {
    await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);
  }
});
