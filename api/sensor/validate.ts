import { readJsonBody, sendJson } from '../_shared';

export interface SensorReadingInput {
  cowId?: string;
  temperatureC?: number | null;
  conductivityMsCm?: number | null;
  ruminationMinutes?: number | null;
  milkYieldLiters?: number | null;
  previousTemperatureC?: number | null;
  timestamp?: string;
}

export interface SensorTrustResult {
  cowId: string;
  timestamp: string;
  status: 'VALID' | 'SUSPICIOUS' | 'INVALID';
  trustScore: number;
  gateDecision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  reasons: string[];
  rawReading: SensorReadingInput;
  source: 'aarogya-sensor-trust-v1';
}

export function evaluateSensorTrust(input: SensorReadingInput): SensorTrustResult {
  const cowId = String(input.cowId || 'UNKNOWN');
  const timestamp = input.timestamp || new Date().toISOString();
  const reasons: string[] = [];
  let trustScore = 100;
  let status: 'VALID' | 'SUSPICIOUS' | 'INVALID' = 'VALID';

  const temp = input.temperatureC;
  if (temp === undefined || temp === null || Number.isNaN(Number(temp))) {
    trustScore -= 45;
    status = 'INVALID';
    reasons.push('Missing body/milk temperature reading');
  } else {
    const t = Number(temp);
    if (t < 35.0 || t > 43.0) {
      trustScore -= 50;
      status = 'INVALID';
      reasons.push(`Temperature ${t}°C outside physiological bovine range (35.0–43.0°C)`);
    } else if (t < 37.5 || t > 41.5) {
      trustScore -= 20;
      if (status === 'VALID') status = 'SUSPICIOUS';
      reasons.push(`Temperature ${t}°C is near extreme clinical bounds (37.5–41.5°C)`);
    }
    if (input.previousTemperatureC !== undefined && input.previousTemperatureC !== null) {
      const delta = Math.abs(t - Number(input.previousTemperatureC));
      if (delta > 2.0) {
        trustScore -= 20;
        if (status === 'VALID') status = 'SUSPICIOUS';
        reasons.push(`Sudden temperature jump of ${delta.toFixed(1)}°C (>2.0°C)`);
      }
    }
  }

  if (input.conductivityMsCm !== undefined && input.conductivityMsCm !== null) {
    const ec = Number(input.conductivityMsCm);
    if (ec < 2.0 || ec > 12.0) {
      trustScore -= 25;
      status = 'INVALID';
      reasons.push(`Milk conductivity ${ec} mS/cm outside valid sensor range (2.0–12.0 mS/cm)`);
    }
  }

  if (input.ruminationMinutes !== undefined && input.ruminationMinutes !== null) {
    const rum = Number(input.ruminationMinutes);
    if (rum < 0 || rum > 900) {
      trustScore -= 20;
      status = 'INVALID';
      reasons.push(`Rumination ${rum} min/day outside valid range (0–900 min)`);
    }
  }

  if (input.milkYieldLiters !== undefined && input.milkYieldLiters !== null) {
    const y = Number(input.milkYieldLiters);
    if (y < 0 || y > 80) {
      trustScore -= 20;
      status = 'INVALID';
      reasons.push(`Milk yield ${y} L/day outside valid range (0–80 L)`);
    }
  }

  trustScore = Math.max(0, Math.min(100, trustScore));

  let gateDecision: 'ALLOW' | 'REVIEW' | 'BLOCK' = 'ALLOW';
  if (trustScore < 60 || status === 'INVALID') {
    gateDecision = 'BLOCK';
  } else if (trustScore < 80 || status === 'SUSPICIOUS') {
    gateDecision = 'REVIEW';
  }

  if (reasons.length === 0) {
    reasons.push('All provided sensor readings passed physiological and sequential checks');
  }

  return {
    cowId,
    timestamp,
    status,
    trustScore,
    gateDecision,
    reasons,
    rawReading: input,
    source: 'aarogya-sensor-trust-v1',
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  const body = readJsonBody(req);
  const result = evaluateSensorTrust(body || {});
  return sendJson(res, 200, result);
}
