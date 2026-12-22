export type DeviceCommStatus = 'DISABLED' | 'NEVER CONNECTED' | 'RECENT / ONLINE' | 'STALE / OFFLINE';

export function getDeviceCommStatus(d: {
  status?: string;
  last_seen_at?: string | null;
}, nowMs = Date.now()): DeviceCommStatus {
  if (d.status === 'DISABLED') return 'DISABLED';
  if (!d.last_seen_at) return 'NEVER CONNECTED';
  const seenMs = new Date(d.last_seen_at).getTime();
  if (Number.isNaN(seenMs)) return 'NEVER CONNECTED';
  return nowMs - seenMs <= 15 * 60 * 1000 ? 'RECENT / ONLINE' : 'STALE / OFFLINE';
}
