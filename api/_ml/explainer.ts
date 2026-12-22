export interface CowFactorInput {
  temperatureC: number | null;
  heartRateBpm: number | null;
  activityIndex: number | null;
}

export interface FactorExplanation {
  factor: string;
  currentValue: number | null;
  baselineValue: number | null;
  deviation: number | null;
  direction: 'HIGHER_THAN_USUAL' | 'LOWER_THAN_USUAL' | 'NORMAL' | 'MISSING';
  farmerMessage: string;
}

/**
 * Explains which individual cow health factors changed compared to the cow's own baseline,
 * adapted from one-at-a-time counterfactual attribution in plain farmer-friendly language.
 * Never presents missing readings as zero or as a confirmed disease.
 */
export function explainCowFactorChanges(
  current: CowFactorInput,
  baseline: CowFactorInput
): FactorExplanation[] {
  const specs: Array<{
    key: keyof CowFactorInput;
    label: string;
    unit: string;
    threshold: number;
  }> = [
    { key: 'temperatureC', label: 'Body Temperature', unit: '°C', threshold: 0.4 },
    { key: 'heartRateBpm', label: 'Heart Rate', unit: 'bpm', threshold: 8 },
    { key: 'activityIndex', label: 'Movement & Activity', unit: '', threshold: 0.25 },
  ];

  const results: FactorExplanation[] = specs.map((spec) => {
    const cur = current[spec.key];
    const base = baseline[spec.key];
    if (cur === null || base === null) {
      return {
        factor: spec.label,
        currentValue: cur,
        baselineValue: base,
        deviation: null,
        direction: 'MISSING',
        farmerMessage: `${spec.label}: Not enough recent readings yet.`,
      };
    }

    const diff = Number((cur - base).toFixed(2));
    if (diff > spec.threshold) {
      return {
        factor: spec.label,
        currentValue: cur,
        baselineValue: base,
        deviation: diff,
        direction: 'HIGHER_THAN_USUAL',
        farmerMessage: `${spec.label} is higher than this cow's usual level (+${diff}${spec.unit}). Please check the cow.`,
      };
    }
    if (diff < -spec.threshold) {
      return {
        factor: spec.label,
        currentValue: cur,
        baselineValue: base,
        deviation: diff,
        direction: 'LOWER_THAN_USUAL',
        farmerMessage: `${spec.label} is lower than this cow's usual level (${diff}${spec.unit}). Please check the cow.`,
      };
    }
    return {
      factor: spec.label,
      currentValue: cur,
      baselineValue: base,
      deviation: diff,
      direction: 'NORMAL',
      farmerMessage: `${spec.label} is close to this cow's usual level.`,
    };
  });

  return results.sort((a, b) => {
    const tA = specs.find((s) => s.label === a.factor)?.threshold ?? 1;
    const tB = specs.find((s) => s.label === b.factor)?.threshold ?? 1;
    const scoreA = a.deviation === null ? -1 : Math.abs(a.deviation) / tA;
    const scoreB = b.deviation === null ? -1 : Math.abs(b.deviation) / tB;
    return scoreB - scoreA;
  });
}
