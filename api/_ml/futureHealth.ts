import { explainCowFactorChanges, FactorExplanation } from './explainer';

export interface HistoricalObservation {
  timestamp: string;
  temperatureC: number | null;
  heartRateBpm: number | null;
  activityIndex: number | null;
  validationStatus?: 'VALID' | 'SUSPICIOUS' | 'INVALID';
}

export interface TrendEstimate {
  metric: 'temperature' | 'heartRate' | 'activity';
  label: string;
  unit: string;
  currentValue: number | null;
  baselineValue: number | null;
  estimatedNextValue: number | null;
  direction: 'INCREASING' | 'DECREASING' | 'STABLE' | 'INSUFFICIENT_DATA';
  reliability: 'MODERATE' | 'LOW' | 'INSUFFICIENT';
  sampleCount: number;
}

export interface FutureHealthIntelligence {
  cowId: string;
  status: 'NORMAL' | 'NEEDS_ATTENTION' | 'HIGH_CONCERN' | 'INSUFFICIENT_DATA';
  statusLabel: string;
  summaryMessage: string;
  nextStep: string;
  hasSufficientBaseline: boolean;
  validObservationCount: number;
  trends: TrendEstimate[];
  factorExplanations: FactorExplanation[];
  disclaimer: string;
}

function linearSlope(values: number[]): number {
  const n = values.length;
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  return denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
}

function buildTrend(
  metric: 'temperature' | 'heartRate' | 'activity',
  label: string,
  unit: string,
  series: number[],
  baselineValue: number | null,
  slopeThreshold: number
): TrendEstimate {
  const n = series.length;
  const currentValue = n > 0 ? series[n - 1] : null;
  if (n < 5) {
    return {
      metric,
      label,
      unit,
      currentValue,
      baselineValue,
      estimatedNextValue: null,
      direction: 'INSUFFICIENT_DATA',
      reliability: 'INSUFFICIENT',
      sampleCount: n,
    };
  }

  const slope = linearSlope(series.slice(-7));
  const direction =
    slope > slopeThreshold ? 'INCREASING' : slope < -slopeThreshold ? 'DECREASING' : 'STABLE';
  const estimatedNextValue =
    currentValue !== null ? Number((currentValue + slope).toFixed(2)) : null;

  return {
    metric,
    label,
    unit,
    currentValue,
    baselineValue,
    estimatedNextValue,
    direction,
    reliability: n >= 10 ? 'MODERATE' : 'LOW',
    sampleCount: n,
  };
}

export function computeFutureHealthIntelligence(
  cowId: string,
  observations: HistoricalObservation[],
  baseline: { temperatureC: number | null; heartRateBpm: number | null; activityIndex: number | null }
): FutureHealthIntelligence {
  const valid = observations
    .filter((o) => o.validationStatus !== 'INVALID')
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const temps = valid.map((o) => o.temperatureC).filter((v): v is number => v !== null);
  const hrs = valid.map((o) => o.heartRateBpm).filter((v): v is number => v !== null);
  const acts = valid.map((o) => o.activityIndex).filter((v): v is number => v !== null);

  const latest = valid[valid.length - 1] ?? {
    temperatureC: null,
    heartRateBpm: null,
    activityIndex: null,
  };

  const hasSufficientBaseline =
    valid.length >= 7 && baseline.temperatureC !== null;

  const trends: TrendEstimate[] = [
    buildTrend('temperature', 'Body Temperature', '°C', temps, baseline.temperatureC, 0.08),
    buildTrend('heartRate', 'Heart Rate', 'bpm', hrs, baseline.heartRateBpm, 1.5),
    buildTrend('activity', 'Movement & Activity', '', acts, baseline.activityIndex, 0.05),
  ];

  const factorExplanations = explainCowFactorChanges(
    {
      temperatureC: latest.temperatureC,
      heartRateBpm: latest.heartRateBpm,
      activityIndex: latest.activityIndex,
    },
    baseline
  );

  const abnormalFactors = factorExplanations.filter(
    (f) => f.direction === 'HIGHER_THAN_USUAL' || f.direction === 'LOWER_THAN_USUAL'
  );
  const concerningTrends = trends.filter(
    (t) =>
      (t.metric === 'temperature' && t.direction === 'INCREASING') ||
      (t.metric === 'heartRate' && t.direction === 'INCREASING') ||
      (t.metric === 'activity' && t.direction === 'DECREASING')
  );

  let status: FutureHealthIntelligence['status'] = 'NORMAL';
  let statusLabel = 'Doing Well';
  let summaryMessage = 'Recent readings are close to this cow’s usual pattern.';
  let nextStep = 'Continue normal daily care and regular milking checks.';

  if (valid.length < 5) {
    status = 'INSUFFICIENT_DATA';
    statusLabel = 'Not Enough Information Yet';
    summaryMessage = `Only ${valid.length} valid reading(s) available. At least 5–7 readings are needed to understand this cow's usual pattern.`;
    nextStep = 'Keep the monitoring device connected so AAROGYA can learn this cow’s normal pattern.';
  } else if (abnormalFactors.length >= 2 || (abnormalFactors.length >= 1 && concerningTrends.length >= 1)) {
    status = 'HIGH_CONCERN';
    statusLabel = 'Please Check This Cow';
    summaryMessage = abnormalFactors.map((f) => f.farmerMessage).join(' ');
    nextStep = 'Check the cow’s eating, udder warmth, and behaviour today. Contact a veterinarian if this continues.';
  } else if (abnormalFactors.length === 1 || concerningTrends.length >= 1) {
    status = 'NEEDS_ATTENTION';
    statusLabel = 'Needs Attention';
    summaryMessage =
      abnormalFactors[0]?.farmerMessage ||
      'A gradual change was noticed in recent readings.';
    nextStep = 'Observe the cow closely during the next milking and check that the device is fitted properly.';
  }

  return {
    cowId,
    status,
    statusLabel,
    summaryMessage,
    nextStep,
    hasSufficientBaseline,
    validObservationCount: valid.length,
    trends,
    factorExplanations,
    disclaimer:
      'These are estimated patterns from available readings, not a veterinary diagnosis.',
  };
}
