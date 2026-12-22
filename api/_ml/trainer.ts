import { MlTrainingSample } from './dataset';

export interface LogisticRegressionArtifact {
  algorithm: 'logistic_regression';
  featureNames: string[];
  featureMeans: number[];
  featureStds: number[];
  weights: number[];
  bias: number;
}

function extractVector(s: MlTrainingSample): number[] {
  return [
    s.temperatureTrendDelta ?? 0,
    s.baselineDeviationTemp ?? 0,
    s.measurementCoverage,
    s.missingFeatureCount,
  ];
}

function sigmoid(z: number): number {
  if (z > 30) return 1;
  if (z < -30) return 0;
  return 1 / (1 + Math.exp(-z));
}

export function trainLogisticRegression(
  samples: MlTrainingSample[],
  opts: { learningRate?: number; epochs?: number; l2?: number } = {}
): LogisticRegressionArtifact {
  const lr = opts.learningRate ?? 0.1;
  const epochs = opts.epochs ?? 200;
  const l2 = opts.l2 ?? 0.01;
  const featureNames = ['temperatureTrendDelta', 'baselineDeviationTemp', 'measurementCoverage', 'missingFeatureCount'];

  const X = samples.map(extractVector);
  const y = samples.map((s) => (s.label === 1 ? 1 : 0));
  const n = X.length;
  const d = featureNames.length;

  const means = new Array(d).fill(0);
  const stds = new Array(d).fill(1);
  if (n > 0) {
    for (let j = 0; j < d; j++) {
      means[j] = X.reduce((acc, row) => acc + row[j], 0) / n;
      const variance = X.reduce((acc, row) => acc + (row[j] - means[j]) ** 2, 0) / n;
      stds[j] = Math.sqrt(variance) || 1;
    }
  }

  const weights = new Array(d).fill(0);
  let bias = 0;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array(d).fill(0);
    let gradB = 0;
    for (let i = 0; i < n; i++) {
      let z = bias;
      for (let j = 0; j < d; j++) {
        z += weights[j] * ((X[i][j] - means[j]) / stds[j]);
      }
      const err = sigmoid(z) - y[i];
      gradB += err;
      for (let j = 0; j < d; j++) {
        gradW[j] += err * ((X[i][j] - means[j]) / stds[j]);
      }
    }
    if (n > 0) {
      bias -= (lr * gradB) / n;
      for (let j = 0; j < d; j++) {
        weights[j] -= lr * (gradW[j] / n + l2 * weights[j]);
      }
    }
  }

  return { algorithm: 'logistic_regression', featureNames, featureMeans: means, featureStds: stds, weights, bias };
}

export function predictLogisticRegression(artifact: LogisticRegressionArtifact, sample: MlTrainingSample) {
  const vec = extractVector(sample);
  let z = artifact.bias;
  const contributions: Record<string, number> = {};
  for (let j = 0; j < artifact.featureNames.length; j++) {
    const norm = (vec[j] - artifact.featureMeans[j]) / (artifact.featureStds[j] || 1);
    const contrib = artifact.weights[j] * norm;
    z += contrib;
    contributions[artifact.featureNames[j]] = Number(contrib.toFixed(4));
  }
  return {
    probability: Number(sigmoid(z).toFixed(4)),
    contributions,
  };
}
