export interface BinaryEvaluationMetrics {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  precision: number;
  recall: number;
  specificity: number;
  f1: number;
  brierScore: number;
  rocAuc: number | null;
}

export function computeBinaryMetrics(
  yTrue: Array<0 | 1>,
  yProb: number[],
  threshold = 0.5
): BinaryEvaluationMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let brierSum = 0;

  for (let i = 0; i < yTrue.length; i++) {
    const actual = yTrue[i];
    const prob = Math.max(0, Math.min(1, yProb[i] ?? 0));
    const pred = prob >= threshold ? 1 : 0;
    if (actual === 1 && pred === 1) tp++;
    else if (actual === 0 && pred === 1) fp++;
    else if (actual === 0 && pred === 0) tn++;
    else fn++;
    brierSum += (prob - actual) ** 2;
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const specificity = tn + fp > 0 ? tn / (tn + fp) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const brierScore = yTrue.length > 0 ? brierSum / yTrue.length : 0;

  const hasPos = yTrue.some((v) => v === 1);
  const hasNeg = yTrue.some((v) => v === 0);
  let rocAuc: number | null = null;
  if (hasPos && hasNeg) {
    let concordant = 0;
    let pairs = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yTrue[i] !== 1) continue;
      for (let j = 0; j < yTrue.length; j++) {
        if (yTrue[j] !== 0) continue;
        pairs++;
        if (yProb[i] > yProb[j]) concordant += 1;
        else if (yProb[i] === yProb[j]) concordant += 0.5;
      }
    }
    rocAuc = pairs > 0 ? Number((concordant / pairs).toFixed(4)) : null;
  }

  return {
    tp,
    fp,
    tn,
    fn,
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    specificity: Number(specificity.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    brierScore: Number(brierScore.toFixed(4)),
    rocAuc,
  };
}
