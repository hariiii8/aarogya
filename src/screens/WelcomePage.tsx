import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  HeartPulse,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import heroCowImg from '../assets/images/indian_dairy_cow_1789880270186.jpg';
import featureCowImg from '../assets/images/beautiful_dairy_cows_1790002222392.jpg';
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
    navHome: string;
    navAbout: string;
    navFeatures: string;
    navLogin: string;
    heroTitle: string;
    heroSubtitle: string;
    getStarted: string;
    learnMore: string;
    reassurance: string;
    featuresTitle: string;
    f1Title: string;
    f1Desc: string;
    f2Title: string;
    f2Desc: string;
    f3Title: string;
    f3Desc: string;
    f4Title: string;
    f4Desc: string;
    howTitle: string;
    s1Title: string;
    s1Desc: string;
    s2Title: string;
    s2Desc: string;
    s3Title: string;
    s3Desc: string;
    ctaTitle: string;
    ctaDesc: string;
    footerDesc: string;
    copyright: string;
  }
> = {
  en: {
    navHome: 'Home',
    navAbout: 'About',
    navFeatures: 'Features',
    navLogin: 'Login',
    heroTitle: 'Healthy Cows. Happier Farms.',
    heroSubtitle:
      'Take better care of your cows with simple health monitoring, timely warnings and helpful guidance — all in one place.',
    getStarted: 'Get Started',
    learnMore: 'Learn More',
    reassurance: 'Simple to use. Made for dairy farmers.',
    featuresTitle: 'How AAROGYA Helps Your Farm',
    f1Title: 'Monitor Your Cows',
    f1Desc: 'Keep track of your cows and their health information.',
    f2Title: 'Get Timely Warnings',
    f2Desc: 'Know when a cow may need extra attention.',
    f3Title: 'Keep Farm Records',
    f3Desc: "View your cows' past health information in one place.",
    f4Title: 'Get Helpful Guidance',
    f4Desc: 'Find simple guidance when you have questions about your cows.',
    howTitle: 'How It Works',
    s1Title: '1. Add Your Cows',
    s1Desc: 'Register the cows on your farm.',
    s2Title: '2. Connect Your Device',
    s2Desc: 'Connect your monitoring device when available.',
    s3Title: '3. Check Their Health',
    s3Desc: 'View available readings and warnings.',
    ctaTitle: 'Give Your Cows Better Care',
    ctaDesc: "Start keeping track of your farm's cow health in one simple place.",
    footerDesc: 'Simple cow-health monitoring made for dairy farmers.',
    copyright: '© 2026 AAROGYA. All rights reserved.',
  },
  hi: {
    navHome: 'होम',
    navAbout: 'जानकारी',
    navFeatures: 'सुविधाएँ',
    navLogin: 'लॉगिन',
    heroTitle: 'स्वस्थ गायें, खुशहाल डेयरी।',
    heroSubtitle:
      'आसान स्वास्थ्य जांच, समय पर चेतावनी और सही सलाह के साथ अपनी गायों की बेहतर देखभाल करें — सब कुछ एक ही जगह।',
    getStarted: 'शुरू करें',
    learnMore: 'और जानें',
    reassurance: 'उपयोग में आसान। डेयरी किसानों के लिए बनाया गया।',
    featuresTitle: 'आरोग्य आपके फ़ार्म की कैसे मदद करता है',
    f1Title: 'गायों की देखभाल करें',
    f1Desc: 'अपनी गायों और उनके स्वास्थ्य की जानकारी एक साथ रखें।',
    f2Title: 'समय पर चेतावनी पाएं',
    f2Desc: 'जानें कि कब किसी गाय को अतिरिक्त ध्यान देने की ज़रूरत है।',
    f3Title: 'फ़ार्म रिकॉर्ड रखें',
    f3Desc: 'अपनी गायों के पुराने स्वास्थ्य रिकॉर्ड एक जगह देखें।',
    f4Title: 'सही सलाह पाएं',
    f4Desc: 'गायों से जुड़े सवालों के लिए आसान मार्गदर्शन पाएं।',
    howTitle: 'यह कैसे काम करता है',
    s1Title: '1. अपनी गायें जोड़ें',
    s1Desc: 'अपने फ़ार्म की गायों को दर्ज करें।',
    s2Title: '2. डिवाइस जोड़ें',
    s2Desc: 'उपलब्ध होने पर अपना मॉनिटरिंग डिवाइस जोड़ें।',
    s3Title: '3. स्वास्थ्य जांचें',
    s3Desc: 'उपलब्ध रीडिंग और चेतावनियाँ देखें।',
    ctaTitle: 'अपनी गायों को बेहतर देखभाल दें',
    ctaDesc: 'एक आसान जगह पर अपने फ़ार्म की गायों के स्वास्थ्य का ध्यान रखना शुरू करें।',
    footerDesc: 'डेयरी किसानों के लिए आसान गाय स्वास्थ्य निगरानी।',
    copyright: '© 2026 AAROGYA. सर्वाधिकार सुरक्षित।',
  },
  pa: {
    navHome: 'ਹੋਮ',
    navAbout: 'ਬਾਰੇ',
    navFeatures: 'ਸਹੂਲਤਾਂ',
    navLogin: 'ਲਾਗਇਨ',
    heroTitle: 'ਤੰਦਰੁਸਤ ਗਾਵਾਂ, ਖੁਸ਼ਹਾਲ ਡੇਅਰੀ।',
    heroSubtitle:
      'ਸੌਖੀ ਸਿਹਤ ਜਾਂਚ, ਸਮੇਂ ਸਿਰ ਚੇਤਾਵਨੀ ਅਤੇ ਮਦਦਗਾਰ ਸਲਾਹ ਨਾਲ ਆਪਣੀਆਂ ਗਾਵਾਂ ਦੀ ਬਿਹਤਰ ਸੰਭਾਲ ਕਰੋ — ਸਭ ਕੁਝ ਇੱਕੋ ਥਾਂ।',
    getStarted: 'ਸ਼ੁਰੂ ਕਰੋ',
    learnMore: 'ਹੋਰ ਜਾਣੋ',
    reassurance: 'ਵਰਤਣ ਵਿੱਚ ਸੌਖਾ। ਡੇਅਰੀ ਕਿਸਾਨਾਂ ਲਈ ਬਣਾਇਆ ਗਿਆ।',
    featuresTitle: 'ਆਰੋਗਿਆ ਤੁਹਾਡੇ ਫਾਰਮ ਦੀ ਕਿਵੇਂ ਮਦਦ ਕਰਦਾ ਹੈ',
    f1Title: 'ਗਾਵਾਂ ਦੀ ਨਿਗਰਾਨੀ ਕਰੋ',
    f1Desc: 'ਆਪਣੀਆਂ ਗਾਵਾਂ ਅਤੇ ਉਨ੍ਹਾਂ ਦੀ ਸਿਹਤ ਦੀ ਜਾਣਕਾਰੀ ਸੰਭਾਲੋ।',
    f2Title: 'ਸਮੇਂ ਸਿਰ ਚੇਤਾਵਨੀ ਪਾਓ',
    f2Desc: 'ਜਾਣੋ ਕਿ ਕਦੋਂ ਕਿਸੇ ਗਾਂ ਨੂੰ ਵਾਧੂ ਧਿਆਨ ਦੀ ਲੋੜ ਹੈ।',
    f3Title: 'ਫਾਰਮ ਰਿਕਾਰਡ ਰੱਖੋ',
    f3Desc: 'ਆਪਣੀਆਂ ਗਾਵਾਂ ਦੇ ਪੁਰਾਣੇ ਸਿਹਤ ਰਿਕਾਰਡ ਇੱਕ ਥਾਂ ਵੇਖੋ।',
    f4Title: 'ਮਦਦਗਾਰ ਸਲਾਹ ਪਾਓ',
    f4Desc: 'ਗਾਵਾਂ ਬਾਰੇ ਸਵਾਲਾਂ ਲਈ ਸੌਖੀ ਸਲਾਹ ਪਾਓ।',
    howTitle: 'ਇਹ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ',
    s1Title: '1. ਆਪਣੀਆਂ ਗਾਵਾਂ ਜੋੜੋ',
    s1Desc: 'ਆਪਣੇ ਫਾਰਮ ਦੀਆਂ ਗਾਵਾਂ ਦਰਜ ਕਰੋ।',
    s2Title: '2. ਡਿਵਾਈਸ ਜੋੜੋ',
    s2Desc: 'ਉਪਲਬਧ ਹੋਣ ਤੇ ਆਪਣਾ ਮਾਨੀਟਰਿੰਗ ਡਿਵਾਈਸ ਜੋੜੋ।',
    s3Title: '3. ਸਿਹਤ ਵੇਖੋ',
    s3Desc: 'ਉਪਲਬਧ ਰੀਡਿੰਗ ਅਤੇ ਚੇਤਾਵਨੀਆਂ ਵੇਖੋ।',
    ctaTitle: 'ਆਪਣੀਆਂ ਗਾਵਾਂ ਦੀ ਬਿਹਤਰ ਸੰਭਾਲ ਕਰੋ',
    ctaDesc: 'ਇੱਕ ਸੌਖੀ ਥਾਂ ਤੇ ਆਪਣੇ ਫਾਰਮ ਦੀਆਂ ਗਾਵਾਂ ਦੀ ਸਿਹਤ ਦਾ ਧਿਆਨ ਰੱਖਣਾ ਸ਼ੁਰੂ ਕਰੋ।',
    footerDesc: 'ਡੇਅਰੀ ਕਿਸਾਨਾਂ ਲਈ ਸੌਖੀ ਗਾਂ ਸਿਹਤ ਨਿਗਰਾਨੀ।',
    copyright: '© 2026 AAROGYA. ਸਾਰੇ ਹੱਕ ਰਾਖਵੇਂ ਹਨ।',
  },
  ta: {
    navHome: 'முகப்பு',
    navAbout: 'பற்றி',
    navFeatures: 'வசதிகள்',
    navLogin: 'உள்நுழைக',
    heroTitle: 'ஆரோக்கியமான பசுக்கள். மகிழ்ச்சியான பண்ணைகள்.',
    heroSubtitle:
      'எளிய உடல்நலக் கண்காணிப்பு, சரியான நேர எச்சரிக்கைகள் மற்றும் பயனுள்ள வழிகாட்டுதலுடன் உங்கள் பசுக்களை சிறப்பாகப் பராமரியுங்கள்.',
    getStarted: 'தொடங்குங்கள்',
    learnMore: 'மேலும் அறிய',
    reassurance: 'பயன்படுத்த எளிதானது. பால் பண்ணையாளர்களுக்காக உருவாக்கப்பட்டது.',
    featuresTitle: 'ஆரோக்யா உங்கள் பண்ணைக்கு எவ்வாறு உதவுகிறது',
    f1Title: 'பசுக்களைக் கண்காணிக்கவும்',
    f1Desc: 'உங்கள் பசுக்கள் மற்றும் அவற்றின் உடல்நலத் தகவல்களைப் பதிவு செய்யுங்கள்.',
    f2Title: 'சரியான நேர எச்சரிக்கைகள்',
    f2Desc: 'ஒரு பசுவிற்கு கூடுதல் கவனம் தேவைப்படும்போது உடனே அறிந்து கொள்ளுங்கள்.',
    f3Title: 'பண்ணைப் பதிவுகளை வைத்திருங்கள்',
    f3Desc: 'உங்கள் பசுக்களின் கடந்தகால உடல்நலத் தகவல்களை ஒரே இடத்தில் பாருங்கள்.',
    f4Title: 'பயனுள்ள வழிகாட்டுதல்',
    f4Desc: 'உங்கள் பசுக்கள் குறித்த சந்தேகங்களுக்கு எளிய வழிகாட்டுதலைப் பெறுங்கள்.',
    howTitle: 'இது எப்படி வேலை செய்கிறது',
    s1Title: '1. உங்கள் பசுக்களைச் சேர்க்கவும்',
    s1Desc: 'உங்கள் பண்ணையில் உள்ள பசுக்களைப் பதிவு செய்யுங்கள்.',
    s2Title: '2. கருவியை இணைக்கவும்',
    s2Desc: 'கருவி இருக்கும்போது உங்கள் கண்காணிப்புக் கருவியை இணைக்கவும்.',
    s3Title: '3. உடல்நலத்தைச் சரிபார்க்கவும்',
    s3Desc: 'கிடைக்கும் அளவீடுகள் மற்றும் எச்சரிக்கைகளைப் பாருங்கள்.',
    ctaTitle: 'உங்கள் பசுக்களுக்கு சிறந்த பராமரிப்பு அளியுங்கள்',
    ctaDesc: 'உங்கள் பண்ணைப் பசுக்களின் உடல்நலத்தை ஒரே எளிய இடத்தில் கண்காணிக்கத் தொடங்குங்கள்.',
    footerDesc: 'பால் பண்ணையாளர்களுக்கான எளிய பசு நலக் கண்காணிப்பு.',
    copyright: '© 2026 AAROGYA. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',
  },
};

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हि' },
  { code: 'pa', label: 'ਪੰ' },
  { code: 'ta', label: 'த' },
];

export const WelcomePage: React.FC<WelcomePageProps> = ({
  currentLang,
  onSelectLang,
  onGetStarted,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const c = WELCOME_COPY[currentLang] || WELCOME_COPY.en;

  return (
    <div id="welcome-landing-page" className="min-h-screen bg-[#FFFAF2] text-[#594638] flex flex-col scroll-smooth">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#FFFAF2]/90 backdrop-blur-lg border-b border-[#E8DCC5]/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center shrink-0">
            <BrandLogo variant="horizontal" theme="light" size="md" alt="AAROGYA" />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#594638]">
            <a href="#home" className="hover:text-[#0E4937] transition-colors">{c.navHome}</a>
            <a href="#about" className="hover:text-[#0E4937] transition-colors">{c.navAbout}</a>
            <a href="#features" className="hover:text-[#0E4937] transition-colors">{c.navFeatures}</a>
            <div className="flex items-center gap-1 bg-[#E8DCC5]/60 p-1 rounded-xl border border-[#C8A76B]/30">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    currentLang === l.code
                      ? 'bg-[#0E4937] text-white shadow-xs'
                      : 'text-[#594638] hover:bg-white/80'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="px-5 py-2 rounded-full bg-[#0E4937] hover:bg-[#0B3A2C] active:scale-[0.98] text-white text-sm font-bold transition-all shadow-xs cursor-pointer"
            >
              {c.navLogin}
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-[#18352F] hover:bg-[#DDF3E9]/60 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#005F46]/10 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-semibold">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">{c.navHome}</a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">{c.navAbout}</a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">{c.navFeatures}</a>
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onSelectLang(l.code)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                    currentLang === l.code
                      ? 'bg-[#005F46] text-white'
                      : 'bg-[#DDF3E9]/60 text-[#18352F]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="w-full py-2.5 rounded-xl bg-[#005F46] text-white text-sm font-bold cursor-pointer"
            >
              {c.navLogin}
            </button>
          </div>
        )}
      </header>

      {/* Immersive Full-Bleed Photographic Hero with Warm Ivory/Champagne Wellness Overlay */}
      <section id="home" className="relative min-h-[78vh] sm:min-h-[84vh] flex items-center overflow-hidden">
        <img
          src={heroCowImg}
          alt="Healthy dairy cows on a clean green farm in natural daylight"
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#594638]/90 via-[#594638]/65 to-[#E8DCC5]/30" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#FFFAF2] to-transparent" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 w-full">
          <div className="max-w-2xl space-y-6 text-white">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[#DDF3E9] text-xs font-extrabold tracking-widest uppercase">
              AAROGYA
            </span>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] text-white">
              {c.heroTitle}
            </h1>
            <p className="text-base sm:text-xl text-emerald-50/90 leading-relaxed max-w-xl font-normal">
              {c.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                id="welcome-get-started-hero"
                type="button"
                onClick={onGetStarted}
                className="px-7 py-4 rounded-2xl bg-white text-[#005F46] hover:bg-[#DDF3E9] active:scale-[0.98] text-base font-extrabold shadow-xl transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>{c.getStarted}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="px-7 py-4 rounded-2xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 text-white text-base font-bold transition-colors"
              >
                {c.learnMore}
              </a>
            </div>
            <p className="text-xs sm:text-sm text-[#DDF3E9]/90 font-medium flex items-center gap-2 pt-1">
              <CheckCircle2 className="w-4 h-4 text-[#DDF3E9] shrink-0" />
              <span>{c.reassurance}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Asymmetrical Image-Led Features Section */}
      <section id="features" className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden shadow-2xl border border-[#005F46]/10 aspect-[4/5] bg-[#DDF3E9]/40">
              <img
                src={featureCowImg}
                alt="Dairy cows resting in a clean green farm environment"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18352F]">
              {c.featuresTitle}
            </h2>
            <div className="divide-y divide-[#005F46]/12 border-y border-[#005F46]/12">
              {[
                { icon: HeartPulse, title: c.f1Title, desc: c.f1Desc },
                { icon: Bell, title: c.f2Title, desc: c.f2Desc },
                { icon: BookOpen, title: c.f3Title, desc: c.f3Desc },
                { icon: MessageCircle, title: c.f4Title, desc: c.f4Desc },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="py-5 flex items-start gap-4">
                    <div className="w-11 h-11 rounded-2xl bg-[#DDF3E9] text-[#005F46] flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-lg font-bold text-[#18352F]">{item.title}</h3>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Deep Forest Green "How It Works" Section */}
      <section id="about" className="bg-gradient-to-br from-[#005F46] via-[#006B50] to-[#18352F] text-white py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-12 text-center">
            {c.howTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              { num: '01', title: c.s1Title, desc: c.s1Desc },
              { num: '02', title: c.s2Title, desc: c.s2Desc },
              { num: '03', title: c.s3Title, desc: c.s3Desc },
            ].map((step) => (
              <div
                key={step.num}
                className="border-t border-white/20 pt-6 space-y-3"
              >
                <span className="text-4xl font-extrabold text-[#DDF3E9]/40 font-mono block">
                  {step.num}
                </span>
                <h3 className="text-xl font-bold text-white">{step.title}</h3>
                <p className="text-sm sm:text-base text-[#DDF3E9]/90 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mint-Surface Closing Call to Action */}
      <section className="bg-[#DDF3E9]/60 py-16 sm:py-20 border-t border-[#005F46]/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18352F]">
            {c.ctaTitle}
          </h2>
          <p className="text-base sm:text-lg text-slate-700 max-w-xl mx-auto leading-relaxed">
            {c.ctaDesc}
          </p>
          <div className="pt-2">
            <button
              id="welcome-get-started-cta"
              type="button"
              onClick={onGetStarted}
              className="px-8 py-4 rounded-2xl bg-[#005F46] hover:bg-[#006B50] active:scale-[0.98] text-white text-base font-extrabold shadow-lg transition-all cursor-pointer"
            >
              {c.getStarted}
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#18352F] text-emerald-100 py-10 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/95 p-1 flex items-center justify-center shrink-0">
              <BrandLogo variant="icon" theme="light" size="sm" alt="AAROGYA" className="w-full h-full" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">AAROGYA</p>
              <p className="text-xs text-emerald-200/80">{c.footerDesc}</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs font-semibold">
            <a href="#home" className="hover:text-white transition-colors">{c.navHome}</a>
            <a href="#about" className="hover:text-white transition-colors">{c.navAbout}</a>
            <a href="#features" className="hover:text-white transition-colors">{c.navFeatures}</a>
            <button type="button" onClick={onGetStarted} className="hover:text-white transition-colors cursor-pointer">
              {c.navLogin}
            </button>
          </div>
          <p className="text-xs text-emerald-200/70">{c.copyright}</p>
        </div>
      </footer>
    </div>
  );
};
