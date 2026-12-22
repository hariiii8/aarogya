import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateDailyFeatureInNeon,
  createCowInNeon,
  getCowDataQualitySummary,
  ingestSensorToNeon,
  recordHealthEventInNeon,
  updateHealthEventInNeon,
} from '../api/_db/queries';
import { getDbPool, runMigrations } from '../api/_db/neon';

test('M3: daily aggregation idempotency, data quality, and clinical event workflow in Neon', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const mig = await runMigrations();
  assert.equal(mig.applied, true);

  const code = 'TEMP-M3-001';
  await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);

  try {
    await createCowInNeon({ cow_code: code, name: 'M3LongitudinalCow', breed: 'Jersey' });

    // Ingest 1 valid + 1 invalid reading on same day
    await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.7,
      recordedAt: '2026-12-21T08:00:00Z',
    });
    await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 49.0,
      recordedAt: '2026-12-21T09:00:00Z',
    });

    // Data quality counts both valid and invalid
    const dq = await getCowDataQualitySummary(code);
    assert.equal(dq.summary?.totalReadings, 2);
    assert.equal(dq.summary?.validReadings, 1);
    assert.equal(dq.summary?.invalidReadings, 1);

    // Daily aggregation excludes invalid (average_temperature should be 38.7) and is idempotent
    const agg1 = await aggregateDailyFeatureInNeon(code, '2026-12-21');
    const agg2 = await aggregateDailyFeatureInNeon(code, '2026-12-21');
    assert.equal(agg1?.average_temperature, 38.7);
    assert.equal(agg2?.id, agg1?.id);

    // Clinical health event: suspected -> confirmed
    const ev = await recordHealthEventInNeon(code, {
      event_type: 'suspected_mastitis',
      event_date: '2026-12-21',
      clinical_confirmation: false,
      notes: 'Mild warmth in left rear quarter',
    });
    assert.equal(ev.clinical_confirmation, false);

    const confirmed = await updateHealthEventInNeon(ev.id, {
      clinical_confirmation: true,
      confirming_vet: 'Dr. Rajesh Sharma',
      resolution_status: 'TREATING',
    });
    assert.equal(confirmed?.clinical_confirmation, true);
    assert.equal(confirmed?.confirming_vet, 'Dr. Rajesh Sharma');
  } finally {
    await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);
  }
});
