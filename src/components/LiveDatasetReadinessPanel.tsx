import React, { useEffect, useState } from 'react';
import { BarChart3, Loader2, RefreshCw } from 'lucide-react';

interface DatasetReadiness {
  totalSamples: number;
  eligibleSamples: number;
  positiveCount: number;
  negativeCount: number;
  insufficientHistoryCount: number;
  unknownOutcomeCount: number;
  trainingReady: boolean;
  blockingReasons: string[];
}

export const LiveDatasetReadinessPanel: React.FC = () => {
  const [cows, setCows] = useState<any[]>([]);
  const [readiness, setReadiness] = useState<DatasetReadiness | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/collection/overview');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setCows(Array.isArray(data.cows) ? data.cows : []);
      setReadiness(data.datasetReadiness || null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load dataset readiness');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const sevenDayReadyCount = cows.filter((c) => c.sevenDayHistoryReady).length;

  return (
    <section
      aria-label="ML Dataset Readiness"
      className="liquid-glass-champagne rounded-3xl p-4 sm:p-5 space-y-3 liquid-morph"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#1B5E3A]" />
          <h3 className="text-sm font-bold text-[#0F1F16]">Data Available for Learning</h3>
        </div>
        <button
          type="button"
          onClick={load}
          aria-label="Refresh dataset readiness"
          className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#4A5D52]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3A]" />
          Checking available farm data...
        </div>
      )}

      {error && <p className="text-xs text-rose-700">{error}</p>}

      {!loading && !error && readiness && (
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#4A5D52]">
              Active Cows: <strong className="text-[#0F1F16]">{cows.length}</strong> · 7-Day Ready:{' '}
              <strong className="text-[#0F1F16]">{sevenDayReadyCount}</strong>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                readiness.trainingReady
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {readiness.trainingReady ? 'TRAINING READY' : 'TRAINING BLOCKED'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-[#4A5D52]">
            <div>Eligible: <strong>{readiness.eligibleSamples}</strong></div>
            <div>Confirmed +: <strong>{readiness.positiveCount}</strong></div>
            <div>Confirmed -: <strong>{readiness.negativeCount}</strong></div>
            <div>Insufficient: <strong>{readiness.insufficientHistoryCount}</strong></div>
          </div>

          {!readiness.trainingReady && readiness.blockingReasons.length > 0 && (
            <ul className="list-disc pl-5 text-[11px] text-[#4A5D52] space-y-0.5 pt-1 border-t border-[#E2E8E4]">
              {readiness.blockingReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
