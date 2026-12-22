import fs from 'node:fs';
import path from 'node:path';
import type { StoredSensorRecord } from './ingest';

export type StorageMode = 'file-jsonl' | 'memory-fallback' | 'unconfigured';

export interface SensorStoreResult {
  saved: boolean;
  mode: StorageMode;
  error?: string;
}

const DEFAULT_LOG_PATH = path.join(process.cwd(), 'data', 'sensor_readings.jsonl');

function getLogPath(): string {
  return process.env.AAROGYA_SENSOR_LOG_PATH || DEFAULT_LOG_PATH;
}

export function loadPersistedRecords(): StoredSensorRecord[] {
  const logPath = getLogPath();
  try {
    if (!fs.existsSync(logPath)) return [];
    const content = fs.readFileSync(logPath, 'utf8');
    const records: StoredSensorRecord[] = [];
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        records.push(JSON.parse(trimmed));
      } catch {
        // Skip malformed line without crashing
      }
    }
    return records;
  } catch {
    return [];
  }
}

export function appendPersistedRecord(record: StoredSensorRecord): SensorStoreResult {
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL && !process.env.AAROGYA_SENSOR_LOG_PATH) {
    return {
      saved: false,
      mode: 'unconfigured',
      error: 'DATABASE_URL is not configured for production persistence',
    };
  }
  const logPath = getLogPath();
  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    fs.appendFileSync(logPath, JSON.stringify(record) + '\n', 'utf8');
    return { saved: true, mode: 'file-jsonl' };
  } catch (err: any) {
    return {
      saved: false,
      mode: 'memory-fallback',
      error: err?.message || 'Failed to persist sensor reading to disk',
    };
  }
}
