import { Download, Share, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'aarogya_pwa_install_dismissed_v1';

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosPrompt, setIsIosPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    if (isIos) {
      setIsIosPrompt(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsIosPrompt(false);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsInstalled(true);
    }
  };

  if (isInstalled || dismissed || (!deferredPrompt && !isIosPrompt)) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-label="Install AAROGYA"
      className="fixed bottom-24 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-sm z-40 liquid-glass-elevated rounded-3xl p-4 space-y-3 liquid-morph"
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-2xl bg-white/90 p-1.5 flex items-center justify-center shrink-0 shadow-xs">
          <BrandLogo variant="icon" theme="light" size="md" className="w-full h-full" alt="AAROGYA" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#0E4937] leading-tight">AAROGYA</p>
          <p className="text-xs font-semibold text-[#0E4937]/90 mt-0.5">
            Your herd&apos;s health, always within reach.
          </p>
          <p className="text-[11px] text-[#0E4937]/75 mt-1 leading-snug">
            {deferredPrompt
              ? 'Install AAROGYA on your home screen for quick, one-tap farm access.'
              : 'Tap Share, choose Add to Home Screen, then confirm Add.'}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close install invitation"
          onClick={handleDismiss}
          className="p-1 rounded-lg text-[#0E4937]/60 hover:text-[#0E4937] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isIosPrompt && !deferredPrompt && (
        <div className="liquid-glass-aqua rounded-2xl px-3 py-2 text-[11px] text-[#0E4937] flex items-center gap-2">
          <Share className="w-3.5 h-3.5 shrink-0" />
          <span>1. Tap Share · 2. Add to Home Screen · 3. Confirm Add</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDismiss}
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-[#0E4937]/80 hover:bg-white/60 cursor-pointer"
        >
          Maybe Later
        </button>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="px-4 py-2 rounded-xl bg-[#0E4937] hover:bg-[#006B50] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
        )}
      </div>
    </div>
  );
};
