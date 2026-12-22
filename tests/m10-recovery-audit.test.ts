import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCowInNeon,
  getCowDailyFeaturesAndWindow,
  ingestSensorToNeon,
  recoverDailyFeaturesInNeon,
} from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M10 recovery audit: rejects invalid format, reversed range, and >31 day range', async () => {
  const badFmt = await recoverDailyFeaturesInNeon('C-024', '12-01-2026', '2026-12-07');
  assert.equal(badFmt.statusCode, 400);

  const reversed = await recoverDailyFeaturesInNeon('C-024', '2026-12-10', '2026-12-01');
  assert.equal(reversed.statusCode, 400);

  const tooLong = await recoverDailyFeaturesInNeon('C-024', '2026-11-01', '2026-12-15');
  assert.equal(tooLong.statusCode, 400);
});

test('M10 recovery audit: late-arriving reading + idempotent recovery in Neon', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const code = 'TEMP-REC-001';
  await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);

  try {
    await createCowInNeon({ cow_code: code, name: 'RecoveryTestCow', breed: 'Jersey' });
    await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.4,
      recordedAt: '2026-12-21T08:00:00Z',
    });
    // Late-arriving reading for same day
    await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.8,
      recordedAt: '2026-12-21T10:00:00Z',
    });

    const r1 = await recoverDailyFeaturesInNeon(code, '2026-12-21', '2026-12-21');
    assert.equal(r1.recovered, 1);
    const df1 = await getCowDailyFeaturesAndWindow(code);
    assert.ok(Math.abs((df1.dailyFeatures[0].averageTemperature ?? 0) - 38.6) < 1e-9);

    // Repeated recovery remains idempotent
    const r2 = await recoverDailyFeaturesInNeon(code, '2026-12-21', '2026-12-21');
    assert.equal(r2.recovered, 1);
    const df2 = await getCowDailyFeaturesAndWindow(code);
    assert.ok(Math.abs((df2.dailyFeatures[0].averageTemperature ?? 0) - 38.6) < 1e-9);
  } finally {
    await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);
  }
});
