import test from 'node:test';
import assert from 'node:assert/strict';
import { auditDatasetQuality, buildTrainingSample } from '../api/_ml/dataset';
import { DailyCowFeatureInput } from '../api/_ml/features';

function makeDays(count: number): DailyCowFeatureInput[] {
  return Array.from({ length: count }, (_, i) => {
    const day = String(i + 1).padStart(2, '0');
    return {
      featureDate: `2026-12-${day}`,
      dailyMilkYield: 22,
      averageTemperature: 38.5 + i * 0.05,
      averageConductivity: 4.8,
      ruminationMinutes: 450,
      scc: null,
      dataQualityStatus: 'VALID',
    };
  });
}

test('M4: prevents future-data leakage after predictionDate', () => {
  const days = makeDays(10); // Dec 01 .. Dec 10
  const sample = buildTrainingSample('C-024', '2026-12-07', days, [], 48);
  assert.equal(sample.eligibility, 'ELIGIBLE');
  assert.equal(sample.windowEnd, '2026-12-07'); // Dec 08-10 excluded
  assert.equal(sample.label, 0);
});

test('M4: confirmed mastitis in horizon yields label=1; unconfirmed suspected yields UNKNOWN_OUTCOME', () => {
  const days = makeDays(7);
  const confirmed = buildTrainingSample(
    'C-024',
    '2026-12-07',
    days,
    [{ event_type: 'confirmed_mastitis', event_date: '2026-12-09', clinical_confirmation: true }],
    48
  );
  assert.equal(confirmed.eligibility, 'ELIGIBLE');
  assert.equal(confirmed.label, 1);

  const suspected = buildTrainingSample(
    'C-024',
    '2026-12-07',
    days,
    [{ event_type: 'suspected_mastitis', event_date: '2026-12-09', clinical_confirmation: false }],
    48
  );
  assert.equal(suspected.eligibility, 'UNKNOWN_OUTCOME');
  assert.equal(suspected.label, null);
});

test('M4: auditDatasetQuality blocks training when real samples are insufficient', () => {
  const days = makeDays(7);
  const s1 = buildTrainingSample('C-024', '2026-12-07', days, [], 48);
  const report = auditDatasetQuality([s1]);
  assert.equal(report.trainingReady, false);
  assert.ok(report.blockingReasons.length >= 2);
});
