import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { FARMER_PROFILE } from '../data/mockData';
import { LanguageCode } from '../types';

interface Screen1LoginProps {
  currentLang: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
  onLoginSuccess: (farmerName?: string, isNewAccount?: boolean) => void;
  onShowSnackbar?: (msg: string) => void;
}

type AuthView = 'login' | 'otp' | 'register' | 'forgot';

const COUNTRY_CODES = [
  { code: '+91', label: '+91 (IN)' },
  { code: '+1', label: '+1 (US)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+971', label: '+971 (UAE)' },
];

function toE164(countryCode: string, phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `${countryCode}${digits}`;
}

export const Screen1Login: React.FC<Screen1LoginProps> = ({
  onLoginSuccess,
}) => {
  const [view, setView] = useState<AuthView>('login');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register state
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const switchView = (next: AuthView) => {
    setErrorMsg('');
    setView(next);
  };

  const validateMobile = (digits: string): boolean => {
    const clean = digits.replace(/\D/g, '');
    return clean.length >= 10 && clean.length <= 15;
  };

  const handlePasswordLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validateMobile(mobileNumber)) {
      setErrorMsg('Please enter a valid mobile number (10-15 digits).');
      return;
    }
    if (!password.trim() || password.length < 6) {
      setErrorMsg('Please enter your password (at least 6 characters).');
      return;
    }
    const e164 = toE164(countryCode, mobileNumber);
    onLoginSuccess(FARMER_PROFILE.name || e164, false);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    if (!validateMobile(mobileNumber)) {
      setErrorMsg('Please enter a valid mobile number before requesting an OTP.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: toE164(countryCode, mobileNumber) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(
          data.error ||
            'SMS OTP delivery is unavailable: no SMS OTP provider is configured.'
        );
        return;
      }
      setOtpSent(true);
      setResendCooldown(30);
    } catch {
      setErrorMsg('SMS OTP delivery is unavailable: no SMS OTP provider is configured.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpCode.trim().length < 4) {
      setErrorMsg('Please enter the verification code.');
      return;
    }
    setErrorMsg('SMS OTP verification is unavailable: no SMS OTP provider is configured.');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!validateMobile(mobileNumber)) {
      setErrorMsg('Please enter a valid mobile number (10-15 digits).');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    onLoginSuccess(fullName.trim(), true);
  };

  return (
    <div
      id="screen-1-login"
      className="min-h-[calc(100dvh-90px)] w-full flex flex-col items-center justify-start sm:justify-center px-4 py-6 sm:py-8 pb-12 relative overflow-y-auto overflow-x-hidden"
    >
      {/* Ambient organic shapes behind glass so backdrop blur & refraction are clearly visible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 -left-16 w-72 h-72 rounded-full bg-[#E4EBDD]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 -right-16 w-80 h-80 rounded-full bg-[#F2D9CC]/60 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-md space-y-5">
        {/* AAROGYA Branding Above the Card (No Old Header) */}
        <div className="flex justify-center">
          <BrandLogo variant="horizontal" theme="light" size="md" alt="AAROGYA" />
        </div>

        {/* ONE Large Tinted Liquid Glass Card */}
        <div
          id="auth-glass-card"
          className="w-full rounded-[34px] bg-gradient-to-br from-[#F7F5EF]/78 via-[#E8DCC5]/48 to-[#E4EBDD]/55 backdrop-blur-2xl border border-white/85 shadow-[0_24px_60px_rgba(89,70,56,0.12),inset_0_1.5px_2px_rgba(255,255,255,0.95)] p-6 sm:p-8 space-y-5 transition-all duration-300"
        >
          <div className="text-center space-y-1">
            <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#594638] tracking-tight">
              {view === 'login' && 'Welcome back'}
              {view === 'otp' && 'Login with OTP'}
              {view === 'register' && 'Create account'}
              {view === 'forgot' && 'Reset password'}
            </h1>
            {view === 'login' && (
              <p className="text-sm text-[#594638]/75">
                Sign in to monitor your herd&apos;s health.
              </p>
            )}
          </div>

        {errorMsg && (
          <div
            role="alert"
            className="px-4 py-3 rounded-2xl bg-[#F2D9CC]/65 backdrop-blur-md border border-[#D9826C]/45 text-[#594638] text-sm font-semibold"
          >
            {errorMsg}
          </div>
        )}

        {/* VIEW 1: PHONE + PASSWORD LOGIN */}
        {view === 'login' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-mobile-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Mobile Number
              </label>
              <div className="flex gap-2">
                <select
                  id="login-country-code"
                  aria-label="Country Code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="liquid-glass-input px-3 py-3 rounded-2xl text-[#594638] font-bold text-sm focus:outline-none cursor-pointer shrink-0"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  id="login-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  className="liquid-glass-input flex-1 min-w-0 px-4 py-3 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="liquid-glass-input w-full px-4 py-3 pr-11 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#594638]/70 hover:text-[#594638] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end mt-2.5 mb-1">
                <button
                  id="forgot-password-btn"
                  type="button"
                  onClick={() => switchView('forgot')}
                  className="text-xs font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              className="liquid-glass-btn-primary w-full py-3.5 rounded-full text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              id="login-with-otp-btn"
              type="button"
              onClick={() => switchView('otp')}
              className="liquid-glass-btn-secondary w-full py-3 rounded-full text-[#594638] font-bold text-sm cursor-pointer"
            >
              Login with OTP
            </button>

            <div className="pt-2 text-center">
              <button
                id="switch-to-register-btn"
                type="button"
                onClick={() => switchView('register')}
                className="text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                New here? Register
              </button>
            </div>
          </form>
        )}

        {/* VIEW 2: LOGIN WITH OTP */}
        {view === 'otp' && (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-4">
            <div>
              <label
                htmlFor="otp-mobile-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Mobile Number
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country Code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  disabled={otpSent}
                  className="liquid-glass-input px-3 py-3 rounded-2xl text-[#594638] font-bold text-sm focus:outline-none cursor-pointer shrink-0"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  id="otp-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  disabled={otpSent}
                  required
                  className="liquid-glass-input flex-1 min-w-0 px-4 py-3 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
              </div>
            </div>

            {otpSent && (
              <div>
                <label
                  htmlFor="otp-code-input"
                  className="block text-sm font-semibold text-[#594638] mb-1.5"
                >
                  Verification Code
                </label>
                <input
                  id="otp-code-input"
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                  className="liquid-glass-input w-full px-4 py-3 rounded-2xl text-[#594638] text-base tracking-widest focus:outline-none"
                />
              </div>
            )}

            <button
              id="otp-action-btn"
              type="submit"
              disabled={isSubmitting}
              className="liquid-glass-btn-primary w-full py-3.5 rounded-full text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{otpSent ? 'Verify OTP' : isSubmitting ? 'Sending...' : 'Send OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {otpSent && (
              <div className="flex items-center justify-between text-xs font-semibold text-[#547568]">
                <button
                  type="button"
                  disabled={resendCooldown > 0}
                  onClick={() => handleSendOtp()}
                  className="hover:text-[#0E4937] disabled:opacity-50 cursor-pointer"
                >
                  {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                  }}
                  className="hover:text-[#0E4937] cursor-pointer"
                >
                  Change Mobile Number
                </button>
              </div>
            )}

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => switchView('login')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Password Login</span>
              </button>
            </div>
          </form>
        )}

        {/* VIEW 3: REGISTER */}
        {view === 'register' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label
                htmlFor="signup-fullname-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Full Name
              </label>
              <input
                id="signup-fullname-input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="liquid-glass-input w-full px-4 py-3 rounded-2xl text-[#594638] text-base focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="signup-mobile-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Mobile Number
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country Code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="liquid-glass-input px-3 py-3 rounded-2xl text-[#594638] font-bold text-sm focus:outline-none cursor-pointer shrink-0"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  id="signup-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  className="liquid-glass-input flex-1 min-w-0 px-4 py-3 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-password-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="liquid-glass-input w-full px-4 py-3 pr-11 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#594638]/70 hover:text-[#594638] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="signup-confirm-password-input"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="liquid-glass-input w-full px-4 py-3 pr-11 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Toggle confirm password visibility"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#594638]/70 hover:text-[#594638] cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              id="register-submit-btn"
              type="submit"
              className="liquid-glass-btn-primary w-full py-3.5 rounded-full text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 text-center">
              <button
                id="switch-to-login-btn"
                type="button"
                onClick={() => switchView('login')}
                className="text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                Already have an account? Login
              </button>
            </div>
          </form>
        )}

        {/* VIEW 4: FORGOT PASSWORD */}
        {view === 'forgot' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-mobile-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Mobile Number
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country Code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="liquid-glass-input px-3 py-3 rounded-2xl text-[#594638] font-bold text-sm focus:outline-none cursor-pointer shrink-0"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  id="forgot-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  className="liquid-glass-input flex-1 min-w-0 px-4 py-3 rounded-2xl text-[#594638] text-base focus:outline-none"
                />
              </div>
            </div>

            <button
              id="forgot-send-otp-btn"
              type="submit"
              disabled={isSubmitting}
              className="liquid-glass-btn-primary w-full py-3.5 rounded-full text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Sending...' : 'Send Reset OTP'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => switchView('login')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};
