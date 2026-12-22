import test from 'node:test';
import assert from 'node:assert/strict';
import { getCollectionOverviewFromNeon } from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M8: collection overview returns per-cow Neon progress and honest dataset readiness', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const res = await getCollectionOverviewFromNeon();
  assert.equal(res.source, 'neon');
  assert.ok(Array.isArray(res.cows));
  assert.equal(res.datasetReadiness.trainingReady, false);
});
