export interface DailyCowFeatureInput {
  featureDate: string; // YYYY-MM-DD
  dailyMilkYield: number | null;
  averageTemperature: number | null;
  averageConductivity: number | null;
  ruminationMinutes: number | null;
  scc: number | null;
  dataQualityStatus: 'VALID' | 'SUSPICIOUS' | 'INVALID';
}

export interface IndividualBaseline {
  featureName: string;
  baselineValue: number | null;
  observationCount: number;
  confidenceStatus: 'VALID' | 'INSUFFICIENT';
}

export interface SevenDayWindowResult {
  status: 'VALID' | 'INSUFFICIENT_HISTORY';
  windowStart: string | null;
  windowEnd: string | null;
  daysAvailable: number;
  measurementCoverage: number;
  missingFeatureCount: number;
  temperatureTrendDelta: number | null;
  baselineDeviationTemp: number | null;
  days: DailyCowFeatureInput[];
}

export function computeIndividualBaseline(
  featureName: string,
  values: Array<number | null | undefined>,
  minObservations = 7
): IndividualBaseline {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length < minObservations) {
    return {
      featureName,
      baselineValue: null,
      observationCount: valid.length,
      confidenceStatus: 'INSUFFICIENT',
    };
  }
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  return {
    featureName,
    baselineValue: Number(mean.toFixed(4)),
    observationCount: valid.length,
    confidenceStatus: 'VALID',
  };
}

export function buildSevenDayWindow(
  dailyFeatures: DailyCowFeatureInput[],
  tempBaseline?: IndividualBaseline
): SevenDayWindowResult {
  // Exclude INVALID readings per explicit policy; sort chronologically
  const usable = dailyFeatures
    .filter((d) => d.dataQualityStatus !== 'INVALID')
    .sort((a, b) => a.featureDate.localeCompare(b.featureDate));

  const windowDays = usable.slice(-7);
  if (windowDays.length < 7) {
    return {
      status: 'INSUFFICIENT_HISTORY',
      windowStart: windowDays[0]?.featureDate || null,
      windowEnd: windowDays[windowDays.length - 1]?.featureDate || null,
      daysAvailable: windowDays.length,
      measurementCoverage: Number((windowDays.length / 7).toFixed(2)),
      missingFeatureCount: (7 - windowDays.length) * 5,
      temperatureTrendDelta: null,
      baselineDeviationTemp: null,
      days: windowDays,
    };
  }

  let missingFeatureCount = 0;
  for (const d of windowDays) {
    if (d.dailyMilkYield === null) missingFeatureCount++;
    if (d.averageTemperature === null) missingFeatureCount++;
    if (d.averageConductivity === null) missingFeatureCount++;
    if (d.ruminationMinutes === null) missingFeatureCount++;
    if (d.scc === null) missingFeatureCount++;
  }
  const totalSlots = 7 * 5;
  const measurementCoverage = Number(((totalSlots - missingFeatureCount) / totalSlots).toFixed(4));

  const firstTemp = windowDays[0].averageTemperature;
  const lastTemp = windowDays[windowDays.length - 1].averageTemperature;
  const temperatureTrendDelta =
    firstTemp !== null && lastTemp !== null ? Number((lastTemp - firstTemp).toFixed(3)) : null;

  const baselineDeviationTemp =
    lastTemp !== null && tempBaseline?.confidenceStatus === 'VALID' && tempBaseline.baselineValue !== null
      ? Number((lastTemp - tempBaseline.baselineValue).toFixed(3))
      : null;

  return {
    status: 'VALID',
    windowStart: windowDays[0].featureDate,
    windowEnd: windowDays[windowDays.length - 1].featureDate,
    daysAvailable: 7,
    measurementCoverage,
    missingFeatureCount,
    temperatureTrendDelta,
    baselineDeviationTemp,
    days: windowDays,
  };
}
