import React from 'react';
import { Database, Sparkles, WifiOff } from 'lucide-react';

export type DataSourceType = 'simulated' | 'demo_forecast' | 'live_ai' | 'offline_kb';

interface DataSourceBadgeProps {
  type: DataSourceType;
  className?: string;
}

const CONFIG: Record<DataSourceType, { label: string; bg: string; text: string; border: string; Icon: React.FC<{ className?: string }> }> = {
  simulated: {
    label: 'Simulated Sensor',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    Icon: Database,
  },
  demo_forecast: {
    label: 'Demo Forecast · Not Live ML',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    Icon: Database,
  },
  live_ai: {
    label: 'Live Gemini AI',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    Icon: Sparkles,
  },
  offline_kb: {
    label: 'Offline Vet KB',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    Icon: WifiOff,
  },
};

export const DataSourceBadge: React.FC<DataSourceBadgeProps> = ({ type, className = '' }) => {
  const { label, bg, text, border, Icon } = CONFIG[type];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium tracking-tight ${bg} ${text} ${border} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {label}
    </span>
  );
};
