import { buildSevenDayWindow, computeIndividualBaseline, DailyCowFeatureInput } from './features';

export interface ClinicalOutcomeEvent {
  event_type: string;
  event_date: string; // YYYY-MM-DD
  clinical_confirmation: boolean;
}

export interface MlTrainingSample {
  cowId: string;
  predictionTimestamp: string;
  horizonHours: 24 | 48 | 72;
  windowStart: string | null;
  windowEnd: string | null;
  eligibility: 'ELIGIBLE' | 'INSUFFICIENT_HISTORY' | 'UNKNOWN_OUTCOME';
  label: 0 | 1 | null;
  temperatureTrendDelta: number | null;
  baselineDeviationTemp: number | null;
  measurementCoverage: number;
  missingFeatureCount: number;
}

export function buildTrainingSample(
  cowId: string,
  predictionDate: string, // YYYY-MM-DD
  allDailyFeatures: DailyCowFeatureInput[],
  healthEvents: ClinicalOutcomeEvent[],
  horizonHours: 24 | 48 | 72 = 48
): MlTrainingSample {
  // Strict leakage prevention: only features on or before predictionDate
  const pastFeatures = allDailyFeatures.filter((f) => f.featureDate <= predictionDate);
  const baseline = computeIndividualBaseline(
    'average_temperature',
    pastFeatures.map((f) => f.averageTemperature)
  );
  const window = buildSevenDayWindow(pastFeatures, baseline);

  if (window.status !== 'VALID') {
    return {
      cowId,
      predictionTimestamp: `${predictionDate}T00:00:00Z`,
      horizonHours,
      windowStart: window.windowStart,
      windowEnd: window.windowEnd,
      eligibility: 'INSUFFICIENT_HISTORY',
      label: null,
      temperatureTrendDelta: null,
      baselineDeviationTemp: null,
      measurementCoverage: window.measurementCoverage,
      missingFeatureCount: window.missingFeatureCount,
    };
  }

  const predMs = new Date(`${predictionDate}T00:00:00Z`).getTime();
  const horizonEndMs = predMs + horizonHours * 3600 * 1000;

  // Only veterinarian-confirmed mastitis events in (predictionDate, predictionDate + horizon]
  const confirmedInHorizon = healthEvents.some((ev) => {
    if (!ev.clinical_confirmation) return false;
    if (!ev.event_type.toLowerCase().includes('mastitis')) return false;
    const evMs = new Date(`${ev.event_date}T00:00:00Z`).getTime();
    return evMs > predMs && evMs <= horizonEndMs;
  });

  const unconfirmedInHorizon = healthEvents.some((ev) => {
    if (ev.clinical_confirmation) return false;
    if (!ev.event_type.toLowerCase().includes('mastitis')) return false;
    const evMs = new Date(`${ev.event_date}T00:00:00Z`).getTime();
    return evMs > predMs && evMs <= horizonEndMs;
  });

  if (unconfirmedInHorizon && !confirmedInHorizon) {
    return {
      cowId,
      predictionTimestamp: `${predictionDate}T00:00:00Z`,
      horizonHours,
      windowStart: window.windowStart,
      windowEnd: window.windowEnd,
      eligibility: 'UNKNOWN_OUTCOME',
      label: null,
      temperatureTrendDelta: window.temperatureTrendDelta,
      baselineDeviationTemp: window.baselineDeviationTemp,
      measurementCoverage: window.measurementCoverage,
      missingFeatureCount: window.missingFeatureCount,
    };
  }

  return {
    cowId,
    predictionTimestamp: `${predictionDate}T00:00:00Z`,
    horizonHours,
    windowStart: window.windowStart,
    windowEnd: window.windowEnd,
    eligibility: 'ELIGIBLE',
    label: confirmedInHorizon ? 1 : 0,
    temperatureTrendDelta: window.temperatureTrendDelta,
    baselineDeviationTemp: window.baselineDeviationTemp,
    measurementCoverage: window.measurementCoverage,
    missingFeatureCount: window.missingFeatureCount,
  };
}

export function auditDatasetQuality(samples: MlTrainingSample[]) {
  const eligible = samples.filter((s) => s.eligibility === 'ELIGIBLE');
  const positiveCount = eligible.filter((s) => s.label === 1).length;
  const negativeCount = eligible.filter((s) => s.label === 0).length;
  const insufficientHistoryCount = samples.filter((s) => s.eligibility === 'INSUFFICIENT_HISTORY').length;
  const unknownOutcomeCount = samples.filter((s) => s.eligibility === 'UNKNOWN_OUTCOME').length;

  const blockingReasons: string[] = [];
  if (eligible.length < 50) blockingReasons.push(`Insufficient eligible 7-day windows (${eligible.length} < 50)`);
  if (positiveCount < 10) blockingReasons.push(`Insufficient confirmed positive mastitis events (${positiveCount} < 10)`);
  if (negativeCount < 10) blockingReasons.push(`Insufficient confirmed negative windows (${negativeCount} < 10)`);

  return {
    totalSamples: samples.length,
    eligibleSamples: eligible.length,
    positiveCount,
    negativeCount,
    insufficientHistoryCount,
    unknownOutcomeCount,
    trainingReady: blockingReasons.length === 0,
    blockingReasons,
  };
}
