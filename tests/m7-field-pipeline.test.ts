import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCowInNeon,
  ingestSensorToNeon,
  listDevicesFromNeon,
  registerDeviceInNeon,
} from '../api/_db/queries';
import { getDbPool } from '../api/_db/neon';

test('M7: enforces device cow assignment and updates battery/RSSI heartbeat in Neon', async () => {
  const pool = getDbPool();
  if (!pool) return;

  const cow1 = 'TEMP-M7-001';
  const cow2 = 'TEMP-M7-002';
  const devId = 'ESP32-TEMP-M7-01';
  await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
  await pool.query('DELETE FROM cows WHERE cow_code IN ($1, $2)', [cow1, cow2]);

  try {
    await createCowInNeon({ cow_code: cow1, name: 'M7Cow1', breed: 'Jersey' });
    await createCowInNeon({ cow_code: cow2, name: 'M7Cow2', breed: 'Jersey' });
    await registerDeviceInNeon({ device_identifier: devId, cow_code: cow1, firmware_version: 'v1.1.0' });

    // Valid reading for assigned cow1 updates heartbeat
    const ok = await ingestSensorToNeon({
      cowCode: cow1,
      sensorType: 'temperature',
      value: 38.6,
      deviceId: devId,
      batteryPct: 88,
      rssiDbm: -62,
      recordedAt: '2026-12-21T08:00:00Z',
    });
    assert.equal(ok.saved, true);

    const devs = await listDevicesFromNeon();
    const d = devs.devices.find((x: any) => x.device_identifier === devId);
    assert.equal(d?.last_battery_pct, 88);
    assert.equal(d?.last_rssi_dbm, -62);
    assert.ok(d?.last_seen_at);

    // Wrong cow assignment must be rejected
    const wrongCow = await ingestSensorToNeon({
      cowCode: cow2,
      sensorType: 'temperature',
      value: 38.5,
      deviceId: devId,
      recordedAt: '2026-12-21T08:05:00Z',
    });
    assert.equal(wrongCow.saved, false);
    assert.match(wrongCow.error || '', /different cow/);
  } finally {
    await pool.query('DELETE FROM devices WHERE device_identifier = $1', [devId]);
    await pool.query('DELETE FROM cows WHERE cow_code IN ($1, $2)', [cow1, cow2]);
  }
});
