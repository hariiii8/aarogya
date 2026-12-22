import { Activity, AlertTriangle, CheckCircle2, Info, TrendingDown, TrendingUp } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface TrendItem {
  metric: string;
  label: string;
  unit: string;
  currentValue: number | null;
  baselineValue: number | null;
  estimatedNextValue: number | null;
  direction: 'INCREASING' | 'DECREASING' | 'STABLE' | 'INSUFFICIENT_DATA';
  reliability: string;
}

interface FutureHealthData {
  cowId: string;
  status: 'NORMAL' | 'NEEDS_ATTENTION' | 'HIGH_CONCERN' | 'INSUFFICIENT_DATA';
  statusLabel: string;
  summaryMessage: string;
  nextStep: string;
  validObservationCount: number;
  trends: TrendItem[];
  disclaimer: string;
}

export const FutureHealthPanel: React.FC<{ cowId: string }> = ({ cowId }) => {
  const [data, setData] = useState<FutureHealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/cows/${encodeURIComponent(cowId)}/future-health`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json?.error || 'Could not load health outlook');
        if (active) setData(json.intelligence);
      })
      .catch((e: any) => {
        if (active) setError(e?.message || 'Could not load health outlook');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cowId]);

  if (loading) {
    return (
      <div className="bg-white border border-emerald-900/10 rounded-2xl p-4 text-xs text-slate-500">
        Checking future health outlook...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-amber-200 rounded-2xl p-4 text-xs text-amber-800">
        {error || 'Future health outlook is not available right now.'}
      </div>
    );
  }

  const badgeClass =
    data.status === 'HIGH_CONCERN'
      ? 'bg-red-50 text-red-800 border-red-200'
      : data.status === 'NEEDS_ATTENTION'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : data.status === 'NORMAL'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <section
      aria-label="Future Health Outlook"
      className="liquid-glass-elevated rounded-3xl p-4 sm:p-5 space-y-3.5 liquid-morph"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#005F46]" />
          <h4 className="text-sm font-bold text-[#18352F]">Future Health Outlook</h4>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badgeClass}`}>
          {data.statusLabel}
        </span>
      </div>

      <p className="text-xs text-slate-700 leading-relaxed">{data.summaryMessage}</p>

      <div className="bg-[#DDF3E9]/45 rounded-xl p-3 text-xs text-[#18352F] flex items-start gap-2">
        {data.status === 'HIGH_CONCERN' || data.status === 'NEEDS_ATTENTION' ? (
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#005F46] shrink-0 mt-0.5" />
        )}
        <div>
          <span className="font-bold">What to do next: </span>
          <span>{data.nextStep}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {data.trends.map((t) => (
          <div key={t.metric} className="liquid-glass-aqua rounded-2xl p-3 text-xs space-y-1 liquid-morph">
            <div className="font-bold text-[#18352F] flex items-center justify-between">
              <span>{t.label}</span>
              {t.direction === 'INCREASING' && <TrendingUp className="w-3.5 h-3.5 text-amber-600" />}
              {t.direction === 'DECREASING' && <TrendingDown className="w-3.5 h-3.5 text-sky-600" />}
            </div>
            <p className="text-slate-600">
              {t.direction === 'INSUFFICIENT_DATA'
                ? 'Not enough readings yet'
                : t.direction === 'INCREASING'
                ? 'Going up'
                : t.direction === 'DECREASING'
                ? 'Going down'
                : 'Steady'}
            </p>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 shrink-0" />
        <span>{data.disclaimer}</span>
      </p>
    </section>
  );
};
