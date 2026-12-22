import React, { useEffect, useState } from 'react';
import { Activity, Clock, Loader2, Plus, RefreshCw } from 'lucide-react';
import {
  fetchCowBaseline,
  fetchCowDailyFeatures,
  fetchCowHealthEvents,
  fetchCowSensorHistory,
  recordCowHealthEvent,
  updateCowHealthEvent,
} from '../utils/cowsApi';

interface LiveCowSensorPanelProps {
  cowId: string;
}

function getFreshnessLabel(isoTimestamp: string): 'FRESH' | 'STALE' {
  const ageMs = Date.now() - new Date(isoTimestamp).getTime();
  return ageMs <= 15 * 60 * 1000 ? 'FRESH' : 'STALE';
}

export const LiveCowSensorPanel: React.FC<LiveCowSensorPanelProps> = ({ cowId }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [windowStatus, setWindowStatus] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [trend, setTrend] = useState<any>(null);
  const [range, setRange] = useState<'24h' | '7d' | '30d' | 'all'>('7d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [eventType, setEventType] = useState('suspected_mastitis');
  const [eventNotes, setEventNotes] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventErr, setEventErr] = useState<string | null>(null);

  const load = async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [hRes, dfRes, bRes, evRes, trRes] = await Promise.all([
        fetchCowSensorHistory(cowId, 20, 0),
        fetchCowDailyFeatures(cowId),
        fetchCowBaseline(cowId),
        fetchCowHealthEvents(cowId),
        fetch(`/api/cows/${encodeURIComponent(cowId)}/trends`).then((r) => (r.ok ? r.json() : null)),
      ]);
      if (signal?.aborted) return;
      setHistory(Array.isArray(hRes.records) ? hRes.records : []);
      setWindowStatus(dfRes.sevenDayWindow?.status || null);
      setBaseline(bRes.baseline || null);
      setEvents(Array.isArray(evRes.events) ? evRes.events : []);
      setTrend(trRes?.trend || null);
    } catch (err: any) {
      if (!signal?.aborted) setError(err?.message || 'Failed to load live sensor data');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const timer = setInterval(() => load(controller.signal), 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [cowId]);

  return (
    <section
      aria-label="Live Neon Sensor Monitoring"
      className="bg-white border border-[#E2E8E4] rounded-xl p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#1B5E3A]" />
          <h3 className="text-sm font-bold text-[#0F1F16]">Live Neon Sensor History</h3>
        </div>
        <div className="flex items-center gap-1">
          {(['24h', '7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                range === r
                  ? 'bg-[#1B5E3A] text-white border-[#1B5E3A]'
                  : 'bg-white text-[#4A5D52] border-[#E2E8E4]'
              }`}
            >
              {r === 'all' ? 'All' : r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => load()}
            aria-label="Refresh live sensor history"
            className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && history.length === 0 && (
        <div className="flex items-center gap-2 text-xs text-[#4A5D52] py-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3A]" />
          Fetching live Neon sensor history...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {!loading && !error && history.length === 0 && (
        <p className="text-xs text-[#4A5D52]">
          No live ESP32 sensor readings recorded in Neon for <strong>{cowId}</strong> yet.
        </p>
      )}

      {history.length > 0 && (
        <div className="space-y-2">
          {history
            .filter((r) => {
              if (range === 'all') return true;
              const hours = range === '24h' ? 24 : range === '7d' ? 24 * 7 : 24 * 30;
              return Date.now() - new Date(r.recorded_at).getTime() <= hours * 3600 * 1000;
            })
            .slice(0, 5)
            .map((r) => {
            const freshness = getFreshnessLabel(r.recorded_at);
            return (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 text-xs border border-[#E2E8E4] rounded-lg px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-[#0F1F16] capitalize">{r.sensor_type}: </span>
                  <span className="font-mono font-bold text-[#1B5E3A]">
                    {r.raw_value ?? 'NULL'} {r.unit}
                  </span>
                  <div className="text-[11px] text-[#4A5D52] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {new Date(r.recorded_at).toLocaleString()}
                  </div>
                </div>
                <div className="text-right space-y-0.5">
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      freshness === 'FRESH'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {freshness}
                  </span>
                  <div className="text-[10px] text-[#4A5D52]">
                    {r.validation_status} · Trust {r.trust_score}/100
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E2E8E4] text-[11px] text-[#4A5D52]">
        <div>
          <span className="font-semibold text-[#0F1F16]">7-Day Window:</span>{' '}
          {windowStatus || 'INSUFFICIENT_HISTORY'}
        </div>
        <div>
          <span className="font-semibold text-[#0F1F16]">Baseline:</span>{' '}
          {baseline?.confidenceStatus === 'VALID'
            ? `${baseline.baselineValue}°C (${baseline.observationCount}d)`
            : 'INSUFFICIENT'}
        </div>
        <div className="flex items-center justify-between">
          <span>
            <span className="font-semibold text-[#0F1F16]">Clinical Events:</span> {events.length}
          </span>
          <button
            type="button"
            onClick={() => setShowAddEvent((v) => !v)}
            className="inline-flex items-center gap-1 text-[#1B5E3A] font-semibold hover:underline"
          >
            <Plus className="w-3 h-3" /> Log Event
          </button>
        </div>
      </div>

      {trend && (
        <div className="text-[11px] bg-[#F6F8F6] border border-[#E2E8E4] rounded-lg px-3 py-2 text-[#4A5D52]">
          <span className="font-semibold text-[#0F1F16]">Health Trend ({trend.classification}):</span>{' '}
          {trend.explanation}
        </div>
      )}

      {showAddEvent && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingEvent(true);
            setEventErr(null);
            const res = await recordCowHealthEvent(cowId, {
              event_type: eventType,
              event_date: new Date().toISOString().slice(0, 10),
              clinical_confirmation: false,
              notes: eventNotes.trim() || undefined,
            });
            setSavingEvent(false);
            if (res.error) {
              setEventErr(res.error);
            } else {
              setEventNotes('');
              setShowAddEvent(false);
              await load();
            }
          }}
          className="space-y-2 pt-2 border-t border-[#E2E8E4]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg bg-white"
            >
              <option value="suspected_mastitis">Suspected Mastitis</option>
              <option value="follow_up">Follow-up</option>
              <option value="recovery">Recovery</option>
              <option value="relapse">Relapse</option>
            </select>
            <input
              type="text"
              placeholder="Clinical observations / notes"
              value={eventNotes}
              onChange={(e) => setEventNotes(e.target.value)}
              className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-[#4A5D52]">
              Logged as unconfirmed; requires VET_CONFIRM_KEY for diagnosis confirmation.
            </span>
            <button
              type="submit"
              disabled={savingEvent}
              className="px-3 py-1 rounded-lg bg-[#1B5E3A] text-white text-xs font-semibold disabled:opacity-50"
            >
              {savingEvent ? 'Saving...' : 'Save Event'}
            </button>
          </div>
          {eventErr && <p className="text-xs text-rose-700">{eventErr}</p>}
        </form>
      )}

      {events.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#E2E8E4]">
          {events.slice(0, 3).map((ev) => (
            <div key={ev.id} className="flex items-center justify-between text-[11px] bg-[#F6F8F6] px-2.5 py-1.5 rounded-lg">
              <span className="font-medium text-[#0F1F16]">
                {ev.event_type} · {String(ev.event_date).slice(0, 10)}
              </span>
              <div className="flex items-center gap-1.5">
                {ev.resolution_status !== 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await updateCowHealthEvent(ev.id, {
                        resolution_status: 'RESOLVED',
                        recovery_date: new Date().toISOString().slice(0, 10),
                      });
                      await load();
                    }}
                    className="px-1.5 py-0.5 rounded border border-[#E2E8E4] text-[10px] font-semibold text-[#1B5E3A] hover:bg-emerald-50"
                  >
                    Mark Resolved
                  </button>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    ev.clinical_confirmation ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {ev.clinical_confirmation ? 'Vet Confirmed' : 'Suspected'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
