import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeCowHealthTrend, evaluateMonitoringWarnings } from '../api/_monitoring/engine';
import { computeIndividualBaseline, DailyCowFeatureInput } from '../api/_ml/features';

function makeDays(temps: number[]): DailyCowFeatureInput[] {
  return temps.map((t, i) => ({
    featureDate: `2026-12-${String(i + 1).padStart(2, '0')}`,
    dailyMilkYield: 22,
    averageTemperature: t,
    averageConductivity: 4.8,
    ruminationMinutes: 450,
    scc: null,
    dataQualityStatus: 'VALID',
  }));
}

test('Phase 4 M24: classifies INSUFFICIENT_DATA, NORMAL_TREND, and ABNORMAL_TREND', () => {
  assert.equal(analyzeCowHealthTrend(makeDays([38.5, 38.6])).classification, 'INSUFFICIENT_DATA');

  const normalDays = makeDays([38.5, 38.5, 38.6, 38.5, 38.6, 38.5, 38.6]);
  const base = computeIndividualBaseline('average_temperature', normalDays.map((d) => d.averageTemperature));
  assert.equal(analyzeCowHealthTrend(normalDays, base).classification, 'NORMAL_TREND');

  const abnormalDays = makeDays([38.5, 38.5, 38.6, 38.5, 38.5, 39.7, 39.9]);
  assert.equal(analyzeCowHealthTrend(abnormalDays, base).classification, 'ABNORMAL_TREND');
});

test('Phase 4 M25/M26: separates HEALTH_WARNING, SENSOR_WARNING, and DEVICE_WARNING', () => {
  const abnormalDays = makeDays([38.5, 38.5, 38.6, 38.5, 38.5, 39.7, 39.9]);
  const base = computeIndividualBaseline('average_temperature', [38.5, 38.5, 38.6, 38.5, 38.5, 38.5, 38.6]);
  const trend = analyzeCowHealthTrend(abnormalDays, base);
  const warnings = evaluateMonitoringWarnings(trend, { invalidReadingsCount: 2, deviceOffline: true });

  assert.equal(warnings.length, 3);
  assert.deepEqual(
    warnings.map((w) => w.category),
    ['HEALTH_WARNING', 'SENSOR_WARNING', 'DEVICE_WARNING']
  );
  assert.ok(warnings[2].recommendations.some((r) => r.includes('ESP32')));
});

test('Phase 4: 005_phase4_monitoring_alerts.sql defines monitoring_alerts table', () => {
  const sql = fs.readFileSync(
    path.join(process.cwd(), 'db', 'migrations', '005_phase4_monitoring_alerts.sql'),
    'utf8'
  );
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS monitoring_alerts'));
});
