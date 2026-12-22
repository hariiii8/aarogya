import assert from 'node:assert/strict';
import test from 'node:test';
import { explainCowFactorChanges } from '../api/_ml/explainer';

test('explainCowFactorChanges ranks largest baseline deviation first in plain language', () => {
  const explanations = explainCowFactorChanges(
    { temperatureC: 39.8, heartRateBpm: 70, activityIndex: null },
    { temperatureC: 38.5, heartRateBpm: 68, activityIndex: 1.2 }
  );

  assert.equal(explanations[0].factor, 'Body Temperature');
  assert.equal(explanations[0].direction, 'HIGHER_THAN_USUAL');
  assert.equal(explanations[0].deviation, 1.3);
  assert.ok(explanations[0].farmerMessage.includes('higher than this cow'));

  const activity = explanations.find((e) => e.factor === 'Movement & Activity');
  assert.equal(activity?.direction, 'MISSING');
  assert.ok(activity?.farmerMessage.includes('Not enough recent readings yet'));
});
