import { ArrowRight } from 'lucide-react';
import React from 'react';
import heroCowImg from '../assets/images/indian_dairy_cow_1789880270186.jpg';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageCode } from '../types';

interface WelcomePageProps {
  currentLang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  onGetStarted: () => void;
}

const WELCOME_COPY: Record<
  LanguageCode,
  {
    tagline: string;
    getStarted: string;
  }
> = {
  en: {
    tagline: 'Nurturing healthier herds, naturally.',
    getStarted: 'Get Started',
  },
  hi: {
    tagline: 'स्वस्थ पशुधन की प्राकृतिक देखभाल।',
    getStarted: 'शुरू करें',
  },
  pa: {
    tagline: 'ਸਿਹਤਮੰਦ ਪਸ਼ੂਆਂ ਦੀ ਕੁਦਰਤੀ ਦੇਖਭਾਲ।',
    getStarted: 'ਸ਼ੁਰੂ ਕਰੋ',
  },
  ta: {
    tagline: 'ஆரோக்கியமான மாடுகளின் இயற்கை பராமரிப்பு.',
    getStarted: 'தொடங்கவும்',
  },
};

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'ta', label: 'தமிழ்' },
];

export const WelcomePage: React.FC<WelcomePageProps> = ({
  currentLang,
  onSelectLang,
  onGetStarted,
}) => {
  const c = WELCOME_COPY[currentLang] || WELCOME_COPY.en;

  return (
    <div
      id="welcome-landing-page"
      className="h-[100dvh] w-full overflow-hidden text-[#594638] flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:py-8 relative select-none"
    >
      {/* Full-Screen Immersive Farm & Cow Background Photograph */}
      <img
        src={heroCowImg}
        alt="Healthy dairy cow in natural daylight"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02]"
      />

      {/* Soft Warm Ivory & Sage Gradient Overlay for Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#FFFAF2]/80 via-[#F7F5EF]/68 to-[#E4EBDD]/82 backdrop-blur-[2px]"
      />

      {/* Top-Right Compact Language Selector */}
      <div className="relative z-10 max-w-5xl w-full mx-auto flex justify-end">
        <div className="flex items-center gap-1 bg-[#FFFAF2]/65 backdrop-blur-xl p-1 rounded-full border border-white/80 shadow-[0_6px_20px_rgba(89,70,56,0.1)]">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onSelectLang(l.code)}
              className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                currentLang === l.code
                  ? 'bg-[#0E4937] text-white shadow-xs'
                  : 'text-[#594638] hover:bg-white/70'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Centre: Large Prominent AAROGYA Logo + Tagline + Liquid Glass Get Started */}
      <main className="relative z-10 max-w-xl w-full mx-auto flex flex-col items-center text-center gap-5 sm:gap-6 my-auto">
        <div className="px-7 py-5 rounded-[32px] bg-[#FFFAF2]/70 backdrop-blur-xl border border-white/85 shadow-[0_16px_44px_rgba(89,70,56,0.14),inset_0_1.5px_1px_rgba(255,255,255,0.95)]">
          <BrandLogo
            variant="horizontal"
            theme="light"
            size="lg"
            className="scale-110 sm:scale-125"
            alt="AAROGYA"
          />
        </div>

        <h1 className="text-2xl sm:text-4xl font-display font-extrabold text-[#594638] tracking-tight leading-snug max-w-md drop-shadow-[0_1px_8px_rgba(255,250,242,0.9)]">
          {c.tagline}
        </h1>

        <button
          id="welcome-get-started-btn"
          type="button"
          onClick={onGetStarted}
          className="liquid-glass-btn-primary inline-flex items-center justify-center gap-2.5 px-9 py-4 rounded-full text-[#0E4937] font-bold text-base sm:text-lg cursor-pointer"
        >
          <span>{c.getStarted}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </main>

      <div className="h-2" aria-hidden="true" />
    </div>
  );
};
