import test from 'node:test';
import assert from 'node:assert/strict';
import { getDeviceCommStatus } from '../src/utils/deviceStatus';

test('M10: getDeviceCommStatus distinguishes DISABLED, NEVER CONNECTED, RECENT / ONLINE, and STALE / OFFLINE', () => {
  const now = new Date('2026-12-21T12:00:00Z').getTime();

  assert.equal(getDeviceCommStatus({ status: 'DISABLED', last_seen_at: '2026-12-21T11:59:00Z' }, now), 'DISABLED');
  assert.equal(getDeviceCommStatus({ status: 'ACTIVE', last_seen_at: null }, now), 'NEVER CONNECTED');
  assert.equal(getDeviceCommStatus({ status: 'ACTIVE', last_seen_at: 'not-a-date' }, now), 'NEVER CONNECTED');
  assert.equal(getDeviceCommStatus({ status: 'ACTIVE', last_seen_at: '2026-12-21T11:50:00Z' }, now), 'RECENT / ONLINE');
  assert.equal(getDeviceCommStatus({ status: 'ACTIVE', last_seen_at: '2026-12-21T11:00:00Z' }, now), 'STALE / OFFLINE');
});
