import { BarChart3, Home, PawPrint, Stethoscope, User } from 'lucide-react';
import React from 'react';
import { TRANSLATIONS } from '../data/mockData';
import { BottomTabType, LanguageCode } from '../types';

interface BottomNavigationProps {
  activeTab: BottomTabType;
  onTabChange: (tab: BottomTabType) => void;
  currentLang?: LanguageCode;
  unreadCount?: number;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onTabChange,
  currentLang = 'en',
  unreadCount = 2,
}) => {
  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const tabs: { id: BottomTabType; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string | number | null }[] = [
    { id: 'home', label: t.tabHome || 'Home', icon: Home, badge: null },
    { id: 'my_cows', label: t.tabMyCows || 'My Cows', icon: PawPrint, badge: unreadCount > 0 ? unreadCount : null },
    { id: 'herd', label: t.tabHerd || 'Herd', icon: BarChart3, badge: null },
    { id: 'veterinarian', label: t.tabVeterinarian || 'Vet', icon: Stethoscope, badge: 'ETA' },
    { id: 'profile', label: t.tabProfile || 'Profile', icon: User, badge: null },
  ];

  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === activeTab));

  return (
    <nav
      id="android-bottom-navigation"
      aria-label="Bottom Navigation"
      className="fixed bottom-3 left-3 right-3 z-40 pointer-events-none pb-[env(safe-area-inset-bottom)]"
    >
      <div className="max-w-md mx-auto relative pointer-events-auto h-[68px]">
        {/* Translucent Liquid Glass Floating Bar (warm frosted Pearl/Champagne) */}
        <div className="absolute inset-x-0 bottom-0 h-[62px] rounded-[28px] bg-[#F7F5EF]/92 backdrop-blur-xl border border-white/85 shadow-[0_12px_36px_rgba(14,73,55,0.16),inset_0_1.5px_2px_rgba(255,255,255,0.95)] overflow-hidden">
          {/* Coordinated Concave U-Shaped Notch */}
          <div
            aria-hidden="true"
            style={{ left: `calc(${activeIndex * 20}% + 10% - 32px)` }}
            className="absolute -top-1 w-16 h-7 rounded-b-full bg-[#F7F5EF]/85 border-b border-x border-white/75 shadow-inner transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          />
        </div>

        {/* Coordinated Floating Deep Emerald Active Circle */}
        <div
          aria-hidden="true"
          style={{ left: `calc(${activeIndex * 20}% + 10% - 24px)` }}
          className="absolute -top-3 w-12 h-12 rounded-full bg-[#0E4937] border-2 border-white/85 shadow-lg shadow-[#0E4937]/30 transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none pointer-events-none"
        />

        {/* 5 Fixed-Label Navigation Tabs */}
        <div className="relative z-10 grid grid-cols-5 h-full items-end pb-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`tab-button-${tab.id}`}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className="relative flex flex-col items-center justify-end h-full pb-0.5 cursor-pointer select-none focus:outline-none"
              >
                <div
                  className={`relative flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive ? '-translate-y-[26px] text-white' : 'translate-y-0 text-[#0E4937]/75'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
                  {tab.badge && !isActive && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 bg-rose-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center border border-white">
                      {tab.badge}
                    </span>
                  )}
                </div>

                {/* Stationary Label on Consistent Baseline */}
                <span
                  className={`text-[11px] font-semibold tracking-tight mt-0.5 whitespace-nowrap leading-none ${
                    isActive ? 'text-[#0E4937] font-bold' : 'text-[#0E4937]/70'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
