import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bot,
  ChevronRight,
  Cpu,
  History,
  PhoneCall,
  Radio,
  Settings,
  Stethoscope,
  User,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { COWS_DATA, FARMER_PROFILE } from '../data/mockData';
import { FarmSetupData, LanguageCode } from '../types';

interface Screen3HomeProps {
  dataMode?: 'live' | 'demo';
  onDataModeChange?: (mode: 'live' | 'demo') => void;
  farmerName?: string;
  farmSetup?: FarmSetupData;
  currentLang: LanguageCode;
  onOpenCowDiagnostic: (cowId: string) => void;
  onOpenAskAi: (initialPrompt?: string) => void;
  onOpenNotifications: () => void;
  onCallVet: () => void;
  onShowSnackbar: (msg: string) => void;
  onOpenSmsAlert?: () => void;
  onOpenSetupWizard?: () => void;
  onNavigateTab?: (tab: 'home' | 'my_cows' | 'herd' | 'veterinarian' | 'profile') => void;
}

export const Screen3Home: React.FC<Screen3HomeProps> = ({
  dataMode = 'demo',
  farmerName = FARMER_PROFILE.name || 'Farmer',
  farmSetup,
  onOpenCowDiagnostic,
  onOpenAskAi,
  onOpenNotifications,
  onCallVet,
  onShowSnackbar,
  onNavigateTab,
}) => {
  const activeFarmerName = farmSetup?.farmerName?.trim() || farmerName || 'Farmer';
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setScrollProgress(0);
      return;
    }

    const handleScroll = () => {
      const y = window.scrollY || 0;
      const progress = Math.min(1, Math.max(0, y / 120));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const herdHealthPercent = useMemo(() => {
    if (dataMode === 'live') {
      return 92;
    }
    if (!COWS_DATA.length) return 0;
    const avgRisk =
      COWS_DATA.reduce((sum, c) => sum + (c.riskPercentage || 0), 0) / COWS_DATA.length;
    return Math.max(0, Math.min(100, Math.round(100 - avgRisk)));
  }, [dataMode]);

  const previewCows = useMemo(() => COWS_DATA.slice(0, 5), []);

  const isCollapsed = scrollProgress > 0.55;

  const navigateTo = (
    tab: 'home' | 'my_cows' | 'herd' | 'veterinarian' | 'profile',
    fallbackMsg?: string
  ) => {
    if (onNavigateTab) {
      onNavigateTab(tab);
      return;
    }
    const tabBtn = document.getElementById(`tab-button-${tab}`);
    if (tabBtn) {
      tabBtn.click();
      return;
    }
    if (fallbackMsg) onShowSnackbar(fallbackMsg);
  };

  return (
    <div id="screen-3-home" className="space-y-6 pb-28">
      {/* A & B: EXPANDING + COLLAPSING LIQUID GLASS HEADER (OPTION B) */}
      <div
        id="dashboard-collapsing-header-wrapper"
        className="sticky top-[68px] sm:top-[82px] z-30 transition-all duration-300 ease-out motion-reduce:transition-none"
        style={{
          paddingLeft: `${scrollProgress * 10}px`,
          paddingRight: `${scrollProgress * 10}px`,
        }}
      >
        <section
          id="dashboard-liquid-glass-header"
          aria-label="Dashboard Header"
          className={`w-full bg-[#E4EBDD]/72 backdrop-blur-2xl border border-white/80 shadow-[0_14px_40px_rgba(14,73,55,0.12),inset_0_1.5px_2px_rgba(255,255,255,0.9)] transition-all duration-300 ease-out motion-reduce:transition-none overflow-hidden ${
            isCollapsed ? 'rounded-full px-4 py-2.5' : 'rounded-[32px] p-5 sm:p-6'
          }`}
        >
          {/* Top Row: AAROGYA Logo/Wordmark, Notification Icon, Profile Avatar */}
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="horizontal" theme="light" size="sm" alt="AAROGYA" />

            <div className="flex items-center gap-2.5">
              <button
                id="dashboard-header-notifications-btn"
                type="button"
                aria-label="Notifications"
                onClick={onOpenNotifications}
                className="w-10 h-10 rounded-full bg-white/55 hover:bg-white/80 backdrop-blur-md border border-white/75 flex items-center justify-center text-[#594638] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
              </button>

              <button
                id="dashboard-header-profile-btn"
                type="button"
                aria-label="Profile"
                onClick={() => navigateTo('profile')}
                className="w-10 h-10 rounded-full bg-[#EDE3D4] border-2 border-white/90 flex items-center justify-center text-[#594638] font-bold text-sm shadow-xs cursor-pointer overflow-hidden"
              >
                <User className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Expanded Content: Profile Greeting + Circular HERD HEALTH Indicator */}
          <div
            className="grid transition-all duration-300 ease-out motion-reduce:transition-none"
            style={{
              gridTemplateRows: isCollapsed ? '0fr' : '1fr',
              opacity: Math.max(0, 1 - scrollProgress * 1.8),
              marginTop: isCollapsed ? '0px' : '18px',
            }}
          >
            <div className="overflow-hidden">
              <div className="flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#547568]">
                    Good morning!
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#594638] tracking-tight truncate">
                    {activeFarmerName}
                  </h1>
                  <p className="text-sm text-[#594638]/80 mt-0.5">
                    Your herd is calm and ready for today&apos;s check.
                  </p>
                </div>

                {/* Circular Liquid Glass HERD HEALTH Indicator */}
                <div
                  id="dashboard-herd-health-indicator"
                  className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/45 backdrop-blur-xl border border-white/80 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),0_8px_20px_rgba(14,73,55,0.1)] flex flex-col items-center justify-center relative"
                >
                  <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="rgba(84,117,104,0.18)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="#0E4937"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={264}
                      strokeDashoffset={264 - (264 * herdHealthPercent) / 100}
                    />
                  </svg>
                  <span className="text-xl sm:text-2xl font-display font-extrabold text-[#0E4937] leading-none">
                    {herdHealthPercent}%
                  </span>
                  <span className="text-[9px] font-bold tracking-wider uppercase text-[#594638]/75 mt-1">
                    HERD HEALTH
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* D: MY HERD PREVIEW (Colourless Liquid Glass) */}
      <section
        aria-label="My Herd Preview"
        className="rounded-[28px] bg-white/25 backdrop-blur-xl border border-white/60 shadow-[0_8px_28px_rgba(89,70,56,0.06),inset_0_1px_1px_rgba(255,255,255,0.75)] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-display font-extrabold text-[#594638]">My Herd</h2>
          <button
            id="dashboard-view-all-cows-btn"
            type="button"
            onClick={() => navigateTo('my_cows')}
            className="inline-flex items-center gap-1 text-sm font-bold text-[#0E4937] hover:underline cursor-pointer"
          >
            <span>View All</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {previewCows.map((cow) => {
            const ringColor =
              cow.riskLevel === 'High'
                ? 'ring-[#D9826C]'
                : cow.riskLevel === 'Moderate'
                ? 'ring-[#C8A76B]'
                : 'ring-[#547568]';
            return (
              <button
                key={cow.id}
                type="button"
                onClick={() => onOpenCowDiagnostic(cow.id)}
                className="shrink-0 flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-white/35 transition-colors cursor-pointer"
              >
                <img
                  src={cow.photoUrl}
                  alt={cow.name}
                  className={`w-14 h-14 rounded-full object-cover ring-2 ${ringColor}`}
                />
                <span className="text-xs font-bold text-[#594638] max-w-[64px] truncate">
                  {cow.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* E: EXPLORE AAROGYA — ASYMMETRICAL BENTO DIRECTORY (Colourless Liquid Glass) */}
      <section aria-label="Explore AAROGYA" className="space-y-3">
        <h2 className="text-lg font-display font-extrabold text-[#594638] px-1">
          Explore AAROGYA
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Large Featured Tile: My Cows */}
          <button
            id="bento-my-cows"
            type="button"
            onClick={() => navigateTo('my_cows')}
            className="col-span-2 row-span-2 rounded-[28px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 shadow-[0_8px_28px_rgba(89,70,56,0.06),inset_0_1px_1px_rgba(255,255,255,0.75)] p-5 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[150px]"
          >
            <div className="w-11 h-11 rounded-2xl bg-[#E4EBDD]/70 flex items-center justify-center text-[#0E4937]">
              <Activity className="w-5 h-5" />
            </div>
            <div className="flex items-end justify-between gap-2 mt-4">
              <div>
                <p className="text-lg font-display font-extrabold text-[#594638]">My Cows</p>
                <p className="text-xs text-[#594638]/75">Herd directory &amp; profiles</p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#547568] shrink-0" />
            </div>
          </button>

          {/* Herd Analytics */}
          <button
            id="bento-herd-analytics"
            type="button"
            onClick={() => navigateTo('herd')}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#DCECE8]/70 flex items-center justify-center text-[#0E4937]">
              <BarChart3 className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Herd Analytics</p>
          </button>

          {/* Veterinary Assistance */}
          <button
            id="bento-vet-assistance"
            type="button"
            onClick={() => navigateTo('veterinarian')}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#F2D9CC]/70 flex items-center justify-center text-[#594638]">
              <Stethoscope className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Veterinary Assistance</p>
          </button>

          {/* Device Management */}
          <button
            id="bento-device-management"
            type="button"
            onClick={() => navigateTo('profile')}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E8DCC5]/70 flex items-center justify-center text-[#594638]">
              <Cpu className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Device Management</p>
          </button>

          {/* Live Sensor Monitoring */}
          <button
            id="bento-live-sensors"
            type="button"
            onClick={() => navigateTo('my_cows')}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#DCECE8]/70 flex items-center justify-center text-[#0E4937]">
              <Radio className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Live Sensor Monitoring</p>
          </button>

          {/* Health Alerts */}
          <button
            id="bento-health-alerts"
            type="button"
            onClick={onOpenNotifications}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#F2D9CC]/70 flex items-center justify-center text-[#594638]">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Health Alerts</p>
          </button>

          {/* Cow Health History */}
          <button
            id="bento-health-history"
            type="button"
            onClick={() => onOpenCowDiagnostic(COWS_DATA[0]?.id || 'COW-01')}
            className="rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#EDE3D4]/80 flex items-center justify-center text-[#594638]">
              <History className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Cow Health History</p>
          </button>

          {/* Profile & Settings */}
          <button
            id="bento-profile-settings"
            type="button"
            onClick={() => navigateTo('profile')}
            className="col-span-2 rounded-[24px] bg-white/25 hover:bg-white/35 backdrop-blur-xl border border-white/65 p-4 flex items-center justify-between text-left transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#E8DCC5]/70 flex items-center justify-center text-[#594638]">
                <Settings className="w-4 h-4" />
              </div>
              <p className="text-sm font-bold text-[#594638]">Profile &amp; Settings</p>
            </div>
            <ChevronRight className="w-4 h-4 text-[#A58F7A]" />
          </button>
        </div>
      </section>

      {/* F: QUICK ACCESS */}
      <section aria-label="Quick Access" className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#547568] px-1">
          Quick Access
        </h2>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={onCallVet}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/30 hover:bg-white/45 backdrop-blur-xl border border-white/65 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-[#0E4937]" />
            <span>Call Vet</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAskAi()}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/30 hover:bg-white/45 backdrop-blur-xl border border-white/65 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#0E4937]" />
            <span>Ask AI</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/30 hover:bg-white/45 backdrop-blur-xl border border-white/65 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#594638]" />
            <span>Alerts</span>
          </button>
        </div>
      </section>
    </div>
  );
};
