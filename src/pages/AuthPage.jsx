import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input, Alert } from '../components/common';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import { ShieldLockIcon, ClockIcon } from '../components/Icons';

const getPasswordStrength = pw => {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak: add more characters or numbers', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair: mix letters & numbers', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good password', color: 'bg-indigo-500' };
  return { score: 4, label: 'Strong password', color: 'bg-emerald-500' };
};

const LOCK_STORAGE_PREFIX = 'br_login_lock_';

const readStoredLock = emailKey => {
  if (!emailKey) return null;
  try {
    const raw = sessionStorage.getItem(`${LOCK_STORAGE_PREFIX}${emailKey}`);
    if (!raw) return null;
    const ms = Number(raw);
    if (Number.isFinite(ms) && ms > Date.now()) return ms;
    sessionStorage.removeItem(`${LOCK_STORAGE_PREFIX}${emailKey}`);
  } catch {
    // Ignore storage issues
  }
  return null;
};

const writeStoredLock = (emailKey, lockedUntilMs) => {
  if (!emailKey) return;
  try {
    if (lockedUntilMs && lockedUntilMs > Date.now()) {
      sessionStorage.setItem(`${LOCK_STORAGE_PREFIX}${emailKey}`, String(lockedUntilMs));
    } else {
      sessionStorage.removeItem(`${LOCK_STORAGE_PREFIX}${emailKey}`);
    }
  } catch {
    // Ignore storage issues
  }
};

const formatLockCountdown = ms => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, isAuthenticated } = useAuth();

  const intent = searchParams.get('intent');
  const signedOut = searchParams.get('signedOut') === '1';
  const [mode, setMode] = useState(searchParams.get('mode') === 'login' ? 'login' : 'register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState('');
  const [lockedUntilMs, setLockedUntilMs] = useState(null);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);
  const [loading, setLoading] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  // Restore any active lockout timer for the typed email
  useEffect(() => {
    if (mode !== 'login') {
      setLockedUntilMs(null);
      setLockRemainingMs(0);
      return;
    }
    const stored = readStoredLock(normalizedEmail);
    setLockedUntilMs(stored);
    setLockRemainingMs(stored ? Math.max(0, stored - Date.now()) : 0);
  }, [normalizedEmail, mode]);

  // Live 1-second countdown during account lockout
  useEffect(() => {
    if (!lockedUntilMs) {
      setLockRemainingMs(0);
      return undefined;
    }
    const tick = () => {
      const diff = Math.max(0, lockedUntilMs - Date.now());
      setLockRemainingMs(diff);
      if (diff <= 0) {
        writeStoredLock(normalizedEmail, null);
        setLockedUntilMs(null);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockedUntilMs, normalizedEmail]);

  const isLockedOut = mode === 'login' && lockRemainingMs > 0;

  const requestedRedirect = searchParams.get('redirect');
  const defaultDest = intent === 'known' || intent === 'surprise' ? `/dashboard?intent=${intent}` : '/dashboard';
  const redirectUrl =
    requestedRedirect?.startsWith('/') && !requestedRedirect.startsWith('//') && !requestedRedirect.includes('\\')
      ? requestedRedirect
      : defaultDest;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectUrl);
    }
  }, [isAuthenticated, navigate, redirectUrl]);

  const handleSubmit = async e => {
    e.preventDefault();
    if (loading || isLockedOut) return;
    setError('');
    setLoading(true);

    try {
      if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        await register(email.trim(), password);
      } else {
        await login(email.trim(), password);
        writeStoredLock(normalizedEmail, null);
        setLockedUntilMs(null);
      }
      navigate(redirectUrl);
    } catch (err) {
      if (err?.data?.code === 'ACCOUNT_LOCKED' && err?.data?.lockedUntil) {
        const untilMs = new Date(err.data.lockedUntil).getTime();
        if (Number.isFinite(untilMs) && untilMs > Date.now()) {
          writeStoredLock(normalizedEmail, untilMs);
          setLockedUntilMs(untilMs);
          setLockRemainingMs(untilMs - Date.now());
        }
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = nextMode => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setError('');
    setPassword('');
    setConfirmPassword('');
  };

  const checkCaps = e => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const strength = getPasswordStrength(password);

  const registerSubtitle =
    intent === 'known'
      ? 'Set the gender, schedule your countdown party, and invite guests.'
      : intent === 'surprise'
        ? 'Get your private Secret Keeper link so the answer stays hidden from you too.'
        : 'Schedule a live reveal party or keep the answer secret with a Secret Keeper link.';

  return (
    <main className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-5 py-10 transition-colors">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between gap-2 mb-6">
          <Link to="/" className="inline-flex items-center min-h-10 shrink-0">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/" className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              ← <span className="hidden sm:inline">Back </span>Home
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200 dark:border-slate-800 shadow-studio dark:shadow-none px-6 py-7 sm:p-8">
          {/* Crisp Google-style Segmented Mode Switcher */}
          <div role="tablist" aria-label="Account mode" className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 mb-6">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-studio-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-studio-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          {signedOut && (
            <Alert variant="success" className="mt-0 mb-4">
              You&apos;ve been signed out safely.
            </Alert>
          )}

          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1.5">
            {mode === 'register' ? 'Create your free reveal' : 'Welcome back'}
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mb-6">
            {mode === 'register' ? registerSubtitle : 'Sign in to manage or host your reveal.'}
          </p>

          <form onSubmit={handleSubmit}>
            <Input
              type="email"
              label="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
              name="email"
              autoCapitalize="none"
              spellCheck={false}
            />

            <Input
              type="password"
              label="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyUp={checkCaps}
              placeholder="At least 6 characters"
              required
              minLength={6}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              hint={
                mode === 'register' && password.length === 0
                  ? 'At least 6 characters. Save it in your password manager.'
                  : undefined
              }
            />

            {capsLockOn && (
              <p className="-mt-2 mb-3 text-xs font-medium text-amber-700 dark:text-amber-400">
                ⇪ Caps Lock is on
              </p>
            )}

            {mode === 'register' && password.length > 0 && (
              <div className="-mt-2 mb-4" aria-live="polite">
                <div className="grid grid-cols-4 gap-1 mb-1">
                  {[1, 2, 3, 4].map(n => (
                    <div
                      key={n}
                      className={`h-1.5 rounded-full transition-colors ${
                        n <= strength.score ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{strength.label}</p>
              </div>
            )}

            {mode === 'register' && (
              <Input
                type="password"
                label="Confirm password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                onKeyUp={checkCaps}
                placeholder="Re-enter your password"
                required
                autoComplete="new-password"
                error={
                  confirmPassword.length > 0 && confirmPassword !== password
                    ? 'Passwords do not match.'
                    : undefined
                }
              />
            )}

            {isLockedOut ? (
              <div
                role="alert"
                className="my-3 rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/55 p-4 text-left"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <ShieldLockIcon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
                        Sign-in temporarily locked
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:text-amber-200 tabular-nums shrink-0">
                        <ClockIcon className="w-3 h-3" />
                        {formatLockCountdown(lockRemainingMs)}
                      </span>
                    </div>
                    <p className="text-xs text-amber-900/85 dark:text-amber-200/85 mt-1 leading-relaxed">
                      Too many incorrect password attempts. To protect your reveal, please wait 30 minutes before trying again.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              error && <Alert variant="error">{error}</Alert>
            )}

            <button
              type="submit"
              disabled={loading || isLockedOut}
              className="w-full mt-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold py-3.5 px-6 rounded-full hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  {mode === 'register' ? 'Creating account…' : 'Signing in…'}
                </span>
              ) : isLockedOut ? (
                `Try again in ${formatLockCountdown(lockRemainingMs)}`
              ) : mode === 'register' ? (
                'Create my reveal'
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {mode === 'register' && (
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-5 leading-relaxed">
              Always free, encrypted, with no ads or trackers. You can change your password or delete your account anytime in Account &amp; Security. By signing up, you agree to our{' '}
              <Link to="/privacy" className="underline hover:text-slate-900 dark:hover:text-white">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link to="/disclaimer" className="underline hover:text-slate-900 dark:hover:text-white">
                Terms of Service
              </Link>
              .
            </p>
          )}

          {mode === 'login' && (
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Always free · Encrypted · No trackers</span>
              <button
                type="button"
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold"
                onClick={() => switchMode('register')}
              >
                New here? Create free reveal
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default AuthPage;
