import React, { useEffect, useState } from 'react';
import { Database, Loader2, Plus, RefreshCw } from 'lucide-react';
import { createLiveCow, fetchLiveCows, LiveCowRecord } from '../utils/cowsApi';

interface LiveHerdBannerProps {
  dataMode?: 'live' | 'demo';
  onDataModeChange?: (mode: 'live' | 'demo') => void;
  onCowsLoaded?: (cows: LiveCowRecord[]) => void;
}

export const LiveHerdBanner: React.FC<LiveHerdBannerProps> = ({
  dataMode: controlledMode,
  onDataModeChange,
  onCowsLoaded,
}) => {
  const [cows, setCows] = useState<LiveCowRecord[]>([]);
  const [internalMode, setInternalMode] = useState<'live' | 'demo'>('live');
  const dataMode = controlledMode ?? internalMode;
  const setDataMode = (next: 'live' | 'demo') => {
    setInternalMode(next);
    onDataModeChange?.(next);
  };
  const [source, setSource] = useState<'neon' | 'unconfigured' | 'error'>('neon');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [showAdd, setShowAdd] = useState(false);
  const [cowCode, setCowCode] = useState('');
  const [cowName, setCowName] = useState('');
  const [breed, setBreed] = useState('Jersey');
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const res = await fetchLiveCows();
    setCows(res.cows);
    setSource(res.source);
    setError(res.error);
    setLoading(false);
    onCowsLoaded?.(res.cows);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cowCode.trim() || !cowName.trim()) return;
    setSaving(true);
    setSaveErr(null);
    const res = await createLiveCow({ cow_code: cowCode.trim(), name: cowName.trim(), breed });
    setSaving(false);
    if (res.error) {
      setSaveErr(res.error);
      return;
    }
    setCowCode('');
    setCowName('');
    setShowAdd(false);
    await load();
  };

  return (
    <section
      aria-label="Live Neon Database Status"
      className="bg-white border border-[#E2E8E4] rounded-xl p-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#1B5E3A]" />
          <span className="text-xs font-bold text-[#0F1F16]">
            {dataMode === 'demo'
              ? 'DEMO MODE · Simulated Herd Data (Explicitly Enabled)'
              : loading
              ? 'Connecting to Neon PostgreSQL...'
              : source === 'neon'
              ? `LIVE MODE (Neon) · ${cows.length} Registered Cow${cows.length === 1 ? '' : 's'}`
              : `LIVE MODE · DATABASE UNAVAILABLE (${error || source})`}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDataMode(dataMode === 'live' ? 'demo' : 'live')}
            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${
              dataMode === 'demo'
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {dataMode === 'live' ? 'Switch to Demo' : 'Switch to Live'}
          </button>
          <button
            type="button"
            onClick={load}
            aria-label="Refresh Neon cows"
            className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16] hover:bg-[#F6F8F6]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B5E3A] text-white text-xs font-semibold hover:bg-[#154A2E]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Cow
          </button>
        </div>
      </div>

      {!loading && source === 'neon' && cows.length === 0 && (
        <p className="text-xs text-[#4A5D52]">
          Neon PostgreSQL is connected, but no live cows are registered yet. Demo cards below are labelled{' '}
          <span className="font-semibold">DEMO / SIMULATED</span>.
        </p>
      )}

      {showAdd && (
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8E4]">
          <input
            type="text"
            placeholder="Cow Code (e.g. C-101)"
            value={cowCode}
            onChange={(e) => setCowCode(e.target.value)}
            required
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <input
            type="text"
            placeholder="Cow Name"
            value={cowName}
            onChange={(e) => setCowName(e.target.value)}
            required
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <input
            type="text"
            placeholder="Breed"
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3A] text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save to Neon
          </button>
          {saveErr && <p className="sm:col-span-4 text-xs text-rose-700">{saveErr}</p>}
        </form>
      )}
    </section>
  );
};
