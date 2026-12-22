import React, { useEffect, useState } from 'react';
import { Archive, Check, Edit2, Loader2, Search, X } from 'lucide-react';
import { archiveLiveCow, fetchLiveCows, LiveCowRecord, updateLiveCow } from '../utils/cowsApi';

interface LiveCowListProps {
  onSelectCow?: (cowCode: string) => void;
  refreshTrigger?: number;
}

export const LiveCowList: React.FC<LiveCowListProps> = ({ onSelectCow, refreshTrigger = 0 }) => {
  const [cows, setCows] = useState<LiveCowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editBreed, setEditBreed] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const res = await fetchLiveCows();
    if (res.source !== 'neon') {
      setError(res.error || 'Database unavailable');
      setCows([]);
    } else {
      setCows(res.cows);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [refreshTrigger]);

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    setBusyId(id);
    const res = await updateLiveCow(id, { name: editName.trim(), breed: editBreed.trim() || undefined });
    setBusyId(null);
    if (!res.error) {
      setEditingId(null);
      await load();
    }
  };

  const handleArchive = async (id: string) => {
    setBusyId(id);
    await archiveLiveCow(id);
    setBusyId(null);
    await load();
  };

  const filtered = cows.filter((c) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return c.name.toLowerCase().includes(q) || c.cow_code.toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E8E4] rounded-xl p-6 flex items-center gap-2 text-xs text-[#4A5D52]">
        <Loader2 className="w-4 h-4 animate-spin text-[#1B5E3A]" />
        Loading active cows from Neon PostgreSQL...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 flex items-center justify-between">
        <span>Database error: {error}</span>
        <button type="button" onClick={load} className="underline font-semibold">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-[#4A5D52] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search live cows by name or code..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2E8E4] rounded-xl"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8E4] rounded-xl p-6 text-center text-xs text-[#4A5D52]">
          {cows.length === 0
            ? 'No active cows registered in Neon PostgreSQL yet. Use "Add Cow" above to register your first cow.'
            : 'No cows match your search.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((cow) => (
            <div key={cow.id} className="bg-white border border-[#E2E8E4] rounded-xl p-4 space-y-2.5">
              {editingId === cow.id ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
                    placeholder="Cow name"
                  />
                  <input
                    type="text"
                    value={editBreed}
                    onChange={(e) => setEditBreed(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs border border-[#E2E8E4] rounded-lg"
                    placeholder="Breed"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === cow.id}
                      onClick={() => handleSaveEdit(cow.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B5E3A] text-white text-xs font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2E8E4] text-xs"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-[#1B5E3A] bg-[#EBF5EE] px-2 py-0.5 rounded">
                        {cow.cow_code}
                      </span>
                      <h3 className="text-sm font-bold text-[#0F1F16] mt-1">{cow.name}</h3>
                      <p className="text-xs text-[#4A5D52]">
                        {cow.breed || 'Breed unspecified'}
                        {cow.lactation_number ? ` · Lactation ${cow.lactation_number}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${cow.name}`}
                        onClick={() => {
                          setEditingId(cow.id);
                          setEditName(cow.name);
                          setEditBreed(cow.breed || '');
                        }}
                        className="p-1.5 rounded-lg border border-[#E2E8E4] text-[#4A5D52] hover:text-[#0F1F16]"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Archive ${cow.name}`}
                        disabled={busyId === cow.id}
                        onClick={() => handleArchive(cow.id)}
                        className="p-1.5 rounded-lg border border-[#E2E8E4] text-rose-700 hover:bg-rose-50"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {onSelectCow && (
                    <button
                      type="button"
                      onClick={() => onSelectCow(cow.cow_code)}
                      className="text-xs font-semibold text-[#1B5E3A] hover:underline"
                    >
                      View Diagnostics →
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
