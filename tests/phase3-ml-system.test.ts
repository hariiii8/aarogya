import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBinaryMetrics } from '../api/_ml/evaluate';
import { deployValidatedModelInNeon, getDeployedModelFromNeon } from '../api/_ml/pipeline';
import { predictLogisticRegression, trainLogisticRegression } from '../api/_ml/trainer';
import { MlTrainingSample } from '../api/_ml/dataset';

test('Phase 3: computeBinaryMetrics computes precision, recall, F1, specificity, and Brier score', () => {
  const m = computeBinaryMetrics([1, 1, 0, 0], [0.9, 0.4, 0.2, 0.1], 0.5);
  assert.equal(m.tp, 1);
  assert.equal(m.fn, 1);
  assert.equal(m.tn, 2);
  assert.equal(m.fp, 0);
  assert.equal(m.precision, 1);
  assert.equal(m.recall, 0.5);
  assert.equal(m.specificity, 1);
  assert.ok(m.brierScore > 0 && m.brierScore < 0.2);
});

test('Phase 3: deployValidatedModelInNeon refuses unknown or unvalidated models', async () => {
  const res = await deployValidatedModelInNeon('v0.0.0-nonexistent');
  assert.equal(res.deployed, false);

  const deployed = await getDeployedModelFromNeon();
  assert.equal(deployed, null);
});

test('Phase 3: trainLogisticRegression and predictLogisticRegression on isolated fixtures', () => {
  const mk = (delta: number, dev: number, label: 0 | 1): MlTrainingSample => ({
    cowId: 'FIXTURE',
    predictionTimestamp: '2026-12-21T00:00:00Z',
    horizonHours: 48,
    windowStart: '2026-12-14',
    windowEnd: '2026-12-21',
    eligibility: 'ELIGIBLE',
    label,
    temperatureTrendDelta: delta,
    baselineDeviationTemp: dev,
    measurementCoverage: 1,
    missingFeatureCount: 0,
  });
  const samples = [mk(1.2, 1.1, 1), mk(1.5, 1.3, 1), mk(0.0, 0.0, 0), mk(-0.1, -0.1, 0)];
  const artifact = trainLogisticRegression(samples, { epochs: 200 });
  const pPos = predictLogisticRegression(artifact, mk(1.4, 1.2, 1));
  const pNeg = predictLogisticRegression(artifact, mk(0.0, 0.0, 0));
  assert.ok(pPos.probability > pNeg.probability);
  const metrics = computeBinaryMetrics([1, 0], [pPos.probability, pNeg.probability]);
  assert.equal(metrics.rocAuc, 1);
});
