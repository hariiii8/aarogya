/**
 * Development-only ESP32 payload simulator.
 * Strictly refuses to target production URLs so simulated readings never enter production Neon data.
 */
const target = process.env.AAROGYA_DEV_URL || 'http://127.0.0.1:3000';
if (!target.includes('127.0.0.1') && !target.includes('localhost')) {
  console.error('Refusing to run dev simulator against non-local URL:', target);
  process.exit(1);
}

const deviceKey = process.env.ESP32_DEVICE_KEY || '';
const mode = process.argv[2] || 'valid';
const now = new Date().toISOString();

const payloads = {
  valid: { deviceId: 'dev-esp32-01', cowId: 'C-DEV-01', sensorId: 'temp-01', sensorType: 'body_temperature', temperature: 38.6, unit: 'C', timestamp: now, sequenceNumber: 1, payloadVersion: '1.0' },
  invalid: { deviceId: 'dev-esp32-01', cowId: 'C-DEV-01', sensorId: 'temp-01', sensorType: 'body_temperature', temperature: 99.9, unit: 'C', timestamp: now, sequenceNumber: 2, payloadVersion: '1.0' },
  delayed: { deviceId: 'dev-esp32-01', cowId: 'C-DEV-01', sensorId: 'temp-01', sensorType: 'body_temperature', temperature: 38.5, unit: 'C', timestamp: new Date(Date.now() - 3600_000).toISOString(), sequenceNumber: 3, payloadVersion: '1.0' },
};

const body = payloads[mode] || payloads.valid;
const res = await fetch(`${target}/api/sensor/ingest`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(deviceKey ? { 'x-device-key': deviceKey } : {}) },
  body: JSON.stringify(body),
});
console.log(mode, res.status, await res.text());
