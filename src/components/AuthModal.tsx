import React, { useState } from 'react';
import { X, Mail, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { getFriendlyErrorMessage } from '../lib/firestoreErrors';
import { MyPlatformLogo } from './MyPlatformLogo';

type AuthMode = 'login' | 'signup' | 'reset';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, navigate, showToast } = usePlatform();
  const { signInGoogle, signInEmail, signUpEmail, resetPassword } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  React.useEffect(() => {
    if (!authModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInGoogle();
      setAuthModalOpen(false);
      showToast('Signed in successfully.');
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
        setAuthModalOpen(false);
        showToast('Signed in successfully.');
      } else if (mode === 'signup') {
        await signUpEmail(name, email, password);
        setAuthModalOpen(false);
        showToast('Account created and signed in.');
      } else {
        await resetPassword(email);
        setNotice('Password reset link sent if an account exists for that email.');
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to MyPlatform"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-6 sm:p-7 shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <div className="mb-3">
              <MyPlatformLogo size="sm" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
              {mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create account' : 'Reset password'}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Save comparisons, favourites, watchlists, and playback history.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close sign in dialog"
            className="text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white p-1 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full py-2.5 px-4 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.8-.07-1.57-.2-2.3H12v4.36h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.68Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.11A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.27 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.3V6.59H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.41l4-3.11Z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.6 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.59l4 3.11C6.22 6.86 8.87 4.75 12 4.75Z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-[#E2E8F0] dark:bg-slate-800" />
          <span className="text-xs text-[#64748B] dark:text-slate-400">or with email</span>
          <div className="flex-1 h-px bg-[#E2E8F0] dark:bg-slate-800" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-full-name" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200 mb-1">Full name</label>
              <div className="relative">
                <User className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-full-name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200 mb-1">Email address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#0F172A] dark:text-slate-200 mb-1">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-[#DC2626] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg px-3 py-2 leading-relaxed">
              {error}
            </p>
          )}
          {notice && (
            <p className="text-xs text-[#16A34A] dark:text-emerald-400 bg-[#F0FDF4] dark:bg-emerald-950/40 border border-[#BBF7D0] dark:border-emerald-900 rounded-lg px-3 py-2 leading-relaxed">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-[#64748B] dark:text-slate-400 space-y-1.5">
          {mode === 'login' ? (
            <>
              <p>
                New to MyPlatform?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('signup');
                  }}
                  className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </p>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setMode('reset');
                }}
                className="hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode('login');
              }}
              className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>

        <p className="mt-4 text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed text-center">
          Browsing and comparing require no account. By continuing, you acknowledge our{' '}
          <button
            type="button"
            onClick={() => {
              setAuthModalOpen(false);
              navigate('privacy');
            }}
            className="text-[#2563EB] dark:text-blue-400 hover:underline font-medium cursor-pointer"
          >
            Privacy Policy
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={() => {
              setAuthModalOpen(false);
              navigate('terms');
            }}
            className="text-[#2563EB] dark:text-blue-400 hover:underline font-medium cursor-pointer"
          >
            Terms &amp; Conditions
          </button>
          .
        </p>
      </div>
    </div>
  );
};
