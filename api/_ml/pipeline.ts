import { getDbPool } from '../_db/neon';
import { extractNeonDatasetReadiness, getCowDailyFeaturesAndWindow } from '../_db/queries';
import { LogisticRegressionArtifact, predictLogisticRegression } from './trainer';
import { MlTrainingSample } from './dataset';

export async function runSupervisedTrainingGate() {
  const ds = await extractNeonDatasetReadiness();
  if (!ds.readiness.trainingReady) {
    return {
      trained: false,
      status: 'BLOCKED' as const,
      readiness: ds.readiness,
      message: 'Training blocked: insufficient real longitudinal samples and confirmed clinical outcomes in Neon.',
    };
  }
  return {
    trained: false,
    status: 'READY_FOR_OFFLINE_TRAINING' as const,
    readiness: ds.readiness,
    message: 'Dataset gates passed. Run offline Python/LightGBM training and register validated model_versions.',
  };
}

export async function listModelVersionsFromNeon() {
  const pool = getDbPool();
  if (!pool) return { models: [], source: 'unconfigured' as const };
  const res = await pool.query(
    'SELECT id, version, model_type, training_dataset_version, evaluation_metrics, status, created_at FROM model_versions ORDER BY created_at DESC LIMIT 50'
  );
  return { models: res.rows, source: 'neon' as const };
}

export async function getDeployedModelFromNeon() {
  const pool = getDbPool();
  if (!pool) return null;
  const res = await pool.query(
    "SELECT id, version, model_type, evaluation_metrics, status, created_at FROM model_versions WHERE status = 'DEPLOYED' ORDER BY created_at DESC LIMIT 1"
  );
  return res.rows[0] || null;
}

export async function deployValidatedModelInNeon(version: string): Promise<{ deployed: boolean; error?: string }> {
  const pool = getDbPool();
  if (!pool) return { deployed: false, error: 'DATABASE_URL is not configured' };
  const res = await pool.query<{ status: string }>(
    'SELECT status FROM model_versions WHERE version = $1',
    [version]
  );
  const row = res.rows[0];
  if (!row) return { deployed: false, error: `Model version ${version} not found` };
  if (row.status !== 'VALIDATED') {
    return { deployed: false, error: `Only VALIDATED models can be deployed (current status: ${row.status})` };
  }
  await pool.query("UPDATE model_versions SET status = 'RETIRED' WHERE status = 'DEPLOYED'");
  await pool.query("UPDATE model_versions SET status = 'DEPLOYED' WHERE version = $1", [version]);
  return { deployed: true };
}

export async function runInferenceForCow(cowCode: string) {
  const deployed = await getDeployedModelFromNeon();
  if (!deployed) {
    return {
      available: false,
      statusCode: 503,
      error: 'No validated mastitis prediction model is deployed yet',
    };
  }
  const artifact = deployed.evaluation_metrics?.artifact as LogisticRegressionArtifact | undefined;
  if (!artifact || !Array.isArray(artifact.weights)) {
    return {
      available: false,
      statusCode: 503,
      error: 'Deployed model artifact is missing or invalid',
    };
  }
  const df = await getCowDailyFeaturesAndWindow(cowCode);
  const win = df.sevenDayWindow;
  if (!win || win.status !== 'VALID') {
    return {
      available: false,
      statusCode: 422,
      error: 'Insufficient 7-day longitudinal history for inference',
    };
  }
  const sample: MlTrainingSample = {
    cowId: cowCode,
    predictionTimestamp: new Date().toISOString(),
    horizonHours: 48,
    windowStart: win.windowStart,
    windowEnd: win.windowEnd,
    eligibility: 'ELIGIBLE',
    label: null,
    temperatureTrendDelta: win.temperatureTrendDelta,
    baselineDeviationTemp: win.baselineDeviationTemp,
    measurementCoverage: win.measurementCoverage,
    missingFeatureCount: win.missingFeatureCount,
  };
  const pred = predictLogisticRegression(artifact, sample);
  return {
    available: true,
    statusCode: 200,
    cowCode,
    modelVersion: deployed.version,
    horizonHours: 48,
    windowStart: win.windowStart,
    windowEnd: win.windowEnd,
    probability: pred.probability,
    contributions: pred.contributions,
  };
}
