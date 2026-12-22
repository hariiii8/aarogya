import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import nodemailer from 'nodemailer';
import { evaluateSensorTrust } from './api/sensor/validate';
import { getSensorHistory, ingestSensorReading } from './api/sensor/ingest';
import {
  aggregateDailyFeatureInNeon,
  archiveCowInNeon,
  createCowInNeon,
  extractNeonDatasetReadiness,
  getCollectionOverviewFromNeon,
  getCowDailyFeaturesAndWindow,
  getCowDataQualitySummary,
  getCowFromNeon,
  getCowHistoryFromNeon,
  getOperationalDashboardMetrics,
  ingestSensorToNeon,
  listCowsFromNeon,
  listDevicesFromNeon,
  listHealthEventsFromNeon,
  listMonitoringAlertsFromNeon,
  listSensorsFromNeon,
  persistMonitoringWarningsForCow,
  recordHealthEventInNeon,
  recoverDailyFeaturesInNeon,
  registerDeviceInNeon,
  registerSensorInNeon,
  updateCowInNeon,
  updateDeviceInNeon,
  updateHealthEventInNeon,
  updateMonitoringAlertStatusInNeon,
} from './api/_db/queries';
import { checkDbHealth } from './api/_db/neon';
import { listModelVersionsFromNeon, runInferenceForCow, runSupervisedTrainingGate } from './api/_ml/pipeline';
import { computeFutureHealthIntelligence } from './api/_ml/futureHealth';
import { analyzeCowHealthTrend, evaluateMonitoringWarnings } from './api/_monitoring/engine';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

/**
 * Intelligent bovine veterinary knowledge engine fallback
 * Ensures 100% reliable chatbot responses even if API key is absent or offline
 */
function generateFallbackVeterinaryResponse(
  message: string,
  cowContext?: any,
  herdList?: Array<any>
): string {
  const query = (message || '').toLowerCase();
  // Mention wins: if user names another cow, answer about THAT cow
  let cow: any = cowContext;
  if (Array.isArray(herdList) && herdList.length > 0) {
    const byId = herdList.findIndex((c: any) => {
      const id = String(c?.id || '').toLowerCase();
      return id && (query.includes(id) || query.includes(id.replace(/[^a-z0-9]/g, '')));
    });
    if (byId >= 0) cow = { ...(cowContext || {}), ...herdList[byId] };
    else {
      const sorted = [...herdList].filter((c: any) => c?.name).sort((a: any, b: any) => String(b.name).length - String(a.name).length);
      for (const c of sorted) {
        if (query.includes(String(c.name).toLowerCase().trim())) { cow = { ...(cowContext || {}), ...c }; break; }
      }
    }
  }
  const cowName = cow?.name || 'Lakshmi';
  const cowId = cow?.id || 'C-024';
  const vetName = cow?.vetName || cowContext?.vetName || 'Dr. Rajesh Sharma';
  const vetPhone = cow?.vetPhone || cowContext?.vetPhone || '+91 98960 11982';
  const milkTemp = cow?.temperature || 40.1;
  const scc = cow?.scc || 450;
  const affectedQuarter = cow?.affectedQuarter || 'Left-rear quarter';
  const stall = cow?.stall || 4;
  const riskPct = cow?.riskPercentage || 82;
  const riskLvl = cow?.riskLevel || 'High';

  // 1. Milk Temperature queries
  if (query.includes('temperature') || query.includes('milk temp') || query.includes('temp') || query.includes('तापमान') || query.includes('வெப்பநிலை')) {
    return `🌡️ **Milk Temperature & Mastitis Indicator Guide**:
• **Normal Milk Temp**: 38.0°C – 38.8°C (healthy baseline is ~38.5°C during milking).
• **Elevated Milk Temp**: >39.5°C (like ${cowName}'s current ${milkTemp}°C reading).
• **Why it Rises**: Mastitis causes localized vasodilation and neutrophil rush in the infected udder quarter tissue. This releases inflammatory heat directly into the secreted milk before leaving the teat!
• **Immediate Action**:
  1. Inspect the warm quarter (${affectedQuarter}) for swelling, firmness, or redness.
  2. Strip milk onto a clean plate or California Mastitis Test (CMT) paddle.
  3. Apply cool water compress after milking and isolate milk from bulk tank.`;
  }

  // 2. Somatic Cell Count (SCC) queries
  if (query.includes('scc') || query.includes('somatic') || query.includes('cell count') || query.includes('cells')) {
    return `🧪 **Somatic Cell Count (SCC) Breakdown**:
• **< 200,000 cells/mL (Healthy)**: Normal shedding of epithelial cells; safe for human consumption and premium dairy rate.
• **200,000 – 400,000 cells/mL (Subclinical Mastitis)**: Early inflammatory response. No visible milk clots yet, but 10-15% milk yield loss is occurring.
• **> 400,000 cells/mL (Clinical Danger)**: Active infection (Current ${cowName}: ${scc}k cells/mL).
• **Action**: Move ${cowName} to the designated isolation stall, disinfect milking clusters with peracetic acid, and call ${vetName}.`;
  }

  // 3. Why is Lakshmi / Cow high risk queries
  if (query.includes(cowName.toLowerCase()) || query.includes(String(cowId).toLowerCase()) || query.includes('why') || query.includes('risk') || query.includes('how is') || query.includes('how')) {
    return `🐄 **Clinical Summary for ${cowName} (${cowId})**:
• **Risk Level**: ${riskPct}% ${riskLvl} Mastitis Risk in Stall ${stall}.
• **Milk Temperature**: ${milkTemp}°C (normal 38.5°C).
• **Somatic Cells**: ${scc},000 cells/mL.
• **Affected Quarter**: ${affectedQuarter}.
• **Doctor Alert**: Mobile veterinary van dispatched. Contact ${vetName} at ${vetPhone}.`;
  }

  // 4. Teat dip and sanitation queries
  if (query.includes('dip') || query.includes('clean') || query.includes('hygiene') || query.includes('iodine') || query.includes('disinfect')) {
    return `🧴 **Post-Milking Teat Disinfection Protocol**:
• **Why Dip?** The teat canal sphincter muscle remains dilated for 30–45 minutes after milking. Dipping coats the teat with a protective antibacterial seal.
• **Recommended Solutions**: 0.5%–1.0% available iodine solution with 10% glycerin emollient, or 0.5% chlorhexidine.
• **Coverage**: Dip at least 75% of each teat length immediately after releasing the milking cluster.
• **Bedding Care**: Ensure dry straw or sand bedding in Stall ${cowContext?.stall || 4}; spray lime powder to keep floors dry.`;
  }

  // 5. Emergency Doctor / Van dispatch
  if (query.includes('vet') || query.includes('doctor') || query.includes('call') || query.includes('emergency') || query.includes('van')) {
    return `🚑 **Veterinary Support Contact**:
• **Assigned Doctor**: ${vetName} (Chief Bovine Officer).
• **Direct Phone**: ${vetPhone}.
• **Mobile Van**: Van TN-07-BV-4091 is in Salem rural sector (~35 minutes away).
• **Pre-Arrival Instructions**:
  - Keep cow calm and provide clean fresh water.
  - Do not administer antibiotics without veterinary prescription.
  - Separate milk from affected quarter.`;
  }

  // 6. Milk Conductivity queries
  if (query.includes('conductivity') || query.includes('ms/cm') || query.includes('ion')) {
    return `⚡ **Milk Electrical Conductivity Insights**:
• **Normal**: 4.5 – 5.5 mS/cm.
• **Mastitis Warning**: > 6.5 mS/cm.
• **Mechanism**: When mastitis bacteria damage the mammary epithelial junction, sodium (Na+) and chloride (Cl-) ions leak from blood into the milk, increasing electrical conductivity before physical clots appear!`;
  }

  // 7. General Bovine Veterinary Response
  return `Namaste! I am AAROGYA Bovine AI, your cattle health and mastitis guardian.
I am monitoring your dairy herd including ${cowName} (${cowId}) in Stall ${cowContext?.stall || 4}.

**Key recommendations right now**:
• Keep close observation on milk temperature (watch for >39.5°C during milking).
• Check SCC telemetry daily for spikes above 200,000 cells/mL.
• Apply post-milking barrier teat dip on all active cows.
• Assigned Doctor: ${vetName} (${vetPhone}).

What specific cattle health or milking question can I assist you with?`;
}

export function createApiApp() {
  const app = express();
  app.use(express.json());

  // Setup Gemini client if key is available
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;
  if (apiKey) {
    try {
      ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    } catch (e) {
      console.warn('GoogleGenAI initialization warning:', e);
    }
  }

  // System instruction for Bovine Health & Mastitis Guard
  const SYSTEM_INSTRUCTION = `You are AAROGYA Bovine AI, an empathetic, highly knowledgeable veterinary intelligence assistant for dairy farmers in India and worldwide.
CRITICAL DOMAIN RULES:
1. MILK TEMPERATURE VS BODY TEMPERATURE:
   - In dairy mastitis monitoring, automated inline sensors measure MILK TEMPERATURE during milking.
   - Normal healthy milk temperature is 38.0°C to 38.8°C (baseline ~38.5°C).
   - Elevated milk temperature (>39.5°C, up to 40.2°C) is a primary physiological biomarker of localized udder inflammation and mastitis.
   - Never call it body temperature when discussing milking sensors or mastitis quarters; always explicitly refer to it as "Milk Temperature".
2. SOMATIC CELL COUNT (SCC):
   - <200,000 cells/mL: Healthy uninfected udder.
   - 200,000–400,000 cells/mL: Subclinical mastitis warning zone.
   - >400,000 cells/mL: Active clinical mastitis requiring isolation.
3. ELECTRICAL CONDUCTIVITY:
   - Baseline 4.5–5.5 mS/cm. Elevated >6.5 mS/cm indicates ion leakage from blood-milk barrier damage.
4. TONE & FORMAT:
   - Friendly, practical, empathetic to dairy farmers.
   - Use concise bullet points, bold key numbers, and actionable steps.
   - If asked in Hindi, Punjabi, or Tamil, provide answers in that language or English with respectful tone.`;

  // POST /api/gemini/chat
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const { message, history, cowContext, herdList } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Resolve named cow from herdList (mention wins over focus)
      let resolvedCow: any = cowContext || null;
      if (Array.isArray(herdList) && herdList.length > 0) {
        const q = message.toLowerCase();
        const byId = herdList.findIndex((c: any) => {
          const id = String(c?.id || '').toLowerCase();
          return id && (q.includes(id) || q.includes(id.replace(/[^a-z0-9]/g, '')));
        });
        if (byId >= 0) resolvedCow = { ...(cowContext || {}), ...herdList[byId] };
        else {
          const sorted = [...herdList].filter((c: any) => c?.name).sort((a: any, b: any) => String(b.name).length - String(a.name).length);
          for (const c of sorted) {
            if (q.includes(String(c.name).toLowerCase().trim())) { resolvedCow = { ...(cowContext || {}), ...c }; break; }
          }
        }
      }

      if (!ai) {
        const fallbackReply = generateFallbackVeterinaryResponse(message, resolvedCow, herdList);
        return res.json({ reply: fallbackReply, source: 'offline-knowledge-base', resolvedCow: resolvedCow ? { id: resolvedCow.id, name: resolvedCow.name } : null });
      }

      // Format contents with history
      const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

      if (Array.isArray(herdList) && herdList.length > 0) {
        const roster = herdList.slice(0, 24).map((c: any) => `${c.name || '?'} (${c.id || '?'}) SCC ${c.scc ?? '?'}k temp ${c.temperature ?? '?'}C ${c.riskLevel || ''} stall ${c.stall ?? '?'}`).join(' | ');
        contents.push({ role: 'user', parts: [{ text: `[HERD ROSTER: ${roster}]. The user may ask about ANY cow by name or ID — always answer about the cow they named, using its roster telemetry. The focused cow is only a default when no cow is named.]` }] });
        contents.push({ role: 'model', parts: [{ text: 'Understood. I will answer about whichever cow the user names, using roster telemetry.' }] });
      }

      const rc = resolvedCow || {};
      contents.push({
        role: 'user',
        parts: [{
          text: `[FOCUSED COW TELEMETRY: Cow ${rc.name || 'Lakshmi'} (${rc.id || 'C-024'}), Stall: ${rc.stall || 4}, SCC: ${rc.scc || 450}k cells/mL, Milk Temperature: ${rc.temperature || 40.1}°C, Mastitis Risk: ${rc.riskLevel || 'High'} (${rc.riskPercentage || 82}%), Affected Quarter: ${rc.affectedQuarter || 'Left-rear'}, Assigned Vet: ${rc.vetName || 'Dr. Rajesh Sharma'} (${rc.vetPhone || '+91 98960 11982'})]`
        }]
      });
      contents.push({
        role: 'model',
        parts: [{
          text: `Understood. I have active telemetry for ${rc.name || 'the cow'}. How can I assist you with herd health today?`
        }]
      });

      if (Array.isArray(history)) {
        for (const item of history.slice(-6)) {
          if (item && item.text) {
            contents.push({
              role: item.sender === 'user' ? 'user' : 'model',
              parts: [{ text: item.text }],
            });
          }
        }
      }

      contents.push({
        role: 'user',
        parts: [{ text: message }],
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.7,
        },
      });

      const replyText = response.text || generateFallbackVeterinaryResponse(message, resolvedCow, herdList);
      return res.json({ reply: replyText, source: 'gemini-3.8-flash', resolvedCow: resolvedCow ? { id: resolvedCow.id, name: resolvedCow.name } : null });
    } catch (err: any) {
      console.error('Gemini chat API error:', err?.message || err);
      const fallbackReply = generateFallbackVeterinaryResponse(req.body?.message || '', req.body?.cowContext, req.body?.herdList);
      return res.json({ reply: fallbackReply, source: 'offline-knowledge-base', error: err?.message });
    }
  });

  // Health check endpoint
  app.get('/api/health', async (_req, res) => {
    const db = await checkDbHealth();
    const healthy = db.connected;
    res.status(healthy ? 200 : 503).json({
      status: healthy ? 'ok' : 'degraded',
      api: 'ok',
      app: 'AAROGYA Bovine Health',
      database: {
        connected: db.connected,
        available: db.connected,
        ...(db.error ? { error: db.error } : {}),
      },
      timestamp: new Date().toISOString(),
    });
  });

  // Sensor Trust Validation & Risk Gate endpoint
  app.post('/api/sensor/validate', (req, res) => {
    const result = evaluateSensorTrust(req.body || {});
    res.json(result);
  });

  // Sensor Ingestion & Sequential History endpoints (ESP32 -> Neon PostgreSQL)
  app.post('/api/sensor/ingest', async (req, res) => {
    try {
      const expectedKey = process.env.ESP32_DEVICE_KEY;
      if (expectedKey && req.headers['x-device-key'] !== expectedKey) {
        return res.status(401).json({ saved: false, error: 'Unauthorized ESP32 device key' });
      }
      const b = req.body || {};
      const cowCode = b.cowCode || b.cowId;
      if (!cowCode) {
        return res.status(400).json({ saved: false, error: 'cowCode (or cowId) is required' });
      }
      if (process.env.DATABASE_URL) {
        const result = await ingestSensorToNeon({
          cowCode: String(cowCode),
          sensorType: String(b.sensorType || 'temperature'),
          value: b.value === undefined || b.value === null ? null : Number(b.value),
          unit: b.unit ? String(b.unit) : undefined,
          recordedAt: b.timestamp ? String(b.timestamp) : undefined,
          deviceId: b.deviceId ? String(b.deviceId) : undefined,
          batteryPct: b.batteryPct !== undefined ? Number(b.batteryPct) : null,
          rssiDbm: b.rssiDbm !== undefined ? Number(b.rssiDbm) : null,
          sequenceNumber: b.sequenceNumber !== undefined ? Number(b.sequenceNumber) : null,
        });
        if (!result.saved && result.error?.includes('not found')) {
          return res.status(404).json(result);
        }
        return res.json(result);
      }
      const record = ingestSensorReading(b);
      return res.json(record);
    } catch (err: any) {
      return res.status(500).json({ saved: false, error: err?.message || 'Sensor ingestion failed' });
    }
  });

  app.get('/api/sensor/history', (req, res) => {
    const cowId = req.query?.cowId ? String(req.query.cowId) : undefined;
    res.json({ records: getSensorHistory(cowId) });
  });

  // Neon PostgreSQL Cow & Longitudinal Data Endpoints
  app.get('/api/cows', async (_req, res) => {
    try {
      const data = await listCowsFromNeon();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list cows' });
    }
  });

  app.get('/api/cows/:id', async (req, res) => {
    try {
      const cow = await getCowFromNeon(req.params.id);
      if (!cow) return res.status(404).json({ error: 'Cow not found' });
      res.json({ cow, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch cow' });
    }
  });

  app.post('/api/cows', async (req, res) => {
    try {
      const { cow_code, name, breed, lactation_number, days_in_milk } = req.body || {};
      if (!cow_code || !name) return res.status(400).json({ error: 'cow_code and name are required' });
      const cow = await createCowInNeon({ cow_code, name, breed, lactation_number, days_in_milk });
      res.status(201).json({ cow, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to create cow' });
    }
  });

  app.patch('/api/cows/:id', async (req, res) => {
    try {
      const cow = await updateCowInNeon(req.params.id, req.body || {});
      if (!cow) return res.status(404).json({ error: 'Cow not found' });
      res.json({ cow, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update cow' });
    }
  });

  app.post('/api/cows/:id/archive', async (req, res) => {
    try {
      const cow = await archiveCowInNeon(req.params.id);
      if (!cow) return res.status(404).json({ error: 'Cow not found' });
      res.json({ cow, archived: true, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to archive cow' });
    }
  });

  app.get('/api/cows/:id/history', async (req, res) => {
    try {
      const limit = Number(req.query?.limit || 50);
      const offset = Number(req.query?.offset || 0);
      const data = await getCowHistoryFromNeon(req.params.id, limit, offset);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch cow history' });
    }
  });

  app.get('/api/cows/:id/daily-features', async (req, res) => {
    try {
      const data = await getCowDailyFeaturesAndWindow(req.params.id);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch daily features' });
    }
  });

  app.get('/api/cows/:id/baseline', async (req, res) => {
    try {
      const data = await getCowDailyFeaturesAndWindow(req.params.id);
      res.json({ baseline: data.baseline, source: data.source });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch baseline' });
    }
  });

  app.get('/api/cows/:id/health-events', async (req, res) => {
    try {
      const data = await listHealthEventsFromNeon(req.params.id);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch health events' });
    }
  });

  app.post('/api/cows/:id/health-events', async (req, res) => {
    try {
      const { event_type, event_date } = req.body || {};
      if (!event_type || !event_date) {
        return res.status(400).json({ error: 'event_type and event_date are required' });
      }
      const event = await recordHealthEventInNeon(req.params.id, req.body);
      res.status(201).json({ event, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to record health event' });
    }
  });

  app.patch('/api/health-events/:eventId', async (req, res) => {
    try {
      const b = req.body || {};
      const vetKey = process.env.VET_CONFIRM_KEY;
      if (b.clinical_confirmation === true && (!vetKey || req.headers['x-vet-key'] !== vetKey)) {
        return res.status(403).json({ error: 'Veterinarian authorization required (VET_CONFIRM_KEY missing or invalid)' });
      }
      const event = await updateHealthEventInNeon(req.params.eventId, b);
      if (!event) return res.status(404).json({ error: 'Health event not found' });
      res.json({ event, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update health event' });
    }
  });

  app.get('/api/cows/:id/data-quality', async (req, res) => {
    try {
      const data = await getCowDataQualitySummary(req.params.id);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to fetch data quality summary' });
    }
  });

  app.post('/api/cows/:id/daily-features/aggregate', async (req, res) => {
    try {
      const featureDate = String(req.body?.featureDate || new Date().toISOString().slice(0, 10));
      const row = await aggregateDailyFeatureInNeon(req.params.id, featureDate);
      if (!row) return res.status(404).json({ error: 'Cow not found or database unavailable' });
      res.json({ dailyFeature: row, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to aggregate daily features' });
    }
  });

  app.post('/api/cows/:id/daily-features/recover', async (_req, res) => {
    return res.status(403).json({
      error: 'Daily feature recovery is restricted to internal server-side execution until admin authentication is implemented',
    });
  });

  app.get('/api/devices', async (_req, res) => {
    try {
      const data = await listDevicesFromNeon();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list devices' });
    }
  });

  app.post('/api/devices', async (req, res) => {
    try {
      const { device_identifier, cow_code, firmware_version } = req.body || {};
      if (!device_identifier) return res.status(400).json({ error: 'device_identifier is required' });
      const device = await registerDeviceInNeon({ device_identifier, cow_code, firmware_version });
      res.status(201).json({ device, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to register device' });
    }
  });

  app.patch('/api/devices/:deviceId', async (req, res) => {
    try {
      const device = await updateDeviceInNeon(req.params.deviceId, req.body || {});
      if (!device) return res.status(404).json({ error: 'Device not found' });
      res.json({ device, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to update device' });
    }
  });

  app.get('/api/sensors', async (req, res) => {
    try {
      const cowId = req.query?.cowId ? String(req.query.cowId) : undefined;
      const data = await listSensorsFromNeon(cowId);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list sensors' });
    }
  });

  app.post('/api/sensors', async (req, res) => {
    try {
      const { cow_code, sensor_identifier, sensor_type, unit } = req.body || {};
      if (!cow_code || !sensor_identifier || !sensor_type || !unit) {
        return res.status(400).json({ error: 'cow_code, sensor_identifier, sensor_type, and unit are required' });
      }
      const sensor = await registerSensorInNeon({ cow_code, sensor_identifier, sensor_type, unit });
      res.status(201).json({ sensor, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to register sensor' });
    }
  });

  app.get('/api/ml/dataset-readiness', async (_req, res) => {
    try {
      const data = await extractNeonDatasetReadiness();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to evaluate dataset readiness' });
    }
  });

  app.get('/api/dashboard/metrics', async (_req, res) => {
    try {
      const data = await getOperationalDashboardMetrics();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load dashboard metrics' });
    }
  });

  app.get('/api/collection/overview', async (_req, res) => {
    try {
      const data = await getCollectionOverviewFromNeon();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load collection overview' });
    }
  });

  app.get('/api/cows/:id/future-health', async (req, res) => {
    try {
      const cowId = req.params.id;
      const [history, df] = await Promise.all([
        getCowHistoryFromNeon(cowId, 200),
        getCowDailyFeaturesAndWindow(cowId),
      ]);
      if (history.source !== 'neon') {
        return res.status(503).json({ error: 'Neon unavailable', source: history.source });
      }
      const observations = (history.records || []).map((r: any) => ({
        timestamp: r.recorded_at || r.timestamp || new Date().toISOString(),
        temperatureC: r.temperature_c ?? r.temperature ?? null,
        heartRateBpm: r.heart_rate_bpm ?? r.heart_rate ?? null,
        activityIndex: r.activity_index ?? r.activity ?? null,
        validationStatus: r.validation_status || 'VALID',
      }));
      const b: any = df?.baseline || {};
      const baseline = {
        temperatureC: b.mean_temperature_c ?? null,
        heartRateBpm: b.mean_heart_rate_bpm ?? null,
        activityIndex: b.mean_activity_index ?? null,
      };
      const intelligence = computeFutureHealthIntelligence(cowId, observations, baseline);
      return res.json({ source: 'neon', intelligence });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to compute future health intelligence' });
    }
  });

  app.get('/api/cows/:id/trends', async (req, res) => {
    try {
      const [df, dq] = await Promise.all([
        getCowDailyFeaturesAndWindow(req.params.id),
        getCowDataQualitySummary(req.params.id),
      ]);
      const trend = analyzeCowHealthTrend(df.dailyFeatures, df.baseline);
      const warnings = evaluateMonitoringWarnings(trend, {
        invalidReadingsCount: dq.summary?.invalidReadings ?? 0,
      });
      res.json({ cowId: req.params.id, trend, warnings, source: df.source });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to analyze cow trends' });
    }
  });

  app.get('/api/herd/intelligence', async (_req, res) => {
    try {
      const [overview, dash] = await Promise.all([
        getCollectionOverviewFromNeon(),
        getOperationalDashboardMetrics(),
      ]);
      res.json({
        source: overview.source,
        metrics: dash.metrics,
        cows: overview.cows,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load herd intelligence' });
    }
  });

  app.post('/api/monitoring/evaluate', async (_req, res) => {
    try {
      const cowsRes = await listCowsFromNeon();
      if (cowsRes.source !== 'neon') {
        return res.status(503).json({ error: 'Database unavailable' });
      }
      let alertsCreated = 0;
      for (const cow of cowsRes.cows) {
        const [df, dq] = await Promise.all([
          getCowDailyFeaturesAndWindow(cow.id),
          getCowDataQualitySummary(cow.id),
        ]);
        const trend = analyzeCowHealthTrend(df.dailyFeatures, df.baseline);
        const warnings = evaluateMonitoringWarnings(trend, {
          invalidReadingsCount: dq.summary?.invalidReadings ?? 0,
        });
        alertsCreated += await persistMonitoringWarningsForCow(cow.id, warnings);
      }
      res.json({
        evaluatedAt: new Date().toISOString(),
        cowsEvaluated: cowsRes.cows.length,
        alertsCreated,
        source: 'neon',
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Monitoring evaluation failed' });
    }
  });

  app.get('/api/monitoring/alerts', async (req, res) => {
    try {
      const status = req.query?.status ? String(req.query.status) : undefined;
      const data = await listMonitoringAlertsFromNeon(status);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to load monitoring alerts' });
    }
  });

  app.patch('/api/monitoring/alerts/:alertId/acknowledge', async (req, res) => {
    try {
      const alert = await updateMonitoringAlertStatusInNeon(req.params.alertId, 'ACKNOWLEDGED');
      if (!alert) return res.status(404).json({ error: 'Alert not found' });
      res.json({ alert, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to acknowledge alert' });
    }
  });

  app.patch('/api/monitoring/alerts/:alertId/resolve', async (req, res) => {
    try {
      const alert = await updateMonitoringAlertStatusInNeon(req.params.alertId, 'RESOLVED');
      if (!alert) return res.status(404).json({ error: 'Alert not found' });
      res.json({ alert, source: 'neon' });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to resolve alert' });
    }
  });

  app.post('/api/ml/train', async (_req, res) => {
    try {
      const gate = await runSupervisedTrainingGate();
      res.status(gate.trained ? 200 : 422).json(gate);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to evaluate training gate' });
    }
  });

  app.get('/api/ml/models', async (_req, res) => {
    try {
      const data = await listModelVersionsFromNeon();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Failed to list model versions' });
    }
  });

  app.post('/api/ml/predict', async (req, res) => {
    try {
      const cowCode = String(req.body?.cowCode || req.body?.cowId || '');
      if (!cowCode) return res.status(400).json({ available: false, error: 'cowCode is required' });
      const result = await runInferenceForCow(cowCode);
      return res.status(result.statusCode).json(result);
    } catch (err: any) {
      return res.status(500).json({ available: false, error: err?.message || 'Inference failed' });
    }
  });

  // FREE SMS via Gmail + carrier email-to-SMS gateways (nodemailer)
  const CARRIER_GATEWAYS: Record<string, string> = {
    'jio': 'jsmstxt.in',
    'airtel': 'airtelmail.com',
    'vi': 'viphone.in',
    'bsnl': 'bsnl.in',
    'att': 'txt.att.net',
    'tmobile': 'tmomail.net',
    'verizon': 'vtext.com',
    'sprint': 'messaging.sprintpcs.com',
  };

  function normalizePhone(raw: any): string {
    return String(raw || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  }

  function getSmtpTransporter() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!user || !pass) return null;
    return nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  }

  // POST /api/alerts/send-sms { to|phone, carrier?, gateway?, message?, cowId?, cowName?, disease?, vetName?, farmerName?, toEmail?, subject? }
  app.post('/api/alerts/send-sms', async (req, res) => {
    try {
      const b = req.body || {};
      const digits = normalizePhone(b.to || b.phone);
      const gw = (b.gateway && String(b.gateway).trim()) || CARRIER_GATEWAYS[String(b.carrier || '').toLowerCase().trim()] || '';
      const text = b.message || `[URGENT SMS] Cow ${b.cowId || 'C-024'} ${b.cowName || 'Lakshmi'} - ${b.disease || 'Subclinical Mastitis'}. Vet: ${b.vetName || 'Dr. Rajesh Sharma'}. Keep milk separate. - AAROGYA`;
      if (!digits && !b.toEmail) return res.status(400).json({ error: 'Provide to/phone or toEmail' });
      if (digits && digits.length < 10) return res.status(400).json({ error: 'Invalid phone number' });
      const t = getSmtpTransporter();
      const fromAddr = process.env.ALERT_FROM || process.env.EMAIL_USER || 'aarogya@localhost';
      if (!t) {
        console.log('[SMS/dev-mode] simulating send to', digits, ':', text);
        return res.json({ success: true, mode: 'dev-simulated', to: digits || b.toEmail, gateway: gw || null, hint: 'Set EMAIL_USER + EMAIL_PASS in .env then restart' });
      }
      let recipient: string; let via: string;
      if (digits && gw) {
        const gp = digits.length === 10 ? `91${digits}` : digits;
        recipient = `${gp}@${gw}`; via = `sms-gateway:${gw}`;
      } else if (b.toEmail) { recipient = String(b.toEmail); via = 'email-fallback'; }
      else { recipient = String(process.env.EMAIL_USER); via = 'email-fallback(no-gateway)'; }
      const info: any = await t.sendMail({ from: `AAROGYA Alerts <${fromAddr}>`, to: recipient, subject: b.subject || `AAROGYA Alert -> +91 ${digits}`.trim(), text: text.slice(0, 918) });
      return res.json({ success: true, mode: 'smtp', via, to: digits ? `+91 ${digits.slice(-10)}` : recipient, recipient, messageId: info?.messageId || null });
    } catch (err: any) {
      console.error('send-sms error:', err?.message || err);
      return res.status(500).json({ success: false, error: err?.message || 'Failed to send SMS' });
    }
  });

  app.post('/api/alerts/send-email', async (req, res) => {
    try {
      const { toEmail, subject, message } = req.body || {};
      if (!toEmail || !message) return res.status(400).json({ error: 'toEmail and message required' });
      const t = getSmtpTransporter();
      if (!t) return res.json({ success: true, mode: 'dev-simulated' });
      const info: any = await t.sendMail({ from: `AAROGYA Alerts <${process.env.ALERT_FROM || process.env.EMAIL_USER}>`, to: String(toEmail), subject: subject || 'AAROGYA Herd Alert', text: String(message) });
      return res.json({ success: true, mode: 'smtp', messageId: info?.messageId || null });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed to send email' });
    }
  });

  return app;
}

export const apiApp = createApiApp();

async function startServer() {
  const app = apiApp;

  // Mount Vite in dev mode
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
