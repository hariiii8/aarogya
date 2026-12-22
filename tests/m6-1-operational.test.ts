import test from 'node:test';
import assert from 'node:assert/strict';
import { extractNeonDatasetReadiness, getOperationalDashboardMetrics } from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M6.1: Neon dataset readiness and operational dashboard metrics', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const ds = await extractNeonDatasetReadiness();
  assert.equal(ds.source, 'neon');
  assert.equal(ds.readiness.trainingReady, false);

  const dash = await getOperationalDashboardMetrics();
  assert.equal(dash.source, 'neon');
  assert.ok(dash.metrics);
  assert.equal(typeof dash.metrics.activeCows, 'number');
  assert.equal(typeof dash.metrics.registeredDevices, 'number');
});
