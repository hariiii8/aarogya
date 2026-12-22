export interface LiveCowRecord {
  id: string;
  cow_code: string;
  name: string;
  breed: string | null;
  lactation_number: number | null;
  days_in_milk: number | null;
  created_at: string;
  updated_at: string;
}

export async function fetchLiveCows(): Promise<{
  cows: LiveCowRecord[];
  source: 'neon' | 'unconfigured' | 'error';
  error?: string;
}> {
  try {
    const res = await fetch('/api/cows');
    if (!res.ok) {
      return { cows: [], source: 'error', error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      cows: Array.isArray(data.cows) ? data.cows : [],
      source: data.source === 'neon' ? 'neon' : 'unconfigured',
      error: data.error,
    };
  } catch (err: any) {
    return { cows: [], source: 'error', error: err?.message || 'Network error' };
  }
}

export async function createLiveCow(input: {
  cow_code: string;
  name: string;
  breed?: string;
  lactation_number?: number;
}): Promise<{ cow?: LiveCowRecord; error?: string }> {
  const res = await fetch('/api/cows', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
  return { cow: data.cow };
}

export async function updateLiveCow(
  idOrCode: string,
  input: { name?: string; breed?: string; lactation_number?: number; days_in_milk?: number }
): Promise<{ cow?: LiveCowRecord; error?: string }> {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
  return { cow: data.cow };
}

export async function archiveLiveCow(idOrCode: string): Promise<{ archived?: boolean; error?: string }> {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/archive`, {
    method: 'POST',
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
  return { archived: Boolean(data.archived) };
}

export async function fetchCowSensorHistory(idOrCode: string, limit = 50, offset = 0) {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/history?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchCowDailyFeatures(idOrCode: string) {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/daily-features`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchCowBaseline(idOrCode: string) {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/baseline`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchCowHealthEvents(idOrCode: string) {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/health-events`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function recordCowHealthEvent(
  idOrCode: string,
  input: {
    event_type: string;
    event_date: string;
    clinical_confirmation?: boolean;
    confirmation_source?: string;
    notes?: string;
  }
) {
  const res = await fetch(`/api/cows/${encodeURIComponent(idOrCode)}/health-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
  return { event: data.event };
}

export async function updateCowHealthEvent(
  eventId: string,
  input: {
    resolution_status?: string;
    notes?: string;
    recovery_date?: string;
  }
) {
  const res = await fetch(`/api/health-events/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) return { error: data.error || `HTTP ${res.status}` };
  return { event: data.event };
}
