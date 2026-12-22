import assert from 'node:assert/strict';
import test from 'node:test';
import { computeFutureHealthIntelligence } from '../api/_ml/futureHealth';

test('computeFutureHealthIntelligence reports INSUFFICIENT_DATA when <5 valid readings exist', () => {
  const res = computeFutureHealthIntelligence(
    'C-101',
    [
      { timestamp: '2026-12-20T08:00:00Z', temperatureC: 38.5, heartRateBpm: 68, activityIndex: 1.2, validationStatus: 'VALID' },
      { timestamp: '2026-12-21T08:00:00Z', temperatureC: 99.0, heartRateBpm: 70, activityIndex: 1.1, validationStatus: 'INVALID' },
    ],
    { temperatureC: 38.5, heartRateBpm: 68, activityIndex: 1.2 }
  );

  assert.equal(res.status, 'INSUFFICIENT_DATA');
  assert.equal(res.validObservationCount, 1);
  assert.equal(res.trends[0].direction, 'INSUFFICIENT_DATA');
});

test('computeFutureHealthIntelligence detects gradual temperature rise + activity drop as HIGH_CONCERN', () => {
  const obs = [
    { timestamp: '2026-12-15T08:00:00Z', temperatureC: 38.5, heartRateBpm: 66, activityIndex: 1.3, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-16T08:00:00Z', temperatureC: 38.6, heartRateBpm: 68, activityIndex: 1.25, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-17T08:00:00Z', temperatureC: 38.8, heartRateBpm: 70, activityIndex: 1.15, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-18T08:00:00Z', temperatureC: 39.0, heartRateBpm: 74, activityIndex: 1.05, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-19T08:00:00Z', temperatureC: 39.3, heartRateBpm: 78, activityIndex: 0.95, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-20T08:00:00Z', temperatureC: 39.5, heartRateBpm: 80, activityIndex: 0.85, validationStatus: 'VALID' as const },
    { timestamp: '2026-12-21T08:00:00Z', temperatureC: 39.7, heartRateBpm: 82, activityIndex: 0.8, validationStatus: 'VALID' as const },
  ];

  const res = computeFutureHealthIntelligence('C-102', obs, {
    temperatureC: 38.5,
    heartRateBpm: 66,
    activityIndex: 1.3,
  });

  assert.equal(res.status, 'HIGH_CONCERN');
  assert.equal(res.hasSufficientBaseline, true);
  assert.equal(res.trends.find((t) => t.metric === 'temperature')?.direction, 'INCREASING');
  assert.equal(res.trends.find((t) => t.metric === 'activity')?.direction, 'DECREASING');
  assert.ok(res.disclaimer.includes('not a veterinary diagnosis'));
});
