import { readJsonBody, sendJson } from '../_shared';
import { evaluateSensorTrust, SensorTrustResult } from './validate';
import { appendPersistedRecord, loadPersistedRecords, SensorStoreResult } from './store';

export type SensorType = 'temperature' | 'conductivity' | 'rumination' | 'milk_yield';

export interface SensorIngestionInput {
  cowId?: string;
  sensorId?: string;
  sensorType?: SensorType | string;
  value?: number | null;
  unit?: string;
  timestamp?: string | null;
}

export interface StoredSensorRecord {
  id: string;
  cowId: string;
  sensorId: string;
  sensorType: string;
  value: number | null;
  unit: string;
  timestamp: string;
  timestampMissing: boolean;
  duplicate: boolean;
  rawReading: SensorIngestionInput;
  validation: SensorTrustResult;
  storage?: SensorStoreResult;
}

const historyStore = new Map<string, StoredSensorRecord[]>();
let hydrated = false;

function ensureHydrated(): void {
  if (hydrated) return;
  hydrated = true;
  for (const r of loadPersistedRecords()) {
    const key = `${r.cowId}::${r.sensorId}::${r.sensorType}`;
    const list = historyStore.get(key) || [];
    list.push(r);
    historyStore.set(key, list);
  }
}

export function reloadSensorHistoryFromStore(): void {
  historyStore.clear();
  hydrated = false;
  ensureHydrated();
}

export function clearSensorHistoryForTests(): void {
  historyStore.clear();
  hydrated = true;
}

export function getSensorHistory(cowId?: string): StoredSensorRecord[] {
  ensureHydrated();
  const all: StoredSensorRecord[] = [];
  for (const records of historyStore.values()) {
    for (const r of records) {
      if (!cowId || r.cowId === cowId) all.push(r);
    }
  }
  return all;
}

export function ingestSensorReading(input: SensorIngestionInput): StoredSensorRecord {
  ensureHydrated();
  const cowId = String(input.cowId || 'UNKNOWN').trim() || 'UNKNOWN';
  const sensorId = String(input.sensorId || 'DEFAULT_SENSOR').trim() || 'DEFAULT_SENSOR';
  const sensorType = String(input.sensorType || 'temperature').trim().toLowerCase();
  const unit = String(input.unit || (sensorType === 'temperature' ? '°C' : sensorType === 'conductivity' ? 'mS/cm' : sensorType === 'rumination' ? 'min/day' : 'L/day'));
  const timestampMissing = !input.timestamp || String(input.timestamp).trim() === '';
  const timestamp = timestampMissing ? new Date().toISOString() : String(input.timestamp);
  const value = input.value === undefined || input.value === null ? null : Number(input.value);

  const key = `${cowId}::${sensorId}::${sensorType}`;
  const existing = historyStore.get(key) || [];
  const prev = existing.length > 0 ? existing[existing.length - 1] : null;

  const duplicate = Boolean(
    prev &&
    !timestampMissing &&
    prev.timestamp === timestamp &&
    prev.value === value
  );

  const validationInput: Record<string, any> = {
    cowId,
    timestamp,
  };
  if (sensorType === 'temperature') {
    validationInput.temperatureC = value;
    if (prev && prev.value !== null) validationInput.previousTemperatureC = prev.value;
  } else if (sensorType === 'conductivity') {
    validationInput.conductivityMsCm = value;
    validationInput.temperatureC = 38.5; // neutral baseline when validating non-temp sensor alone
  } else if (sensorType === 'rumination') {
    validationInput.ruminationMinutes = value;
    validationInput.temperatureC = 38.5;
  } else if (sensorType === 'milk_yield') {
    validationInput.milkYieldLiters = value;
    validationInput.temperatureC = 38.5;
  }

  const validation = evaluateSensorTrust(validationInput);
  if (timestampMissing) {
    validation.reasons.push('Timestamp was missing; server assigned ingestion time');
    validation.trustScore = Math.max(0, validation.trustScore - 10);
    if (validation.gateDecision === 'ALLOW' && validation.trustScore < 80) {
      validation.gateDecision = 'REVIEW';
    }
  }
  if (duplicate) {
    validation.reasons.push('Duplicate reading detected (same cowId, sensorId, timestamp, and value)');
  }

  const record: StoredSensorRecord = {
    id: `${cowId}-${sensorId}-${Date.now()}-${existing.length + 1}`,
    cowId,
    sensorId,
    sensorType,
    value,
    unit,
    timestamp,
    timestampMissing,
    duplicate,
    rawReading: input,
    validation,
  };

  // Always retain record (including BLOCK/INVALID) for audit & investigation
  const storage = appendPersistedRecord(record);
  record.storage = storage;
  existing.push(record);
  historyStore.set(key, existing);

  return record;
}

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    const cowId = req.query?.cowId ? String(req.query.cowId) : undefined;
    return sendJson(res, 200, { records: getSensorHistory(cowId) });
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  const body = readJsonBody(req);
  const record = ingestSensorReading(body || {});
  return sendJson(res, 200, record);
}
