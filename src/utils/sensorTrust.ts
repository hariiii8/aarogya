export interface SensorTrustResponse {
  cowId: string;
  timestamp: string;
  status: 'VALID' | 'SUSPICIOUS' | 'INVALID';
  trustScore: number;
  gateDecision: 'ALLOW' | 'REVIEW' | 'BLOCK';
  reasons: string[];
  rawReading: {
    cowId?: string;
    temperatureC?: number | null;
    conductivityMsCm?: number | null;
    ruminationMinutes?: number | null;
    milkYieldLiters?: number | null;
  };
  source: string;
}

export async function validateCowSensorReading(payload: {
  cowId: string;
  temperatureC?: number | null;
  conductivityMsCm?: number | null;
  ruminationMinutes?: number | null;
  milkYieldLiters?: number | null;
  previousTemperatureC?: number | null;
}): Promise<SensorTrustResponse> {
  const res = await fetch('/api/sensor/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Sensor validation failed (${res.status})`);
  }
  return res.json();
}
