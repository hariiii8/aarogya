import test from 'node:test';
import assert from 'node:assert/strict';
import { listModelVersionsFromNeon, runSupervisedTrainingGate } from '../api/_ml/pipeline';
import { getDbPool } from '../api/_db/neon';

test('M9: supervised training gate blocks training when real Neon data is insufficient', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const gate = await runSupervisedTrainingGate();
  assert.equal(gate.trained, false);
  assert.equal(gate.status, 'BLOCKED');
  assert.ok(gate.readiness.blockingReasons.length > 0);

  const models = await listModelVersionsFromNeon();
  assert.equal(models.source, 'neon');
  assert.ok(Array.isArray(models.models));
});
