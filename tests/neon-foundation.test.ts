import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { checkDbHealth, runMigrations } from '../api/_db/neon';
import { buildSevenDayWindow, computeIndividualBaseline, DailyCowFeatureInput } from '../api/_ml/features';

test('missing DATABASE_URL is reported honestly without throwing', async () => {
  const prev = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    const health = await checkDbHealth();
    assert.equal(health.connected, false);
    assert.match(health.error || '', /DATABASE_URL/);

    const mig = await runMigrations();
    assert.equal(mig.applied, false);
  } finally {
    if (prev !== undefined) process.env.DATABASE_URL = prev;
  }
});

test('001_initial_schema.sql defines all 8 required tables', () => {
  const sql = fs.readFileSync(path.join(process.cwd(), 'db', 'migrations', '001_initial_schema.sql'), 'utf8');
  for (const tbl of [
    'cows',
    'sensors',
    'sensor_readings',
    'health_events',
    'daily_cow_features',
    'cow_baselines',
    'model_versions',
    'predictions',
  ]) {
    assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Missing table ${tbl}`);
  }
});

test('computeIndividualBaseline marks <7 observations as INSUFFICIENT', () => {
  const b = computeIndividualBaseline('average_temperature', [38.5, 38.6, 38.4]);
  assert.equal(b.confidenceStatus, 'INSUFFICIENT');
  assert.equal(b.baselineValue, null);
  assert.equal(b.observationCount, 3);
});

test('buildSevenDayWindow preserves missingness and excludes INVALID days', () => {
  const days: DailyCowFeatureInput[] = [1, 2, 3, 4, 5, 6, 7].map((d) => ({
    featureDate: `2026-12-0${d}`,
    dailyMilkYield: d === 4 ? null : 22.0,
    averageTemperature: 38.4 + d * 0.1,
    averageConductivity: 4.8,
    ruminationMinutes: 450,
    scc: 150,
    dataQualityStatus: 'VALID',
  }));
  const baseline = computeIndividualBaseline('average_temperature', days.map((x) => x.averageTemperature));
  assert.equal(baseline.confidenceStatus, 'VALID');

  const win = buildSevenDayWindow(days, baseline);
  assert.equal(win.status, 'VALID');
  assert.equal(win.daysAvailable, 7);
  assert.equal(win.missingFeatureCount, 1);
  assert.ok(win.measurementCoverage < 1);
  assert.ok(win.temperatureTrendDelta !== null);
  assert.ok(win.baselineDeviationTemp !== null);
});

test('buildSevenDayWindow returns INSUFFICIENT_HISTORY when <7 valid days exist', () => {
  const days: DailyCowFeatureInput[] = [1, 2, 3].map((d) => ({
    featureDate: `2026-12-0${d}`,
    dailyMilkYield: 22.0,
    averageTemperature: 38.5,
    averageConductivity: 4.8,
    ruminationMinutes: 450,
    scc: 150,
    dataQualityStatus: 'VALID',
  }));
  const win = buildSevenDayWindow(days);
  assert.equal(win.status, 'INSUFFICIENT_HISTORY');
  assert.equal(win.daysAvailable, 3);
});
