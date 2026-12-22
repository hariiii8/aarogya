import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSensorTrust } from '../api/sensor/validate';

test('valid sensor reading returns VALID, trustScore 100, and ALLOW', () => {
  const res = evaluateSensorTrust({
    cowId: 'C-024',
    temperatureC: 38.6,
    conductivityMsCm: 4.8,
    ruminationMinutes: 460,
    milkYieldLiters: 22.5,
    previousTemperatureC: 38.5,
  });
  assert.equal(res.status, 'VALID');
  assert.equal(res.trustScore, 100);
  assert.equal(res.gateDecision, 'ALLOW');
  assert.equal(res.rawReading.temperatureC, 38.6);
});

test('missing temperature returns INVALID, BLOCK, and preserves rawReading', () => {
  const res = evaluateSensorTrust({
    cowId: 'C-024',
    temperatureC: null,
    conductivityMsCm: 5.0,
  });
  assert.equal(res.status, 'INVALID');
  assert.equal(res.gateDecision, 'BLOCK');
  assert.ok(res.trustScore < 60);
  assert.equal(res.rawReading.cowId, 'C-024');
  assert.equal(res.rawReading.temperatureC, null);
});

test('out-of-range readings return INVALID and BLOCK without discarding rawReading', () => {
  const res = evaluateSensorTrust({
    cowId: 'C-015',
    temperatureC: 45.0,
    conductivityMsCm: 15.0,
    ruminationMinutes: -5,
    milkYieldLiters: 95,
  });
  assert.equal(res.status, 'INVALID');
  assert.equal(res.gateDecision, 'BLOCK');
  assert.equal(res.trustScore, 0);
  assert.equal(res.rawReading.temperatureC, 45.0);
  assert.equal(res.rawReading.conductivityMsCm, 15.0);
});

test('suspicious temperature and sudden jump return SUSPICIOUS and REVIEW', () => {
  const res = evaluateSensorTrust({
    cowId: 'C-008',
    temperatureC: 41.8,
    previousTemperatureC: 38.9,
  });
  assert.equal(res.status, 'SUSPICIOUS');
  assert.equal(res.gateDecision, 'REVIEW');
  assert.equal(res.trustScore, 60);
});
