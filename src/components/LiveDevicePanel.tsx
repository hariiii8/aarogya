import React, { useEffect, useState } from 'react';
import { Cpu, Loader2, Plus, RefreshCw } from 'lucide-react';
import { getDeviceCommStatus } from '../utils/deviceStatus';

interface DeviceRecord {
  id: string;
  device_identifier: string;
  cow_code: string | null;
  cow_name: string | null;
  firmware_version: string | null;
  status: 'ACTIVE' | 'DISABLED';
  last_seen_at: string | null;
  last_rssi_dbm: number | null;
  last_battery_pct: number | null;
}

export const LiveDevicePanel: React.FC = () => {
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [cowCode, setCowCode] = useState('');
  const [firmware, setFirmware] = useState('v1.0.0');
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/devices');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setDevices(Array.isArray(data.devices) ? data.devices : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceId.trim()) return;
    setSaving(true);
    setSaveErr(null);
    try {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_identifier: deviceId.trim(),
          cow_code: cowCode.trim() || undefined,
          firmware_version: firmware.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveErr(data.error || `HTTP ${res.status}`);
      } else {
        setDeviceId('');
        setCowCode('');
        setShowAdd(false);
        await load();
      }
    } catch (err: any) {
      setSaveErr(err?.message || 'Failed to register device');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="ESP32 Device Management"
      className="liquid-glass-elevated rounded-3xl p-4 sm:p-5 space-y-3.5 liquid-morph"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-[#1B5E3A]" />
          <h3 className="text-sm font-bold text-[#0F1F16]">
            ESP32 Devices ({devices.length})
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={load}
            aria-label="Refresh devices"
            className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E4937] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Register Device
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleRegister} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-[#E2E8E4]">
          <input
            type="text"
            placeholder="Device ID (e.g. ESP32-01)"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            required
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <input
            type="text"
            placeholder="Cow Code (optional)"
            value={cowCode}
            onChange={(e) => setCowCode(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <input
            type="text"
            placeholder="Firmware (e.g. v1.0.0)"
            value={firmware}
            onChange={(e) => setFirmware(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#0E4937] text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Device
          </button>
          {saveErr && <p className="sm:col-span-4 text-xs text-rose-700">{saveErr}</p>}
        </form>
      )}

      {error && <p className="text-xs text-rose-700">{error}</p>}

      {!loading && !error && devices.length === 0 && (
        <p className="text-xs text-[#4A5D52]">
          No monitoring devices added yet. Tap <strong>Register Device</strong> to connect your farm device.
        </p>
      )}

      {devices.length > 0 && (
        <div className="space-y-2">
          {devices.map((d) => {
            const comm = getDeviceCommStatus(d);
            return (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 text-xs liquid-glass-aqua rounded-2xl px-3.5 py-2.5 liquid-morph"
              >
                <div>
                  <span className="font-mono font-bold text-[#0F1F16]">{d.device_identifier}</span>
                  <span className="text-[#4A5D52] ml-2">
                    {d.cow_code ? `→ ${d.cow_code} (${d.cow_name || ''})` : 'Unassigned'}
                  </span>
                  <div className="text-[11px] text-[#4A5D52]">
                    FW: {d.firmware_version || 'N/A'}
                    {d.last_seen_at ? ` · Last seen: ${new Date(d.last_seen_at).toLocaleString()}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = d.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
                      const res = await fetch(`/api/devices/${encodeURIComponent(d.device_identifier)}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: nextStatus }),
                      });
                      if (res.ok) await load();
                    }}
                    className="px-2 py-0.5 rounded border border-[#E2E8E4] text-[10px] font-semibold text-[#4A5D52] hover:bg-[#F6F8F6]"
                  >
                    {d.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                  </button>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      comm === 'RECENT / ONLINE'
                        ? 'bg-emerald-50 text-emerald-800'
                        : comm === 'STALE / OFFLINE'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {comm}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
