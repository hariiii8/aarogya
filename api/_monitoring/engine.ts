import { DailyCowFeatureInput, IndividualBaseline } from '../_ml/features';

export type TrendClassification =
  | 'NORMAL_TREND'
  | 'WATCH'
  | 'ABNORMAL_TREND'
  | 'INSUFFICIENT_DATA'
  | 'SENSOR_DATA_UNRELIABLE';

export interface CowTrendSummary {
  classification: TrendClassification;
  daysAnalyzed: number;
  temperatureDelta: number | null;
  baselineDeviation: number | null;
  consecutiveElevatedDays: number;
  explanation: string;
}

export interface MonitoringWarning {
  category: 'HEALTH_WARNING' | 'SENSOR_WARNING' | 'DEVICE_WARNING' | 'DATA_QUALITY_WARNING';
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  title: string;
  description: string;
  explanation: {
    whatChanged: string;
    baselineDeviation: number | null;
    supportingObservations: number;
    missingDataNote: string;
  };
  recommendations: string[];
}

export function analyzeCowHealthTrend(
  dailyFeatures: DailyCowFeatureInput[],
  baseline?: IndividualBaseline | null
): CowTrendSummary {
  const validDays = dailyFeatures
    .filter((d) => d.dataQualityStatus !== 'INVALID' && d.averageTemperature !== null)
    .sort((a, b) => a.featureDate.localeCompare(b.featureDate));

  if (validDays.length < 3) {
    return {
      classification: 'INSUFFICIENT_DATA',
      daysAnalyzed: validDays.length,
      temperatureDelta: null,
      baselineDeviation: null,
      consecutiveElevatedDays: 0,
      explanation: `Only ${validDays.length} valid day(s) available; at least 3 days required for trend analysis.`,
    };
  }

  const first = validDays[0].averageTemperature!;
  const latest = validDays[validDays.length - 1].averageTemperature!;
  const temperatureDelta = Number((latest - first).toFixed(3));
  const baselineDeviation =
    baseline?.confidenceStatus === 'VALID' && baseline.baselineValue !== null
      ? Number((latest - baseline.baselineValue).toFixed(3))
      : null;

  let consecutiveElevatedDays = 0;
  for (let i = validDays.length - 1; i >= 0; i--) {
    const t = validDays[i].averageTemperature!;
    const ref = baseline?.confidenceStatus === 'VALID' && baseline.baselineValue !== null ? baseline.baselineValue : 38.8;
    if (t - ref >= 0.7) consecutiveElevatedDays++;
    else break;
  }

  let classification: TrendClassification = 'NORMAL_TREND';
  let explanation = 'Temperature readings remain within expected individual variation.';

  if (consecutiveElevatedDays >= 2 || (baselineDeviation !== null && baselineDeviation >= 1.0)) {
    classification = 'ABNORMAL_TREND';
    explanation = `Persistent elevation detected (${consecutiveElevatedDays} consecutive day(s); baseline deviation ${baselineDeviation ?? 'N/A'}°C).`;
  } else if (temperatureDelta >= 0.6 || (baselineDeviation !== null && baselineDeviation >= 0.5)) {
    classification = 'WATCH';
    explanation = `Moderate upward temperature shift (${temperatureDelta}°C over ${validDays.length} days).`;
  }

  return {
    classification,
    daysAnalyzed: validDays.length,
    temperatureDelta,
    baselineDeviation,
    consecutiveElevatedDays,
    explanation,
  };
}

export function evaluateMonitoringWarnings(
  trend: CowTrendSummary,
  opts: { invalidReadingsCount?: number; deviceOffline?: boolean } = {}
): MonitoringWarning[] {
  const warnings: MonitoringWarning[] = [];

  if (trend.classification === 'ABNORMAL_TREND' || trend.classification === 'WATCH') {
    warnings.push({
      category: 'HEALTH_WARNING',
      severity: trend.classification === 'ABNORMAL_TREND' ? 'HIGH' : 'MODERATE',
      title: trend.classification === 'ABNORMAL_TREND' ? 'Persistent Temperature Elevation' : 'Upward Temperature Trend',
      description: trend.explanation,
      explanation: {
        whatChanged: trend.explanation,
        baselineDeviation: trend.baselineDeviation,
        supportingObservations: trend.daysAnalyzed,
        missingDataNote: trend.daysAnalyzed < 7 ? 'Fewer than 7 days of history available.' : '7-day window available.',
      },
      recommendations: [
        'Recheck cow temperature using a calibrated thermometer.',
        'Observe appetite, rumination, and udder quarters for visible swelling.',
        'Arrange veterinary assessment if elevation persists.',
      ],
    });
  }

  if ((opts.invalidReadingsCount ?? 0) > 0) {
    warnings.push({
      category: 'SENSOR_WARNING',
      severity: 'MODERATE',
      title: 'Unreliable Sensor Readings Detected',
      description: `${opts.invalidReadingsCount} invalid reading(s) excluded from clinical trend calculations.`,
      explanation: {
        whatChanged: 'Out-of-range or missing sensor values flagged by Sensor Trust.',
        baselineDeviation: null,
        supportingObservations: opts.invalidReadingsCount ?? 0,
        missingDataNote: 'Invalid readings are preserved for audit and excluded from averages.',
      },
      recommendations: [
        'Inspect sensor placement and attachment on the cow.',
        'Verify sensor wiring and calibration.',
      ],
    });
  }

  if (opts.deviceOffline) {
    warnings.push({
      category: 'DEVICE_WARNING',
      severity: 'LOW',
      title: 'ESP32 Device Stale or Offline',
      description: 'No recent authenticated heartbeat received from assigned ESP32.',
      explanation: {
        whatChanged: 'Device communication exceeded freshness window.',
        baselineDeviation: null,
        supportingObservations: 0,
        missingDataNote: 'Device disconnection is not a cow health diagnosis.',
      },
      recommendations: [
        'Check ESP32 battery level and Wi-Fi signal in the shed.',
        'Power-cycle the ESP32 node if needed.',
      ],
    });
  }

  return warnings;
}
