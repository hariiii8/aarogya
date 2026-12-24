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
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(0);
      return;
    }

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const y = window.scrollY || 0;
        const next = Math.min(1, Math.max(0, y / 160));
        setProgress(next);
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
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
      {/* A & B: SINGLE PERSISTENT CONTINUOUSLY COLLAPSING LIQUID GLASS HEADER */}
      <div
        id="dashboard-collapsing-header-wrapper"
        className="sticky top-3 z-30"
        style={{
          paddingLeft: `${Math.round(progress * 12)}px`,
          paddingRight: `${Math.round(progress * 12)}px`,
        }}
      >
        <section
          id="dashboard-liquid-glass-header"
          aria-label="Dashboard Header"
          style={{
            borderRadius: `${Math.round(32 + progress * 16)}px`,
            padding: `${Math.round(20 - progress * 10)}px ${Math.round(22 - progress * 6)}px`,
          }}
          className="w-full bg-gradient-to-br from-[#E4EBDD]/82 via-[#DCECE8]/68 to-[#E8DCC5]/58 backdrop-blur-2xl border border-white/80 shadow-[0_14px_40px_rgba(14,73,55,0.12),inset_0_1.5px_2px_rgba(255,255,255,0.9)] overflow-hidden"
        >
          {/* TOP ROW: AAROGYA Logo, Notification Icon, Profile Avatar */}
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="horizontal" theme="light" size="sm" alt="AAROGYA" />

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                id="dashboard-header-notifications-btn"
                type="button"
                aria-label="Notifications"
                onClick={onOpenNotifications}
                className="w-10 h-10 rounded-full bg-white/55 hover:bg-white/80 backdrop-blur-md border border-white/80 flex items-center justify-center text-[#594638] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
              </button>

              <button
                id="dashboard-header-profile-btn"
                type="button"
                aria-label="Profile"
                onClick={() => navigateTo('profile')}
                className="w-10 h-10 rounded-full bg-[#EDE3D4]/85 border-2 border-white/90 flex items-center justify-center text-[#594638] font-bold text-sm shadow-xs cursor-pointer overflow-hidden"
              >
                <User className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* EXPANDABLE BODY: Middle Section + 5 Cow Avatars (continuous scroll-linked fade & collapse) */}
          <div
            style={{
              maxHeight: `${Math.round((1 - progress) * 320)}px`,
              opacity: Math.max(0, 1 - progress * 1.35),
              marginTop: `${Math.round((1 - progress) * 16)}px`,
              transform: `translateY(${Math.round(-progress * 12)}px)`,
              pointerEvents: progress > 0.75 ? 'none' : 'auto',
            }}
            className="overflow-hidden"
          >
            {/* MIDDLE SECTION: Greeting + Name + Welcome + Right-Anchored Herd Health Ring */}
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#547568]">
                  Good morning!
                </p>
                <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#594638] tracking-tight break-words">
                  {activeFarmerName}
                </h1>
                <p className="text-sm text-[#594638]/80 mt-0.5">
                  Your herd is calm and ready for today&apos;s check.
                </p>
              </div>

              {/* Circular Liquid Glass HERD HEALTH Indicator (anchored right) */}
              <div
                id="dashboard-herd-health-indicator"
                className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white/45 backdrop-blur-xl border border-white/85 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),0_8px_20px_rgba(14,73,55,0.1)] flex flex-col items-center justify-center relative"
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

            {/* BOTTOM SECTION: 5 Cow Avatars & Names */}
            <div className="mt-4 pt-3 border-t border-white/45 flex items-center justify-between gap-2 overflow-x-auto">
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
                    className="shrink-0 flex flex-col items-center gap-1 p-1.5 rounded-2xl hover:bg-white/35 transition-colors cursor-pointer"
                  >
                    <img
                      src={cow.photoUrl}
                      alt={cow.name}
                      className={`w-12 h-12 rounded-full object-cover ring-2 ${ringColor}`}
                    />
                    <span className="text-[11px] font-bold text-[#594638] max-w-[60px] truncate">
                      {cow.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* D: MY HERD PREVIEW (Subtly Tinted Pearl/Sage Liquid Glass) */}
      <section
        aria-label="My Herd Preview"
        className="rounded-[28px] bg-[#F7F5EF]/45 backdrop-blur-xl border border-white/75 shadow-[0_8px_28px_rgba(89,70,56,0.06),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 sm:p-5"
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
                className="shrink-0 flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-white/45 transition-colors cursor-pointer"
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

      {/* E: EXPLORE AAROGYA — ASYMMETRICAL BENTO DIRECTORY (Subtly Tinted Liquid Glass) */}
      <section aria-label="Explore AAROGYA" className="space-y-3">
        <h2 className="text-lg font-display font-extrabold text-[#594638] px-1">
          Explore AAROGYA
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* My Cows: extremely subtle sage tint */}
          <button
            id="bento-my-cows"
            type="button"
            onClick={() => navigateTo('my_cows')}
            className="col-span-2 row-span-2 rounded-[28px] bg-[#E4EBDD]/32 hover:bg-[#E4EBDD]/48 backdrop-blur-xl border border-white/75 shadow-[0_8px_28px_rgba(89,70,56,0.06),inset_0_1px_1px_rgba(255,255,255,0.85)] p-5 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[150px]"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/55 flex items-center justify-center text-[#0E4937]">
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

          {/* Herd Analytics: soft champagne tint */}
          <button
            id="bento-herd-analytics"
            type="button"
            onClick={() => navigateTo('herd')}
            className="rounded-[24px] bg-[#E8DCC5]/32 hover:bg-[#E8DCC5]/48 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#0E4937]">
              <BarChart3 className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Herd Analytics</p>
          </button>

          {/* Veterinary Assistance: faint warm ivory/peach tint */}
          <button
            id="bento-vet-assistance"
            type="button"
            onClick={() => navigateTo('veterinarian')}
            className="rounded-[24px] bg-[#F2D9CC]/32 hover:bg-[#F2D9CC]/48 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#594638]">
              <Stethoscope className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Veterinary Assistance</p>
          </button>

          {/* Device Management: subtle pale aqua tint */}
          <button
            id="bento-device-management"
            type="button"
            onClick={() => navigateTo('profile')}
            className="rounded-[24px] bg-[#DCECE8]/35 hover:bg-[#DCECE8]/52 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#594638]">
              <Cpu className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Device Management</p>
          </button>

          {/* Live Sensor Monitoring: faint sage/aqua tint */}
          <button
            id="bento-live-sensors"
            type="button"
            onClick={() => navigateTo('my_cows')}
            className="rounded-[24px] bg-[#DCECE8]/30 hover:bg-[#DCECE8]/45 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#0E4937]">
              <Radio className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Live Sensor Monitoring</p>
          </button>

          {/* Health Alerts: subtle warm peach tint */}
          <button
            id="bento-health-alerts"
            type="button"
            onClick={onOpenNotifications}
            className="rounded-[24px] bg-[#F2D9CC]/30 hover:bg-[#F2D9CC]/45 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#594638]">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Health Alerts</p>
          </button>

          {/* Cow Health History: light champagne tint */}
          <button
            id="bento-health-history"
            type="button"
            onClick={() => onOpenCowDiagnostic(COWS_DATA[0]?.id || 'COW-01')}
            className="rounded-[24px] bg-[#EDE3D4]/38 hover:bg-[#EDE3D4]/55 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex flex-col justify-between text-left transition-all cursor-pointer min-h-[100px]"
          >
            <div className="w-9 h-9 rounded-xl bg-white/55 flex items-center justify-center text-[#594638]">
              <History className="w-4 h-4" />
            </div>
            <p className="text-sm font-bold text-[#594638] mt-3">Cow Health History</p>
          </button>

          {/* Profile & Settings: restrained pearl/sage tint */}
          <button
            id="bento-profile-settings"
            type="button"
            onClick={() => navigateTo('profile')}
            className="col-span-2 rounded-[24px] bg-[#F7F5EF]/45 hover:bg-[#E4EBDD]/40 backdrop-blur-xl border border-white/75 shadow-[0_6px_22px_rgba(89,70,56,0.05),inset_0_1px_1px_rgba(255,255,255,0.85)] p-4 flex items-center justify-between text-left transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/60 flex items-center justify-center text-[#594638]">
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
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F7F5EF]/55 hover:bg-[#E4EBDD]/55 backdrop-blur-xl border border-white/75 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <PhoneCall className="w-4 h-4 text-[#0E4937]" />
            <span>Call Vet</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenAskAi()}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F7F5EF]/55 hover:bg-[#DCECE8]/55 backdrop-blur-xl border border-white/75 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <Bot className="w-4 h-4 text-[#0E4937]" />
            <span>Ask AI</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F7F5EF]/55 hover:bg-[#F2D9CC]/55 backdrop-blur-xl border border-white/75 text-sm font-bold text-[#594638] cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#594638]" />
            <span>Alerts</span>
          </button>
        </div>
      </section>
    </div>
  );
};
