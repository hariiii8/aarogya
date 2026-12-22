import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSensorHistoryForTests,
  getSensorHistory,
  ingestSensorReading,
} from '../api/sensor/ingest';

test('sequential temperature jump is detected automatically per cow & sensor', () => {
  clearSensorHistoryForTests();
  const r1 = ingestSensorReading({
    cowId: 'C-024',
    sensorId: 'TEMP-01',
    sensorType: 'temperature',
    value: 38.6,
    unit: '°C',
    timestamp: '2026-12-21T08:00:00Z',
  });
  assert.equal(r1.validation.gateDecision, 'ALLOW');

  const r2 = ingestSensorReading({
    cowId: 'C-024',
    sensorId: 'TEMP-01',
    sensorType: 'temperature',
    value: 41.2,
    unit: '°C',
    timestamp: '2026-12-21T09:00:00Z',
  });
  assert.equal(r2.validation.status, 'SUSPICIOUS');
  assert.equal(r2.validation.gateDecision, 'REVIEW');
  assert.ok(r2.validation.reasons.some((msg) => msg.includes('Sudden temperature jump')));
});

test('multiple sensors for one cow are tracked independently', () => {
  clearSensorHistoryForTests();
  const ec = ingestSensorReading({
    cowId: 'C-024',
    sensorId: 'EC-01',
    sensorType: 'conductivity',
    value: 6.8,
    timestamp: '2026-12-21T08:00:00Z',
  });
  const rum = ingestSensorReading({
    cowId: 'C-024',
    sensorId: 'RUM-01',
    sensorType: 'rumination',
    value: 420,
    timestamp: '2026-12-21T08:00:00Z',
  });
  assert.equal(ec.validation.gateDecision, 'ALLOW');
  assert.equal(rum.validation.gateDecision, 'ALLOW');
  assert.equal(getSensorHistory('C-024').length, 2);
});

test('missing timestamp is flagged and duplicate reading is detected', () => {
  clearSensorHistoryForTests();
  const missingTs = ingestSensorReading({
    cowId: 'C-015',
    sensorId: 'TEMP-02',
    sensorType: 'temperature',
    value: 38.5,
  });
  assert.equal(missingTs.timestampMissing, true);

  const first = ingestSensorReading({
    cowId: 'C-015',
    sensorId: 'TEMP-02',
    sensorType: 'temperature',
    value: 38.7,
    timestamp: '2026-12-21T10:00:00Z',
  });
  assert.equal(first.duplicate, false);

  const dup = ingestSensorReading({
    cowId: 'C-015',
    sensorId: 'TEMP-02',
    sensorType: 'temperature',
    value: 38.7,
    timestamp: '2026-12-21T10:00:00Z',
  });
  assert.equal(dup.duplicate, true);
});

test('invalid reading is BLOCKED but retained in history with rawReading intact', () => {
  clearSensorHistoryForTests();
  const bad = ingestSensorReading({
    cowId: 'C-008',
    sensorId: 'TEMP-03',
    sensorType: 'temperature',
    value: 49.5,
    timestamp: '2026-12-21T11:00:00Z',
  });
  assert.equal(bad.validation.gateDecision, 'BLOCK');
  assert.equal(bad.rawReading.value, 49.5);
  const stored = getSensorHistory('C-008');
  assert.equal(stored.length, 1);
  assert.equal(stored[0].rawReading.value, 49.5);
});
