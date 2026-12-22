import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  clearSensorHistoryForTests,
  getSensorHistory,
  ingestSensorReading,
  reloadSensorHistoryFromStore,
} from '../api/sensor/ingest';

test('persists readings across simulated server restart and preserves sequential validation', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aarogya-sensor-'));
  const logFile = path.join(tmpDir, 'sensor_readings.jsonl');
  process.env.AAROGYA_SENSOR_LOG_PATH = logFile;

  try {
    clearSensorHistoryForTests();
    const r1 = ingestSensorReading({
      cowId: 'C-024',
      sensorId: 'TEMP-01',
      sensorType: 'temperature',
      value: 38.5,
      timestamp: '2026-12-21T08:00:00Z',
    });
    assert.equal(r1.storage?.saved, true);
    assert.equal(r1.storage?.mode, 'file-jsonl');

    // Simulate server restart by clearing memory and reloading from disk
    reloadSensorHistoryFromStore();
    const loaded = getSensorHistory('C-024');
    assert.equal(loaded.length, 1);

    // Second reading after restart should still detect >2.0C jump
    const r2 = ingestSensorReading({
      cowId: 'C-024',
      sensorId: 'TEMP-01',
      sensorType: 'temperature',
      value: 41.3,
      timestamp: '2026-12-21T09:00:00Z',
    });
    assert.equal(r2.validation.status, 'SUSPICIOUS');
    assert.equal(r2.validation.gateDecision, 'REVIEW');
    assert.ok(r2.validation.reasons.some((m) => m.includes('Sudden temperature jump')));
  } finally {
    delete process.env.AAROGYA_SENSOR_LOG_PATH;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('handles storage failure gracefully without discarding rawReading', () => {
  // Point to a path inside a non-existent/invalid drive or file-as-dir to trigger write error
  const tmpFile = path.join(os.tmpdir(), `aarogya-file-${Date.now()}.txt`);
  fs.writeFileSync(tmpFile, 'not-a-dir');
  process.env.AAROGYA_SENSOR_LOG_PATH = path.join(tmpFile, 'nested', 'readings.jsonl');

  try {
    clearSensorHistoryForTests();
    const res = ingestSensorReading({
      cowId: 'C-008',
      sensorId: 'TEMP-03',
      sensorType: 'temperature',
      value: 49.0,
      timestamp: '2026-12-21T10:00:00Z',
    });
    assert.equal(res.validation.gateDecision, 'BLOCK');
    assert.equal(res.rawReading.value, 49.0);
    assert.equal(res.storage?.saved, false);
    assert.equal(res.storage?.mode, 'memory-fallback');
  } finally {
    delete process.env.AAROGYA_SENSOR_LOG_PATH;
    fs.rmSync(tmpFile, { force: true });
  }
});
