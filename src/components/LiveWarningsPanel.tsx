import React, { useEffect, useState } from 'react';
import { Bell, Check, Loader2, RefreshCw } from 'lucide-react';

export const LiveWarningsPanel: React.FC = () => {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [lastEvaluatedAt, setLastEvaluatedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/monitoring/alerts');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAlerts(Array.isArray(data.alerts) ? data.alerts : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load monitoring warnings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (id: string, action: 'acknowledge' | 'resolve') => {
    const res = await fetch(`/api/monitoring/alerts/${encodeURIComponent(id)}/${action}`, {
      method: 'PATCH',
    });
    if (res.ok) await load();
  };

  return (
    <section
      aria-label="Monitoring Warnings"
      className="liquid-glass-elevated rounded-3xl p-4 sm:p-5 space-y-3.5 liquid-morph"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#1B5E3A]" />
          <h3 className="text-sm font-bold text-[#0F1F16]">Health Alerts ({alerts.length})</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={evaluating}
            onClick={async () => {
              setEvaluating(true);
              const res = await fetch('/api/monitoring/evaluate', { method: 'POST' });
              if (res.ok) {
                const d = await res.json();
                setLastEvaluatedAt(d.evaluatedAt || new Date().toISOString());
              }
              setEvaluating(false);
              await load();
            }}
            className="px-2 py-1 rounded-lg bg-[#0E4937] text-white text-[11px] font-semibold disabled:opacity-50"
          >
            {evaluating ? 'Checking...' : 'Check Now'}
          </button>
          <button
            type="button"
            onClick={load}
            aria-label="Refresh warnings"
            className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {lastEvaluatedAt && (
        <p className="text-[10px] text-[#4A5D52]">
          Last evaluated on demand: {new Date(lastEvaluatedAt).toLocaleString()}
        </p>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#4A5D52]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3A]" />
          Loading monitoring warnings...
        </div>
      )}

      {error && <p className="text-xs text-rose-700">{error}</p>}

      {!loading && !error && alerts.length === 0 && (
        <p className="text-xs text-[#4A5D52]">No active monitoring warnings in Neon.</p>
      )}

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.slice(0, 5).map((a) => (
            <div key={a.id} className="border border-[#E2E8E4] rounded-lg p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0F1F16]">
                  {a.cow_code} · {a.title}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800">
                  {a.category} · {a.status}
                </span>
              </div>
              <p className="text-[#4A5D52]">{a.description}</p>
              {a.status !== 'RESOLVED' && (
                <div className="flex items-center gap-2 pt-1">
                  {a.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => handleAction(a.id, 'acknowledge')}
                      className="px-2 py-0.5 rounded border border-[#E2E8E4] text-[11px] font-semibold text-[#4A5D52]"
                    >
                      Mark as Seen
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAction(a.id, 'resolve')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E4937] text-white text-[11px] font-semibold"
                  >
                    <Check className="w-3 h-3" /> Mark as Done
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
