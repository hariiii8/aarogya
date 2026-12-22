import test from 'node:test';
import assert from 'node:assert/strict';
import {
  archiveCowInNeon,
  createCowInNeon,
  getCowFromNeon,
  getCowHistoryFromNeon,
  ingestSensorToNeon,
  listCowsFromNeon,
} from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M1: cow create, sensor ingest, archive, and historical preservation in Neon', async () => {
  const pool = getDbPool();
  if (!pool) {
    // Skip gracefully if DATABASE_URL is not set
    return;
  }

  const code = 'TEMP-M1-001';
  await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);

  try {
    const cow = await createCowInNeon({ cow_code: code, name: 'M1TestCow', breed: 'Jersey' });
    assert.equal(cow.cow_code, code);

    const ing = await ingestSensorToNeon({
      cowCode: code,
      sensorType: 'temperature',
      value: 38.6,
      recordedAt: '2026-12-21T08:00:00Z',
    });
    assert.equal(ing.saved, true);

    const archived = await archiveCowInNeon(cow.id);
    assert.ok(archived);

    // Archived cow must not appear in active list
    const active = await listCowsFromNeon();
    assert.equal(active.cows.some((c) => c.cow_code === code), false);

    // Archived cow and its historical sensor readings remain retrievable
    const fetched = await getCowFromNeon(code);
    assert.ok(fetched);
    const hist = await getCowHistoryFromNeon(code);
    assert.equal(hist.records.length, 1);
  } finally {
    await pool.query('DELETE FROM cows WHERE cow_code = $1', [code]);
  }
});
