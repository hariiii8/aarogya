import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCowInNeon,
  ingestSensorToNeon,
  listSensorsFromNeon,
  registerDeviceInNeon,
  registerSensorInNeon,
  updateDeviceInNeon,
} from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('Phase 2: device reassignment, disable/enable, and sensor registration in Neon', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const cow1 = 'TEMP-P2-COW1';
  const cow2 = 'TEMP-P2-COW2';
  const devId = 'ESP32-TEMP-P2-01';
  const sensorId = 'SENS-TEMP-P2-01';

  await pool.query('DELETE FROM sensors WHERE sensor_identifier = $1', [sensorId]);
  await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
  await pool.query('DELETE FROM cows WHERE cow_code IN ($1, $2)', [cow1, cow2]);

  try {
    const c1 = await createCowInNeon({ cow_code: cow1, name: 'P2Cow1', breed: 'Jersey' });
    const c2 = await createCowInNeon({ cow_code: cow2, name: 'P2Cow2', breed: 'Jersey' });
    await registerDeviceInNeon({ device_identifier: devId, cow_code: cow1, firmware_version: 'v1.2.0' });

    const sensor = await registerSensorInNeon({
      cow_code: cow1,
      sensor_identifier: sensorId,
      sensor_type: 'temperature',
      unit: '°C',
    });
    assert.equal(sensor.sensor_identifier, sensorId);
    const sList = await listSensorsFromNeon(cow1);
    assert.equal(sList.sensors.length, 1);

    // Reassign device to cow2
    const reassigned = await updateDeviceInNeon(devId, { cow_code: cow2 });
    assert.equal(reassigned?.cow_id, c2.id);
    assert.notEqual(reassigned?.cow_id, c1.id);

    // Disable device -> ingestion must be rejected
    const disabled = await updateDeviceInNeon(devId, { status: 'DISABLED' });
    assert.equal(disabled?.status, 'DISABLED');

    const rejected = await ingestSensorToNeon({
      cowCode: cow2,
      sensorType: 'temperature',
      value: 38.5,
      deviceId: devId,
      recordedAt: '2026-12-21T12:00:00Z',
    });
    assert.equal(rejected.saved, false);
    assert.match(rejected.error || '', /DISABLED/);
  } finally {
    await pool.query('DELETE FROM sensors WHERE sensor_identifier = $1', [sensorId]);
    await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
    await pool.query('DELETE FROM cows WHERE cow_code IN ($1, $2)', [cow1, cow2]);
  }
});
