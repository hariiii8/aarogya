import { Download, Share, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'aarogya_pwa_install_dismissed';

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosPrompt, setIsIosPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    if (isStandalone) return;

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
      sessionStorage.setItem(DISMISS_KEY, '1');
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
    }
  };

  if (dismissed || (!deferredPrompt && !isIosPrompt)) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Install AAROGYA App"
      className="fixed bottom-20 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:max-w-sm z-40 bg-white border border-emerald-900/15 shadow-lg rounded-2xl p-3.5 flex items-center gap-3"
    >
      <BrandLogo variant="icon" theme="light" size="md" className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-[#18352F] truncate">Install AAROGYA</p>
        {deferredPrompt ? (
          <p className="text-[11px] text-slate-600 leading-snug">
            Add AAROGYA to your home screen for quick farm access.
          </p>
        ) : (
          <p className="text-[11px] text-slate-600 leading-snug flex items-center gap-1 flex-wrap">
            Tap <Share className="w-3 h-3 inline text-[#005F46]" /> Share, then &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
      {deferredPrompt && (
        <button
          type="button"
          onClick={handleInstall}
          className="px-3 py-1.5 rounded-xl bg-[#005F46] hover:bg-[#006B50] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss install prompt"
        onClick={handleDismiss}
        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
