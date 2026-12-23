import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { FARMER_PROFILE } from '../data/mockData';
import { LanguageCode } from '../types';

interface Screen1LoginProps {
  currentLang: LanguageCode;
  onSelectLang?: (lang: LanguageCode) => void;
  onLoginSuccess: (farmerName?: string, isNewAccount?: boolean) => void;
  onShowSnackbar?: (msg: string) => void;
}

export const Screen1Login: React.FC<Screen1LoginProps> = ({
  onLoginSuccess,
  onShowSnackbar,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !loginPassword.trim()) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }
    const nameFromEmail = email.split('@')[0] || FARMER_PROFILE.name;
    onLoginSuccess(nameFromEmail, false);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim() || !signupEmail.trim() || !signupPassword) {
      setErrorMsg('Please complete all required fields.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    onLoginSuccess(fullName.trim(), true);
  };

  const switchMode = (nextMode: 'login' | 'signup') => {
    setErrorMsg('');
    setAuthMode(nextMode);
  };

  return (
    <div
      id="screen-1-login"
      className="min-h-[calc(100dvh-90px)] w-full flex flex-col items-center justify-center px-4 py-8"
    >
      <div className="w-full max-w-md surface-ivory rounded-[32px] p-6 sm:p-8 border border-[#E8DCC5]/80 shadow-[0_20px_50px_rgba(89,70,56,0.1)] transition-all duration-300">
        <div className="flex justify-center mb-6">
          <BrandLogo variant="horizontal" theme="light" size="md" alt="AAROGYA" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-[#594638] tracking-tight mb-6 text-center">
          {authMode === 'login' ? 'Welcome back' : 'Create account'}
        </h1>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 px-4 py-2.5 rounded-2xl bg-[#F2D9CC]/70 border border-[#D9826C]/40 text-[#594638] text-sm font-semibold"
          >
            {errorMsg}
          </div>
        )}

        {authMode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
              />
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
                  type={showLoginPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 pr-11 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#A58F7A] hover:text-[#594638] cursor-pointer"
                >
                  {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onShowSnackbar?.('Password reset link instructions are available via farm admin.')
                  }
                  className="text-xs font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <button
              id="login-submit-btn"
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#E4EBDD]/80 hover:bg-[#DCECE8] backdrop-blur-xl border border-[#547568]/30 shadow-[0_8px_24px_rgba(14,73,55,0.12),inset_0_1px_1px_rgba(255,255,255,0.85)] text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
            >
              <span>Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 text-center">
              <button
                id="switch-to-register-btn"
                type="button"
                onClick={() => switchMode('signup')}
                className="text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                New here? Register
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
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
                className="w-full px-4 py-3 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email-input"
                className="block text-sm font-semibold text-[#594638] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="signup-email-input"
                type="email"
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
              />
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
                  type={showSignupPassword ? 'text' : 'password'}
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 pr-11 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowSignupPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#A58F7A] hover:text-[#594638] cursor-pointer"
                >
                  {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                  className="w-full px-4 py-3 pr-11 rounded-2xl bg-white/60 backdrop-blur-md border border-[#E8DCC5] text-[#594638] text-base focus:outline-none focus:border-[#0E4937] focus:ring-2 focus:ring-[#0E4937]/15 transition-all"
                />
                <button
                  type="button"
                  aria-label="Toggle confirm password visibility"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#A58F7A] hover:text-[#594638] cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              id="register-submit-btn"
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#E4EBDD]/80 hover:bg-[#DCECE8] backdrop-blur-xl border border-[#547568]/30 shadow-[0_8px_24px_rgba(14,73,55,0.12),inset_0_1px_1px_rgba(255,255,255,0.85)] text-[#0E4937] font-bold text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
            >
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="pt-2 text-center">
              <button
                id="switch-to-login-btn"
                type="button"
                onClick={() => switchMode('login')}
                className="text-sm font-semibold text-[#547568] hover:text-[#0E4937] cursor-pointer"
              >
                Already have an account? Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
