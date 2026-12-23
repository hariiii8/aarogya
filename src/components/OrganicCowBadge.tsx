import React from 'react';
import { RiskLevel } from '../types';

interface OrganicCowBadgeProps {
  name: string;
  id: string;
  photoUrl: string;
  fallbackUrl: string;
  riskLevel: RiskLevel;
  riskPercentage: number;
  onExpand: (rect: DOMRect) => void;
}

export const OrganicCowBadge: React.FC<OrganicCowBadgeProps> = ({
  name,
  id,
  photoUrl,
  fallbackUrl,
  riskLevel,
  riskPercentage,
  onExpand,
}) => {
  const ringColor =
    riskLevel === 'High' ? '#BE123C' : riskLevel === 'Moderate' ? '#B45309' : '#0E4937';
  const extBg =
    riskLevel === 'High' ? '#FFE4E6' : riskLevel === 'Moderate' ? '#FEF3C7' : '#E4EBDD';

  return (
    <button
      type="button"
      aria-label={`Expand ${name} health summary`}
      onClick={(e) => {
        e.stopPropagation();
        onExpand(e.currentTarget.getBoundingClientRect());
      }}
      className="group flex items-center gap-4 text-left w-full p-2 rounded-[28px] hover:bg-[#FFFAF2]/80 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#C8A76B]"
    >
      {/* Organic Circular Cell with Amoeba Protrusion for Risk Score */}
      <div className="relative w-24 h-20 shrink-0 flex items-center justify-start">
        <svg
          viewBox="0 0 120 96"
          className="w-24 h-20 drop-shadow-sm overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M48,8 C72,6 86,20 88,36 C96,38 112,40 112,50 C112,60 95,62 87,64 C83,80 68,90 46,89 C22,88 8,70 9,48 C10,24 24,10 48,8 Z"
            fill={extBg}
            stroke={ringColor}
            strokeWidth="3.5"
          />
        </svg>

        {/* Circular Cow Portrait */}
        <img
          src={photoUrl || fallbackUrl}
          alt={name}
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src !== fallbackUrl) img.src = fallbackUrl;
          }}
          className="absolute left-[11px] top-[10px] w-[60px] h-[60px] rounded-full object-cover border-2 border-[#FFFAF2] shadow-xs"
        />

        {/* Risk Score Inside Amoeba Protrusion */}
        <span
          style={{ color: ringColor }}
          className="absolute right-[5px] top-1/2 -translate-y-1/2 text-[11px] font-extrabold font-mono leading-none"
        >
          {riskPercentage}%
        </span>
      </div>

      {/* Cow Name & ID */}
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-bold text-[#594638] truncate leading-tight">{name}</h3>
        <p className="text-xs font-mono text-[#A58F7A] mt-0.5">{id}</p>
      </div>
    </button>
  );
};
