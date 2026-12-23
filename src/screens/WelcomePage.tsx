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
      className="h-[100dvh] w-full overflow-hidden bg-gradient-to-br from-[#FFFAF2] via-[#F7F5EF] to-[#E8DCC5]/55 text-[#594638] flex flex-col justify-between px-5 py-6 sm:px-10 sm:py-8 relative"
    >
      {/* Subtle organic ambient blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#E4EBDD]/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#F2D9CC]/40 blur-3xl"
      />

      {/* Top Bar: AAROGYA Branding + Compact Language Selector */}
      <header className="relative z-10 max-w-4xl w-full mx-auto flex items-center justify-between gap-3">
        <BrandLogo variant="horizontal" theme="light" size="md" alt="AAROGYA" />
        <div className="flex items-center gap-1 bg-white/55 backdrop-blur-md p-1 rounded-full border border-[#E8DCC5]/80 shadow-xs">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onSelectLang(l.code)}
              className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                currentLang === l.code
                  ? 'bg-[#0E4937] text-white'
                  : 'text-[#594638] hover:bg-white/70'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      {/* Center: Organic Curved Cow Photograph + Tagline */}
      <main className="relative z-10 max-w-xl w-full mx-auto flex flex-col items-center text-center gap-6 my-auto">
        <div className="w-60 h-60 sm:w-72 sm:h-72 rounded-[44%_56%_52%_48%/48%_44%_56%_52%] overflow-hidden border-4 border-white/80 shadow-[0_20px_50px_rgba(89,70,56,0.14)] bg-[#EDE3D4]">
          <img
            src={heroCowImg}
            alt="Healthy dairy cow in natural daylight"
            className="w-full h-full object-cover object-center"
          />
        </div>

        <h1 className="text-2xl sm:text-4xl font-display font-extrabold text-[#594638] tracking-tight leading-snug max-w-md">
          {c.tagline}
        </h1>

        <button
          id="welcome-get-started-btn"
          type="button"
          onClick={onGetStarted}
          className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-[#E4EBDD]/75 hover:bg-[#DCECE8]/85 backdrop-blur-xl border border-[#547568]/30 shadow-[0_10px_30px_rgba(14,73,55,0.12),inset_0_1px_1px_rgba(255,255,255,0.85)] text-[#0E4937] font-bold text-base sm:text-lg transition-all active:scale-[0.98] cursor-pointer"
        >
          <span>{c.getStarted}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </main>

      <div className="h-2" aria-hidden="true" />
    </div>
  );
};
