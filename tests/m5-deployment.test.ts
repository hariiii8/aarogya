import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCowInNeon,
  getCowDailyFeaturesAndWindow,
  ingestSensorToNeon,
  listDevicesFromNeon,
  registerDeviceInNeon,
} from '../api/_db/queries';
import { getDbPool, runMigrations } from '../api/_db/neon';

test('M5: device registration and automatic daily aggregation on ingest in Neon', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const mig = await runMigrations();
  assert.equal(mig.applied, true);

  const cowCode = 'TEMP-M5-001';
  const devId = 'ESP32-TEMP-M5-01';
  await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
  await pool.query('DELETE FROM cows WHERE cow_code = $1', [cowCode]);

  try {
    await createCowInNeon({ cow_code: cowCode, name: 'M5FieldCow', breed: 'Jersey' });
    const dev = await registerDeviceInNeon({
      device_identifier: devId,
      cow_code: cowCode,
      firmware_version: 'v1.0.0',
    });
    assert.equal(dev.device_identifier, devId);

    const list = await listDevicesFromNeon();
    assert.ok(list.devices.some((d: any) => d.device_identifier === devId));

    // Ingest reading -> should automatically trigger daily_cow_features aggregation
    await ingestSensorToNeon({
      cowCode,
      sensorType: 'temperature',
      value: 38.5,
      recordedAt: '2026-12-21T08:00:00Z',
    });

    const df = await getCowDailyFeaturesAndWindow(cowCode);
    assert.equal(df.dailyFeatures.length, 1);
    assert.equal(df.dailyFeatures[0].averageTemperature, 38.5);
  } finally {
    await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
    await pool.query('DELETE FROM cows WHERE cow_code = $1', [cowCode]);
  }
});
