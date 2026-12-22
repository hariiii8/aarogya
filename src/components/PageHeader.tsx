import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  onBack,
  rightSlot,
}) => {
  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E2E8E4] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="p-1.5 -ml-1.5 rounded-lg text-[#4A5D52] hover:text-[#0F1F16] hover:bg-[#F6F8F6] transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <BrandLogo variant="icon" theme="light" size="sm" className="shrink-0" />
          )}
          <div className="min-w-0">
            <h1 className="text-[17px] font-bold text-[#0F1F16] truncate leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[12px] text-[#4A5D52] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="shrink-0 flex items-center gap-2">{rightSlot}</div>}
      </div>
    </header>
  );
};
