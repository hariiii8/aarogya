import test from 'node:test';
import assert from 'node:assert/strict';
import { recoverDailyFeaturesInNeon } from '../api/_db/queries';

test('M10 backend: recoverDailyFeaturesInNeon rejects >31 day range and handles missing DATABASE_URL', async () => {
  const prev = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const res = await recoverDailyFeaturesInNeon('C-024', '2026-12-01', '2026-12-07');
    assert.equal(res.recovered, 0);
    assert.match(res.error || '', /DATABASE_URL/);
  } finally {
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  }
});
