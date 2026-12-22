import { getDbPool } from './neon';
import { evaluateSensorTrust } from '../sensor/validate';
import { buildSevenDayWindow, computeIndividualBaseline, DailyCowFeatureInput } from '../_ml/features';
import { auditDatasetQuality, buildTrainingSample, MlTrainingSample } from '../_ml/dataset';
import { MonitoringWarning } from '../_monitoring/engine';

export interface CowRecord {
  id: string;
  cow_code: string;
  name: string;
  breed: string | null;
  lactation_number: number | null;
  days_in_milk: number | null;
  created_at: string;
  updated_at: string;
}

export async function listCowsFromNeon(): Promise<{ cows: CowRecord[]; source: 'neon' | 'unconfigured'; error?: string }> {
  const pool = getDbPool();
  if (!pool) return { cows: [], source: 'unconfigured', error: 'DATABASE_URL is not configured' };
  const res = await pool.query<CowRecord>(
    'SELECT id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at FROM cows WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 200'
  );
  return { cows: res.rows, source: 'neon' };
}

export async function archiveCowInNeon(idOrCode: string): Promise<CowRecord | null> {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const existing = await getCowFromNeon(idOrCode);
  if (!existing) return null;
  const res = await pool.query<CowRecord>(
    `UPDATE cows SET is_active = FALSE, updated_at = NOW() WHERE id = $1
     RETURNING id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at`,
    [existing.id]
  );
  return res.rows[0] || null;
}

export async function getCowFromNeon(idOrCode: string): Promise<CowRecord | null> {
  const pool = getDbPool();
  if (!pool) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrCode);
  const res = await pool.query<CowRecord>(
    isUuid
      ? 'SELECT id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at FROM cows WHERE id = $1'
      : 'SELECT id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at FROM cows WHERE cow_code = $1',
    [idOrCode]
  );
  return res.rows[0] || null;
}

export async function createCowInNeon(input: {
  cow_code: string;
  name: string;
  breed?: string;
  lactation_number?: number;
  days_in_milk?: number;
}): Promise<CowRecord> {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const res = await pool.query<CowRecord>(
    `INSERT INTO cows (cow_code, name, breed, lactation_number, days_in_milk)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at`,
    [
      input.cow_code.trim(),
      input.name.trim(),
      input.breed || null,
      input.lactation_number ?? null,
      input.days_in_milk ?? null,
    ]
  );
  return res.rows[0];
}

export async function updateCowInNeon(
  idOrCode: string,
  input: { name?: string; breed?: string; lactation_number?: number; days_in_milk?: number }
): Promise<CowRecord | null> {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const existing = await getCowFromNeon(idOrCode);
  if (!existing) return null;
  const res = await pool.query<CowRecord>(
    `UPDATE cows
     SET name = COALESCE($2, name),
         breed = COALESCE($3, breed),
         lactation_number = COALESCE($4, lactation_number),
         days_in_milk = COALESCE($5, days_in_milk),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, cow_code, name, breed, lactation_number, days_in_milk, created_at, updated_at`,
    [existing.id, input.name ?? null, input.breed ?? null, input.lactation_number ?? null, input.days_in_milk ?? null]
  );
  return res.rows[0] || null;
}

export async function ingestSensorToNeon(input: {
  cowCode: string;
  sensorType: string;
  value: number | null;
  unit?: string;
  recordedAt?: string;
  deviceId?: string;
  batteryPct?: number | null;
  rssiDbm?: number | null;
  sequenceNumber?: number | null;
}) {
  const pool = getDbPool();
  if (!pool) {
    return { saved: false, error: 'DATABASE_URL is not configured', rawReading: input };
  }
  const cow = await getCowFromNeon(input.cowCode);
  if (!cow) {
    return { saved: false, error: `Cow ${input.cowCode} not found in Neon`, rawReading: input };
  }

  // Enforce registered device status & cow assignment if deviceId is provided
  if (input.deviceId) {
    const devRes = await pool.query<{ id: string; cow_id: string | null; status: string }>(
      'SELECT id, cow_id, status FROM devices WHERE device_identifier = $1',
      [input.deviceId]
    );
    const dev = devRes.rows[0];
    if (dev) {
      if (dev.status === 'DISABLED') {
        return { saved: false, error: `Device ${input.deviceId} is DISABLED`, rawReading: input };
      }
      if (dev.cow_id && dev.cow_id !== cow.id) {
        return {
          saved: false,
          error: `Device ${input.deviceId} is assigned to a different cow`,
          rawReading: input,
        };
      }
      await pool.query(
        `UPDATE devices
         SET last_seen_at = NOW(),
             last_battery_pct = COALESCE($2, last_battery_pct),
             last_rssi_dbm = COALESCE($3, last_rssi_dbm),
             updated_at = NOW()
         WHERE id = $1`,
        [dev.id, input.batteryPct ?? null, input.rssiDbm ?? null]
      );
    }
  }

  const sensorType = String(input.sensorType || 'temperature').toLowerCase();
  const unit = input.unit || (sensorType === 'temperature' ? '°C' : sensorType === 'conductivity' ? 'mS/cm' : sensorType === 'rumination' ? 'min/day' : 'L/day');
  const recordedAt = input.recordedAt || new Date().toISOString();
  if (Number.isNaN(new Date(recordedAt).getTime())) {
    return { saved: false, error: 'Invalid recordedAt timestamp', rawReading: input };
  }

  // Sequential lookup from Neon for previous reading
  const prevRes = await pool.query<{ raw_value: number | null }>(
    `SELECT raw_value FROM sensor_readings
     WHERE cow_id = $1 AND sensor_type = $2 AND raw_value IS NOT NULL
     ORDER BY recorded_at DESC LIMIT 1`,
    [cow.id, sensorType]
  );
  const prevVal = prevRes.rows[0]?.raw_value ?? null;

  const valInput: Record<string, any> = { cowId: cow.cow_code, timestamp: recordedAt };
  if (sensorType === 'temperature') {
    valInput.temperatureC = input.value;
    if (prevVal !== null) valInput.previousTemperatureC = prevVal;
  } else if (sensorType === 'conductivity') {
    valInput.conductivityMsCm = input.value;
    valInput.temperatureC = 38.5;
  } else if (sensorType === 'rumination') {
    valInput.ruminationMinutes = input.value;
    valInput.temperatureC = 38.5;
  } else if (sensorType === 'milk_yield') {
    valInput.milkYieldLiters = input.value;
    valInput.temperatureC = 38.5;
  }

  const validation = evaluateSensorTrust(valInput);

  const insertRes = await pool.query(
    `INSERT INTO sensor_readings
      (cow_id, sensor_type, raw_value, unit, recorded_at, validation_status, trust_score, validation_reasons, source, raw_payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10::jsonb)
     ON CONFLICT (cow_id, sensor_type, recorded_at, raw_value) WHERE raw_value IS NOT NULL DO NOTHING
     RETURNING id, recorded_at`,
    [
      cow.id,
      sensorType,
      input.value,
      unit,
      recordedAt,
      validation.status,
      validation.trustScore,
      JSON.stringify(validation.reasons),
      validation.source,
      JSON.stringify(input),
    ]
  );

  // Trigger automatic idempotent daily feature aggregation for the reading's UTC date
  const featureDate = recordedAt.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(featureDate)) {
    await aggregateDailyFeatureInNeon(cow.id, featureDate);
  }

  return {
    saved: true,
    duplicate: insertRes.rowCount === 0,
    readingId: insertRes.rows[0]?.id || null,
    cowId: cow.id,
    cowCode: cow.cow_code,
    validation,
    rawReading: input,
  };
}

export async function getCowHistoryFromNeon(cowIdOrCode: string, limit = 50, offset = 0) {
  const pool = getDbPool();
  if (!pool) return { records: [], source: 'unconfigured' as const };
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return { records: [], source: 'neon' as const };
  const res = await pool.query(
    `SELECT id, sensor_type, raw_value, unit, recorded_at, validation_status, trust_score, validation_reasons, source
     FROM sensor_readings WHERE cow_id = $1
     ORDER BY recorded_at DESC LIMIT $2 OFFSET $3`,
    [cow.id, Math.min(limit, 200), Math.max(offset, 0)]
  );
  return { records: res.rows, source: 'neon' as const };
}

export async function aggregateDailyFeatureInNeon(cowIdOrCode: string, featureDate: string) {
  const pool = getDbPool();
  if (!pool) return null;
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return null;

  const res = await pool.query<{
    avg_temp: number | null;
    avg_ec: number | null;
    avg_rum: number | null;
    avg_yield: number | null;
    valid_count: string;
  }>(
    `SELECT
       AVG(CASE WHEN sensor_type = 'temperature' THEN raw_value END) AS avg_temp,
       AVG(CASE WHEN sensor_type = 'conductivity' THEN raw_value END) AS avg_ec,
       AVG(CASE WHEN sensor_type = 'rumination' THEN raw_value END) AS avg_rum,
       AVG(CASE WHEN sensor_type = 'milk_yield' THEN raw_value END) AS avg_yield,
       COUNT(*) AS valid_count
     FROM sensor_readings
     WHERE cow_id = $1
       AND DATE(recorded_at AT TIME ZONE 'UTC') = $2::date
       AND validation_status != 'INVALID'`,
    [cow.id, featureDate]
  );

  const row = res.rows[0];
  const missingCount =
    (row.avg_yield === null ? 1 : 0) +
    (row.avg_temp === null ? 1 : 0) +
    (row.avg_ec === null ? 1 : 0) +
    (row.avg_rum === null ? 1 : 0) +
    1; // scc not in sensor_readings yet
  const coverage = Number(((5 - missingCount) / 5).toFixed(4));
  const qualityStatus = Number(row.valid_count) > 0 ? 'VALID' : 'INVALID';

  const up = await pool.query(
    `INSERT INTO daily_cow_features
      (cow_id, feature_date, daily_milk_yield, average_temperature, average_conductivity, rumination_minutes, scc, measurement_coverage, missing_feature_count, data_quality_status)
     VALUES ($1, $2::date, $3, $4, $5, $6, NULL, $7, $8, $9)
     ON CONFLICT (cow_id, feature_date) DO UPDATE SET
       daily_milk_yield = EXCLUDED.daily_milk_yield,
       average_temperature = EXCLUDED.average_temperature,
       average_conductivity = EXCLUDED.average_conductivity,
       rumination_minutes = EXCLUDED.rumination_minutes,
       measurement_coverage = EXCLUDED.measurement_coverage,
       missing_feature_count = EXCLUDED.missing_feature_count,
       data_quality_status = EXCLUDED.data_quality_status
     RETURNING *`,
    [cow.id, featureDate, row.avg_yield, row.avg_temp, row.avg_ec, row.avg_rum, coverage, missingCount, qualityStatus]
  );
  return up.rows[0];
}

export async function getCowDailyFeaturesAndWindow(cowIdOrCode: string) {
  const pool = getDbPool();
  if (!pool) return { dailyFeatures: [], sevenDayWindow: null, baseline: null, source: 'unconfigured' as const };
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return { dailyFeatures: [], sevenDayWindow: null, baseline: null, source: 'neon' as const };

  const res = await pool.query(
    `SELECT feature_date::text AS "featureDate",
            daily_milk_yield AS "dailyMilkYield",
            average_temperature AS "averageTemperature",
            average_conductivity AS "averageConductivity",
            rumination_minutes AS "ruminationMinutes",
            scc,
            data_quality_status AS "dataQualityStatus"
     FROM daily_cow_features
     WHERE cow_id = $1
     ORDER BY feature_date ASC
     LIMIT 30`,
    [cow.id]
  );

  const dailyFeatures: DailyCowFeatureInput[] = res.rows;
  const baseline = computeIndividualBaseline(
    'average_temperature',
    dailyFeatures.map((d) => d.averageTemperature)
  );
  const sevenDayWindow = buildSevenDayWindow(dailyFeatures, baseline);

  return { dailyFeatures, sevenDayWindow, baseline, source: 'neon' as const };
}

export async function recordHealthEventInNeon(
  cowIdOrCode: string,
  input: {
    event_type: string;
    event_date: string;
    observed_at?: string;
    diagnosed_at?: string;
    clinical_confirmation?: boolean;
    confirmation_source?: string;
    treatment_start?: string;
    recovery_date?: string;
    notes?: string;
  }
) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) throw new Error(`Cow ${cowIdOrCode} not found`);

  const res = await pool.query(
    `INSERT INTO health_events
      (cow_id, event_type, event_date, observed_at, diagnosed_at, clinical_confirmation, confirmation_source, treatment_start, recovery_date, notes)
     VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8::date, $9::date, $10)
     RETURNING *`,
    [
      cow.id,
      input.event_type,
      input.event_date,
      input.observed_at || null,
      input.diagnosed_at || null,
      Boolean(input.clinical_confirmation),
      input.confirmation_source || null,
      input.treatment_start || null,
      input.recovery_date || null,
      input.notes || null,
    ]
  );
  return res.rows[0];
}

export async function listHealthEventsFromNeon(cowIdOrCode: string) {
  const pool = getDbPool();
  if (!pool) return { events: [], source: 'unconfigured' as const };
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return { events: [], source: 'neon' as const };
  const res = await pool.query(
    'SELECT * FROM health_events WHERE cow_id = $1 ORDER BY event_date DESC LIMIT 100',
    [cow.id]
  );
  return { events: res.rows, source: 'neon' as const };
}

export async function updateHealthEventInNeon(
  eventId: string,
  input: {
    clinical_confirmation?: boolean;
    confirmation_source?: string;
    confirming_vet?: string;
    severity?: string;
    resolution_status?: string;
    treatment_start?: string;
    recovery_date?: string;
    notes?: string;
  }
) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const res = await pool.query(
    `UPDATE health_events
     SET clinical_confirmation = COALESCE($2, clinical_confirmation),
         confirmation_source = COALESCE($3, confirmation_source),
         confirming_vet = COALESCE($4, confirming_vet),
         severity = COALESCE($5, severity),
         resolution_status = COALESCE($6, resolution_status),
         treatment_start = COALESCE($7::date, treatment_start),
         recovery_date = COALESCE($8::date, recovery_date),
         notes = COALESCE($9, notes),
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      eventId,
      input.clinical_confirmation ?? null,
      input.confirmation_source ?? null,
      input.confirming_vet ?? null,
      input.severity ?? null,
      input.resolution_status ?? null,
      input.treatment_start ?? null,
      input.recovery_date ?? null,
      input.notes ?? null,
    ]
  );
  return res.rows[0] || null;
}

export async function getCowDataQualitySummary(cowIdOrCode: string) {
  const pool = getDbPool();
  if (!pool) return { summary: null, source: 'unconfigured' as const };
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return { summary: null, source: 'neon' as const };
  const res = await pool.query<{
    total_readings: string;
    valid_readings: string;
    suspicious_readings: string;
    invalid_readings: string;
    latest_recorded_at: string | null;
    days_with_data: string;
  }>(
    `SELECT
       COUNT(*) AS total_readings,
       COUNT(*) FILTER (WHERE validation_status = 'VALID') AS valid_readings,
       COUNT(*) FILTER (WHERE validation_status = 'SUSPICIOUS') AS suspicious_readings,
       COUNT(*) FILTER (WHERE validation_status = 'INVALID') AS invalid_readings,
       MAX(recorded_at)::text AS latest_recorded_at,
       COUNT(DISTINCT DATE(recorded_at AT TIME ZONE 'UTC')) AS days_with_data
     FROM sensor_readings
     WHERE cow_id = $1`,
    [cow.id]
  );
  const r = res.rows[0];
  return {
    summary: {
      totalReadings: Number(r.total_readings),
      validReadings: Number(r.valid_readings),
      suspiciousReadings: Number(r.suspicious_readings),
      invalidReadings: Number(r.invalid_readings),
      latestRecordedAt: r.latest_recorded_at,
      daysWithData: Number(r.days_with_data),
    },
    source: 'neon' as const,
  };
}

export async function registerDeviceInNeon(input: {
  device_identifier: string;
  cow_code?: string;
  firmware_version?: string;
}) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  let cowId: string | null = null;
  if (input.cow_code) {
    const cow = await getCowFromNeon(input.cow_code);
    if (!cow) throw new Error(`Cow ${input.cow_code} not found`);
    cowId = cow.id;
  }
  const res = await pool.query(
    `INSERT INTO devices (device_identifier, cow_id, firmware_version)
     VALUES ($1, $2, $3)
     ON CONFLICT (device_identifier) DO UPDATE SET
       cow_id = COALESCE(EXCLUDED.cow_id, devices.cow_id),
       firmware_version = COALESCE(EXCLUDED.firmware_version, devices.firmware_version),
       updated_at = NOW()
     RETURNING *`,
    [input.device_identifier.trim(), cowId, input.firmware_version || null]
  );
  return res.rows[0];
}

export async function listDevicesFromNeon() {
  const pool = getDbPool();
  if (!pool) return { devices: [], source: 'unconfigured' as const };
  const res = await pool.query(
    `SELECT d.*, c.cow_code, c.name AS cow_name
     FROM devices d
     LEFT JOIN cows c ON d.cow_id = c.id
     ORDER BY d.created_at DESC LIMIT 100`
  );
  return { devices: res.rows, source: 'neon' as const };
}

export async function updateDeviceInNeon(
  deviceIdentifierOrId: string,
  input: { cow_code?: string | null; status?: 'ACTIVE' | 'DISABLED'; firmware_version?: string }
) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  let cowId: string | null | undefined = undefined;
  if (input.cow_code !== undefined) {
    if (input.cow_code === null || input.cow_code === '') {
      cowId = null;
    } else {
      const cow = await getCowFromNeon(input.cow_code);
      if (!cow) throw new Error(`Cow ${input.cow_code} not found`);
      cowId = cow.id;
    }
  }
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deviceIdentifierOrId);
  const res = await pool.query(
    `UPDATE devices
     SET cow_id = CASE WHEN $2::boolean THEN $3::uuid ELSE cow_id END,
         status = COALESCE($4, status),
         firmware_version = COALESCE($5, firmware_version),
         updated_at = NOW()
     WHERE ${isUuid ? 'id = $1' : 'device_identifier = $1'}
     RETURNING *`,
    [
      deviceIdentifierOrId,
      cowId !== undefined,
      cowId ?? null,
      input.status ?? null,
      input.firmware_version ?? null,
    ]
  );
  return res.rows[0] || null;
}

export async function registerSensorInNeon(input: {
  cow_code: string;
  sensor_identifier: string;
  sensor_type: string;
  unit: string;
}) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const cow = await getCowFromNeon(input.cow_code);
  if (!cow) throw new Error(`Cow ${input.cow_code} not found`);
  const res = await pool.query(
    `INSERT INTO sensors (cow_id, sensor_type, sensor_identifier, unit)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (sensor_identifier) DO UPDATE SET
       cow_id = EXCLUDED.cow_id,
       sensor_type = EXCLUDED.sensor_type,
       unit = EXCLUDED.unit
     RETURNING *`,
    [cow.id, input.sensor_type.toLowerCase(), input.sensor_identifier.trim(), input.unit.trim()]
  );
  return res.rows[0];
}

export async function listSensorsFromNeon(cowIdOrCode?: string) {
  const pool = getDbPool();
  if (!pool) return { sensors: [], source: 'unconfigured' as const };
  if (cowIdOrCode) {
    const cow = await getCowFromNeon(cowIdOrCode);
    if (!cow) return { sensors: [], source: 'neon' as const };
    const res = await pool.query('SELECT * FROM sensors WHERE cow_id = $1 ORDER BY created_at DESC', [cow.id]);
    return { sensors: res.rows, source: 'neon' as const };
  }
  const res = await pool.query(
    `SELECT s.*, c.cow_code, c.name AS cow_name
     FROM sensors s LEFT JOIN cows c ON s.cow_id = c.id
     ORDER BY s.created_at DESC LIMIT 200`
  );
  return { sensors: res.rows, source: 'neon' as const };
}

export async function extractNeonDatasetReadiness() {
  const pool = getDbPool();
  if (!pool) {
    return {
      source: 'unconfigured' as const,
      readiness: auditDatasetQuality([]),
    };
  }
  const cowsRes = await pool.query<{ id: string; cow_code: string }>('SELECT id, cow_code FROM cows');
  const samples: MlTrainingSample[] = [];
  for (const cow of cowsRes.rows) {
    const dfRes = await pool.query<DailyCowFeatureInput>(
      `SELECT feature_date::text AS "featureDate",
              daily_milk_yield AS "dailyMilkYield",
              average_temperature AS "averageTemperature",
              average_conductivity AS "averageConductivity",
              rumination_minutes AS "ruminationMinutes",
              scc,
              data_quality_status AS "dataQualityStatus"
       FROM daily_cow_features WHERE cow_id = $1 ORDER BY feature_date ASC`,
      [cow.id]
    );
    const evRes = await pool.query(
      'SELECT event_type, event_date::text AS event_date, clinical_confirmation FROM health_events WHERE cow_id = $1',
      [cow.id]
    );
    if (dfRes.rows.length > 0) {
      const latestDate = dfRes.rows[dfRes.rows.length - 1].featureDate;
      samples.push(buildTrainingSample(cow.cow_code, latestDate, dfRes.rows, evRes.rows, 48));
    }
  }
  return {
    source: 'neon' as const,
    readiness: auditDatasetQuality(samples),
  };
}

export async function getOperationalDashboardMetrics() {
  const pool = getDbPool();
  if (!pool) return { source: 'unconfigured' as const, metrics: null };
  const [cowsRes, devRes, evRes, dsRes] = await Promise.all([
    pool.query<{ count: string }>('SELECT COUNT(*) AS count FROM cows WHERE is_active = TRUE'),
    pool.query<{ status: string; last_seen_at: string | null }>('SELECT status, last_seen_at FROM devices'),
    pool.query<{ count: string }>("SELECT COUNT(*) AS count FROM health_events WHERE COALESCE(resolution_status, 'OPEN') = 'OPEN'"),
    extractNeonDatasetReadiness(),
  ]);
  const now = Date.now();
  let recentDevices = 0;
  let staleDevices = 0;
  let neverConnectedDevices = 0;
  for (const d of devRes.rows) {
    if (d.status === 'DISABLED') continue;
    if (!d.last_seen_at) neverConnectedDevices++;
    else if (now - new Date(d.last_seen_at).getTime() <= 15 * 60 * 1000) recentDevices++;
    else staleDevices++;
  }
  return {
    source: 'neon' as const,
    metrics: {
      activeCows: Number(cowsRes.rows[0].count),
      registeredDevices: devRes.rows.length,
      recentDevices,
      staleDevices,
      neverConnectedDevices,
      pendingClinicalFollowups: Number(evRes.rows[0].count),
      datasetReadiness: dsRes.readiness,
    },
  };
}

export async function getCollectionOverviewFromNeon() {
  const pool = getDbPool();
  if (!pool) return { source: 'unconfigured' as const, cows: [], datasetReadiness: auditDatasetQuality([]) };

  const cowsRes = await pool.query<{ id: string; cow_code: string; name: string }>(
    'SELECT id, cow_code, name FROM cows WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 200'
  );
  const overview = [];
  for (const cow of cowsRes.rows) {
    const dq = await getCowDataQualitySummary(cow.id);
    const s = dq.summary;
    overview.push({
      cowId: cow.id,
      cowCode: cow.cow_code,
      name: cow.name,
      totalReadings: s?.totalReadings ?? 0,
      validReadings: s?.validReadings ?? 0,
      suspiciousReadings: s?.suspiciousReadings ?? 0,
      invalidReadings: s?.invalidReadings ?? 0,
      latestRecordedAt: s?.latestRecordedAt ?? null,
      daysWithData: s?.daysWithData ?? 0,
      sevenDayHistoryReady: (s?.daysWithData ?? 0) >= 7,
    });
  }
  const ds = await extractNeonDatasetReadiness();
  return {
    source: 'neon' as const,
    cows: overview,
    datasetReadiness: ds.readiness,
  };
}

export async function recoverDailyFeaturesInNeon(
  cowIdOrCode: string,
  startDate: string,
  endDate: string
): Promise<{ recovered: number; statusCode?: number; error?: string }> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
    return { recovered: 0, statusCode: 400, error: 'Dates must be in YYYY-MM-DD format' };
  }
  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
    return { recovered: 0, statusCode: 400, error: 'Invalid date range' };
  }
  const dayCount = Math.floor((endMs - startMs) / (24 * 3600 * 1000)) + 1;
  if (dayCount > 31) {
    return { recovered: 0, statusCode: 400, error: 'Recovery range cannot exceed 31 days' };
  }
  const pool = getDbPool();
  if (!pool) return { recovered: 0, statusCode: 503, error: 'DATABASE_URL is not configured' };
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return { recovered: 0, statusCode: 404, error: `Cow ${cowIdOrCode} not found` };

  let recovered = 0;
  for (let i = 0; i < dayCount; i++) {
    const d = new Date(startMs + i * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const res = await aggregateDailyFeatureInNeon(cow.id, d);
    if (res) recovered++;
  }
  return { recovered };
}

export async function listMonitoringAlertsFromNeon(status?: string) {
  const pool = getDbPool();
  if (!pool) return { alerts: [], source: 'unconfigured' as const };
  const res = status
    ? await pool.query(
        `SELECT a.*, c.cow_code, c.name AS cow_name
         FROM monitoring_alerts a
         JOIN cows c ON a.cow_id = c.id
         WHERE a.status = $1
         ORDER BY a.detected_at DESC LIMIT 100`,
        [status]
      )
    : await pool.query(
        `SELECT a.*, c.cow_code, c.name AS cow_name
         FROM monitoring_alerts a
         JOIN cows c ON a.cow_id = c.id
         ORDER BY a.detected_at DESC LIMIT 100`
      );
  return { alerts: res.rows, source: 'neon' as const };
}

export async function updateMonitoringAlertStatusInNeon(
  alertId: string,
  nextStatus: 'ACKNOWLEDGED' | 'RESOLVED'
) {
  const pool = getDbPool();
  if (!pool) throw new Error('DATABASE_URL is not configured');
  const col = nextStatus === 'ACKNOWLEDGED' ? 'acknowledged_at' : 'resolved_at';
  const res = await pool.query(
    `UPDATE monitoring_alerts
     SET status = $2, ${col} = NOW()
     WHERE id = $1
     RETURNING *`,
    [alertId, nextStatus]
  );
  return res.rows[0] || null;
}

export async function persistMonitoringWarningsForCow(cowIdOrCode: string, warnings: MonitoringWarning[]) {
  const pool = getDbPool();
  if (!pool || warnings.length === 0) return 0;
  const cow = await getCowFromNeon(cowIdOrCode);
  if (!cow) return 0;
  let inserted = 0;
  for (const w of warnings) {
    const res = await pool.query(
      `INSERT INTO monitoring_alerts (cow_id, category, severity, title, description, explanation, recommendations)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
       ON CONFLICT (cow_id, category, title) WHERE status IN ('ACTIVE', 'ACKNOWLEDGED') DO NOTHING`,
      [cow.id, w.category, w.severity, w.title, w.description, JSON.stringify(w.explanation), JSON.stringify(w.recommendations)]
    );
    if (res.rowCount && res.rowCount > 0) inserted++;
  }
  return inserted;
}
