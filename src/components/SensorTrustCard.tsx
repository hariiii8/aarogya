import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Cow } from '../types';
import { SensorTrustResponse, validateCowSensorReading } from '../utils/sensorTrust';

interface SensorTrustCardProps {
  cow: Cow;
}

const GATE_LABELS: Record<'ALLOW' | 'REVIEW' | 'BLOCK', { title: string; badge: string; border: string; bg: string; text: string; Icon: React.FC<{ className?: string }> }> = {
  ALLOW: {
    title: 'Reliable reading',
    badge: 'ALLOW',
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/70',
    text: 'text-emerald-900',
    Icon: CheckCircle2,
  },
  REVIEW: {
    title: 'Reading requires verification',
    badge: 'REVIEW',
    border: 'border-amber-200',
    bg: 'bg-amber-50/70',
    text: 'text-amber-900',
    Icon: AlertTriangle,
  },
  BLOCK: {
    title: 'Invalid reading; raw data preserved',
    badge: 'BLOCK',
    border: 'border-rose-200',
    bg: 'bg-rose-50/70',
    text: 'text-rose-900',
    Icon: ShieldAlert,
  },
};

export const SensorTrustCard: React.FC<SensorTrustCardProps> = ({ cow }) => {
  const [result, setResult] = useState<SensorTrustResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    validateCowSensorReading({
      cowId: cow.id,
      temperatureC: cow.temperature,
      ruminationMinutes: cow.ruminationMinutes,
      milkYieldLiters: cow.milkYield,
    })
      .then((data) => {
        if (!cancelled) {
          setResult(data);
          setLoading(false);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || 'Unable to reach sensor validation service');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cow.id, cow.temperature, cow.ruminationMinutes, cow.milkYield]);

  const gate = result ? GATE_LABELS[result.gateDecision] : null;
  const GateIcon = gate?.Icon || ShieldCheck;

  return (
    <section
      aria-label="Sensor Trust Validation"
      className="bg-white border border-[#E2E8E4] rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#1B5E3A]" />
          <h3 className="text-sm font-bold text-[#0F1F16]">Sensor Data Trust</h3>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-slate-100 text-[11px] font-medium text-slate-600">
          <Database className="w-3 h-3" />
          DEMO / SIMULATED
        </span>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#4A5D52] py-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3A]" />
          Validating simulated sensor readings via /api/sensor/validate...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          Sensor validation unavailable: {error}
        </div>
      )}

      {!loading && !error && result && gate && (
        <div className={`rounded-lg border p-3 space-y-2 ${gate.border} ${gate.bg}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GateIcon className={`w-4 h-4 shrink-0 ${gate.text}`} />
              <span className={`text-xs font-bold ${gate.text}`}>
                {gate.badge}: {gate.title}
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-[#0F1F16]">
              Trust Score: {result.trustScore}/100
            </span>
          </div>

          <ul className="space-y-1 text-xs text-[#4A5D52] pl-6 list-disc">
            {result.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>

          <p className="text-[11px] text-[#4A5D52] pt-1 border-t border-black/5">
            Sensor Trust Score measures reading reliability only — it is separate from mastitis risk.
          </p>
        </div>
      )}
    </section>
  );
};
