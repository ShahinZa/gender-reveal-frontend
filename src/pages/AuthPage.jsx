import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input, Alert } from '../components/common';
import BrandLogo from '../components/BrandLogo';

const getPasswordStrength = pw => {
  if (!pw) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: 'Weak — add more characters or numbers', color: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair — mix letters & numbers', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good password', color: 'bg-indigo-500' };
  return { score: 4, label: 'Strong password', color: 'bg-emerald-500' };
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
  const [loading, setLoading] = useState(false);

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
    if (loading) return;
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
      }
      navigate(redirectUrl);
    } catch (err) {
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
    <main className="min-h-viewport bg-studio-bg flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center min-h-10">
            <BrandLogo />
          </Link>
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            ← Back home
          </Link>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-studio px-6 py-7 sm:p-8">
          {/* Crisp Google-style Segmented Mode Switcher */}
          <div role="tablist" aria-label="Account mode" className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100 mb-6">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              disabled={loading}
              className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-studio-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-slate-900 shadow-studio-sm'
                  : 'text-slate-600 hover:text-slate-900'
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

          <h1 className="text-2xl font-bold text-slate-900 mb-1.5">
            {mode === 'register' ? 'Create your free reveal' : 'Welcome back'}
          </h1>

          <p className="text-slate-600 text-sm leading-relaxed mb-6">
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
              <p className="-mt-2 mb-3 text-xs font-medium text-amber-700">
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
                        n <= strength.score ? strength.color : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">{strength.label}</p>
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

            {error && <Alert variant="error">{error}</Alert>}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-slate-900 text-white font-semibold py-3.5 px-6 rounded-full hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {mode === 'register' ? 'Creating account…' : 'Signing in…'}
                </span>
              ) : mode === 'register' ? (
                'Create my reveal'
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {mode === 'register' && (
            <p className="text-slate-500 text-xs mt-5 leading-relaxed">
              100% free — encrypted &amp; zero tracking. You can change your password or delete your account anytime from Account &amp; Security. By signing up, you agree to our{' '}
              <Link to="/privacy" className="underline hover:text-slate-900">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link to="/disclaimer" className="underline hover:text-slate-900">
                Terms of Service
              </Link>
              .
            </p>
          )}

          {mode === 'login' && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Encrypted session · Zero tracking</span>
              <button
                type="button"
                className="text-indigo-600 hover:text-indigo-700 font-semibold"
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
