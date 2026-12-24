import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { useCountdown, useAudio } from '../hooks';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import ThemeToggle from '../components/ThemeToggle';
import RevealOpeningStage from '../components/RevealOpeningStage';
import CelebrationStage from '../components/CelebrationStage';
import {
  CalendarIcon,
  ShieldLockIcon,
  GenderEmblemIcon,
  ClockIcon,
  PollIcon,
  FireworksIcon,
  BabyCountIcon,
  ImageCardIcon,
  LeafIcon,
  RevealStyleIcon,
  CheckIcon,
  CloseIcon,
  SparklesIcon,
  PlayIcon,
} from '../components/Icons';
import useDialog from '../hooks/useDialog';
import { REVEAL_STYLES, THEME_COLORS } from '../constants/revealThemes';
import { generateBalloonPositions, generateParticlePositions } from '../utils/balloonUtils';

const DEMO_BALLOONS = generateBalloonPositions({ count: 16, colorCount: 5, seed: 112 });
const DEMO_PARTICLES = generateParticlePositions(14);
const INITIAL_DEMO_SECONDS = 2 * 86400 + 6 * 3600 + 14 * 60 + 38;

const formatDemoClock = totalSec => {
  const safe = Math.max(0, totalSec);
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = n => String(n).padStart(2, '0');
  return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
};

function Home() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [signedOutBanner, setSignedOutBanner] = useState(() => searchParams.get('signedOut') === '1');

  useEffect(() => {
    if (searchParams.get('signedOut') === '1') {
      setSignedOutBanner(true);
      const next = new URLSearchParams(searchParams);
      next.delete('signedOut');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Interactive demo state
  const [demoActive, setDemoActive] = useState(false);
  const [demoStep, setDemoStep] = useState('idle'); // idle, countdown, opening, reveal
  const [demoGender, setDemoGender] = useState(null);
  const [demoStyle, setDemoStyle] = useState('balloons');
  const [demoPollChoice, setDemoPollChoice] = useState(null);
  const [demoClockSec, setDemoClockSec] = useState(INITIAL_DEMO_SECONDS);
  const demoActiveRef = useRef(false);
  const openingTimeoutRef = useRef(null);
  const confettiFrameRef = useRef(null);
  const confettiFiredRef = useRef(false);

  // Live ticking countdown for the interactive demo card
  useEffect(() => {
    const id = setInterval(() => {
      setDemoClockSec(prev => (prev <= 1 ? INITIAL_DEMO_SECONDS : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Keep iPhone Safari notch & bottom bar dark while full-screen Demo Overlay is open
  useEffect(() => {
    if (!demoActive) return undefined;
    const root = document.documentElement;
    const body = document.body;
    const meta = document.querySelector('meta[name="theme-color"]');
    root.classList.add('reveal-dark-surface');
    body.classList.add('reveal-dark-surface');
    if (meta) meta.setAttribute('content', '#0b1020');
    return () => {
      root.classList.remove('reveal-dark-surface');
      body.classList.remove('reveal-dark-surface');
      const isDark = root.classList.contains('dark');
      root.style.backgroundColor = isDark ? '#0b1020' : '#f8fafc';
      if (meta) meta.setAttribute('content', isDark ? '#0b1020' : '#ffffff');
    };
  }, [demoActive]);

  useEffect(
    () => () => {
      demoActiveRef.current = false;
      clearTimeout(openingTimeoutRef.current);
      cancelAnimationFrame(confettiFrameRef.current);
      if (confettiFiredRef.current) {
        try {
          confetti.reset();
        } catch {
          // Ignore Safari WebKit worker cleanup during page navigation
        }
      }
    },
    []
  );

  const { unlockAudio, primeAudioPlayback, playDrumroll, playCelebration, stopAudio } = useAudio();

  const triggerDemoConfetti = useCallback(
    (gender, withSound = true) => {
      const colors = gender === 'boy' ? THEME_COLORS.classic.boy : THEME_COLORS.classic.girl;
      if (withSound) {
        playCelebration('/celebration.mp3');
      }

      confettiFiredRef.current = true;
      confetti({
        disableForReducedMotion: true,
        particleCount: 100,
        spread: 100,
        origin: { y: 0.6 },
        colors,
      });

      cancelAnimationFrame(confettiFrameRef.current);
      const end = Date.now() + 2600;
      const frame = () => {
        if (!demoActiveRef.current) return;
        confetti({
          disableForReducedMotion: true,
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.8 },
          colors,
        });
        confetti({
          disableForReducedMotion: true,
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.8 },
          colors,
        });
        if (Date.now() < end) {
          confettiFrameRef.current = requestAnimationFrame(frame);
        }
      };
      frame();
    },
    [playCelebration]
  );

  const onDemoCountdownComplete = useCallback(() => {
    if (!demoActiveRef.current) return;
    setDemoStep('opening');
    openingTimeoutRef.current = setTimeout(() => {
      if (!demoActiveRef.current) return;
      setDemoStep('reveal');
      triggerDemoConfetti(demoGender);
    }, 1200);
  }, [demoGender, triggerDemoConfetti]);

  const { count, start: startCountdown, reset: resetCountdown } = useCountdown(3, onDemoCountdownComplete);

  const startDemo = gender => {
    unlockAudio();
    primeAudioPlayback('/drumroll-3s.mp3', '/celebration.mp3');
    demoActiveRef.current = true;
    setDemoGender(gender);
    setDemoActive(true);
    setDemoStep('countdown');
    playDrumroll('/drumroll-3s.mp3', 3, 3);
    startCountdown(3);
  };

  const closeDemo = () => {
    demoActiveRef.current = false;
    clearTimeout(openingTimeoutRef.current);
    openingTimeoutRef.current = null;
    resetCountdown();
    setDemoActive(false);
    setDemoStep('idle');
    setDemoGender(null);
    stopAudio();
    cancelAnimationFrame(confettiFrameRef.current);
    if (confettiFiredRef.current) {
      try {
        confetti.reset();
      } catch {
        // Ignore cleanup errors
      }
    }
  };

  const goCreate = intent => {
    if (isAuthenticated) {
      navigate(intent ? `/dashboard?intent=${intent}` : '/dashboard');
    } else {
      navigate(intent ? `/auth?intent=${intent}` : '/auth');
    }
  };

  const boyPct = demoPollChoice === 'boy' ? 62 : demoPollChoice === 'girl' ? 54 : 58;
  const girlPct = 100 - boyPct;
  const demoClock = formatDemoClock(demoClockSec);

  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Subtle studio top radial tint */}
      <div className="relative overflow-x-clip flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[1100px] h-[520px] rounded-full opacity-60 dark:opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at 30% 40%, rgba(244,114,182,0.16), transparent 55%), radial-gradient(ellipse at 70% 40%, rgba(96,165,250,0.18), transparent 55%)',
          }}
        />

        {/* Navigation */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#0b1020]/85 backdrop-blur-md border-b border-slate-200/75 dark:border-slate-800/90 transition-colors">
          <nav
            aria-label="Main navigation"
            className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4"
          >
            <a href="/" className="shrink-0">
              <BrandLogo />
            </a>

            <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a href="#two-ways" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                How it works
              </a>
              <a href="#try-reveal" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                Live demo
              </a>
              <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                Features
              </a>
              <a href="#questions" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                FAQ
              </a>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <ThemeToggle />
              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/auth?mode=login')}
                className="min-h-9 sm:min-h-10 px-3 sm:px-4 rounded-full text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {isAuthenticated ? 'My reveal' : 'Sign in'}
              </button>
              {!isAuthenticated && (
                <button
                  onClick={() => goCreate()}
                  className="hidden sm:inline-flex items-center justify-center min-h-10 px-5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 shadow-sm transition-all whitespace-nowrap"
                >
                  Create free reveal
                </button>
              )}
            </div>
          </nav>
        </header>

        <main className="relative z-10">
          {signedOutBanner && (
            <div role="status" className="max-w-6xl mx-auto px-5 sm:px-8 pt-4">
              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  You&apos;ve been signed out safely.
                </span>
                <button
                  type="button"
                  onClick={() => setSignedOutBanner(false)}
                  aria-label="Dismiss notice"
                  className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white p-1 rounded-lg transition-colors"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-studio-sm dark:shadow-none mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                100% Free · No Ads · Eco-Friendly Digital Reveal
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-slate-900 dark:text-white leading-[1.08] tracking-tight mb-5">
                Keep the secret.
                <span className="block mt-1.5 gradient-text">Share the surprise.</span>
              </h1>

              <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl mb-7">
                Already know the gender and want to <strong className="font-semibold text-slate-900 dark:text-white">schedule a live reveal party</strong> with friends &amp; family? Or want to <strong className="font-semibold text-slate-900 dark:text-white">keep it a surprise for yourselves too</strong>? Set it up in 60 seconds.
              </p>

              {/* Two Clear Start Paths */}
              <div className="grid sm:grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => goCreate('known')}
                  className="group text-left rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-violet-50/90 dark:from-indigo-600 dark:via-indigo-600 dark:to-violet-600 text-slate-900 dark:text-white border-2 border-indigo-200/90 dark:border-indigo-400/35 p-4 sm:p-5 hover:border-indigo-400 hover:shadow-studio-lg dark:hover:from-indigo-500 dark:hover:to-violet-500 shadow-studio transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-100">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Most Popular
                    </span>
                    <span className="text-indigo-500 dark:text-white/85 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </div>
                  <span className="block font-display font-bold text-base text-slate-900 dark:text-white mb-1">
                    We already know
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-indigo-100/90 leading-relaxed">
                    Pick Boy, Girl, or Twins &amp; schedule a live countdown party for guests.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => goCreate('surprise')}
                  className="group text-left rounded-2xl bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-[#19233a] p-4 sm:p-5 shadow-studio-sm dark:shadow-none transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-pink-600 dark:text-pink-400">
                      <ShieldLockIcon className="w-3.5 h-3.5" />
                      Secret Keeper
                    </span>
                    <span className="text-slate-400 dark:text-slate-500 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </div>
                  <span className="block font-display font-bold text-base mb-1">
                    Surprise us too
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Send a private link to your doctor or friend. Stays hidden from you too.
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  100% free, no card needed
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Encrypted &amp; optional password
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Guests need zero account
                </span>
              </div>
            </div>

            {/* Interactive Demo Preview Card (Light Studio in Light Mode, Obsidian Glass in Dark Mode) */}
            <div id="try-reveal" className="lg:col-span-6 scroll-mt-20">
              <div className="rounded-[28px] bg-white dark:bg-[#11192e] text-slate-900 dark:text-white p-6 sm:p-7 shadow-[0_24px_65px_-20px_rgba(79,70,229,0.18)] dark:shadow-[0_28px_70px_-18px_rgba(15,23,42,0.55)] border border-slate-200/90 dark:border-indigo-500/30 relative overflow-hidden transition-colors">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-pink-400/15 dark:bg-pink-500/20 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-sky-400/15 dark:bg-sky-500/20 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/35 dark:via-white/30 to-transparent"
                />

                <div className="relative z-10">
                  {/* Clear Demo Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200/80 dark:border-indigo-400/35 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-100">
                      <SparklesIcon className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                      Quick Mini Demo · No Sign-up Needed
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300/90">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                      Sample guest view
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-white/65 mb-4 leading-relaxed">
                    Try a quick preview of what your guests see. Create a free account to unlock full customization for your real reveal.
                  </p>

                  {/* Live Ticking Scheduled Countdown Preview */}
                  <div className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.06] border border-slate-200/85 dark:border-white/15 p-4 mb-4 backdrop-blur-md">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white/90 truncate">
                        Our Little One’s Big Reveal
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-200/85 bg-indigo-50 dark:bg-white/[0.08] border border-indigo-100 dark:border-transparent px-2 py-0.5 rounded-full shrink-0">
                        <ClockIcon className="w-3 h-3" />
                        Live Demo Clock
                      </span>
                    </div>

                    <div
                      aria-label="Live demo countdown"
                      className="grid grid-cols-4 gap-2 text-center mb-4"
                    >
                      {[
                        [demoClock.days, 'DAYS'],
                        [demoClock.hours, 'HRS'],
                        [demoClock.minutes, 'MIN'],
                        [demoClock.seconds, 'SEC'],
                      ].map(([val, label], idx) => (
                        <div
                          key={label}
                          className={`rounded-xl py-2.5 border transition-colors ${
                            idx === 3
                              ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-200 dark:border-indigo-400/35 shadow-studio-sm dark:shadow-none'
                              : 'bg-white dark:bg-white/[0.08] border-slate-200/90 dark:border-white/10 shadow-studio-sm dark:shadow-none'
                          }`}
                        >
                          <div
                            data-testid={idx === 3 ? 'demo-clock-sec' : undefined}
                            className={`font-display font-extrabold text-lg sm:text-xl tabular-nums ${
                              idx === 3 ? 'text-indigo-700 dark:text-white' : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {val}
                          </div>
                          <div className="text-[9px] font-semibold tracking-[0.14em] text-slate-400 dark:text-white/50 mt-0.5">
                            {label}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Mini Interactive Live Poll */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-white/65 mb-2">
                      <span>{demoPollChoice ? 'Sample vote counted:' : 'Try voting right here:'}</span>
                      <span className="tabular-nums font-semibold text-slate-700 dark:text-white/80">
                        {boyPct}% Boy · {girlPct}% Girl
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-2.5">
                      <button
                        type="button"
                        onClick={() => setDemoPollChoice('boy')}
                        className={`rounded-xl py-2.5 px-3 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all ${
                          demoPollChoice === 'boy'
                            ? 'bg-sky-50 dark:bg-sky-500/25 border-sky-400 text-sky-900 dark:text-sky-100 shadow-studio-sm dark:shadow-[0_0_18px_-4px_rgba(56,189,248,0.5)]'
                            : 'bg-white dark:bg-white/[0.05] border-slate-200 dark:border-white/15 text-slate-700 dark:text-white/85 hover:bg-sky-50/60 dark:hover:bg-white/10 hover:border-sky-300 dark:hover:border-white/25'
                        }`}
                      >
                        {demoPollChoice === 'boy' ? (
                          <CheckIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                        ) : (
                          <GenderEmblemIcon gender="boy" className="w-3.5 h-3.5 text-sky-600 dark:text-sky-300" />
                        )}
                        <span>Team Boy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoPollChoice('girl')}
                        className={`rounded-xl py-2.5 px-3 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all ${
                          demoPollChoice === 'girl'
                            ? 'bg-pink-50 dark:bg-pink-500/25 border-pink-400 text-pink-900 dark:text-pink-100 shadow-studio-sm dark:shadow-[0_0_18px_-4px_rgba(244,114,182,0.5)]'
                            : 'bg-white dark:bg-white/[0.05] border-slate-200 dark:border-white/15 text-slate-700 dark:text-white/85 hover:bg-pink-50/60 dark:hover:bg-white/10 hover:border-pink-300 dark:hover:border-white/25'
                        }`}
                      >
                        {demoPollChoice === 'girl' ? (
                          <CheckIcon className="w-3.5 h-3.5 text-pink-600 dark:text-pink-300" />
                        ) : (
                          <GenderEmblemIcon gender="girl" className="w-3.5 h-3.5 text-pink-600 dark:text-pink-300" />
                        )}
                        <span>Team Girl</span>
                      </button>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden flex">
                      <div className="bg-sky-500 dark:bg-sky-400 transition-all duration-300" style={{ width: `${boyPct}%` }} />
                      <div className="bg-pink-500 dark:bg-pink-400 transition-all duration-300" style={{ width: `${girlPct}%` }} />
                    </div>
                  </div>

                  {/* Style Selector for Demo */}
                  <div className="mb-4">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-white/50 font-semibold mb-2">
                      Choose a reveal animation to test
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {REVEAL_STYLES.map(s => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setDemoStyle(s.id)}
                          aria-pressed={demoStyle === s.id}
                          className={`rounded-xl py-2.5 px-1.5 text-center border text-xs font-semibold transition-all flex flex-col items-center justify-center gap-1 ${
                            demoStyle === s.id
                              ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-white dark:text-slate-900 dark:border-white shadow-sm'
                              : 'bg-slate-50 dark:bg-white/[0.06] text-slate-700 dark:text-white/75 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/15 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <RevealStyleIcon styleId={s.id} className="w-4 h-4" />
                          <span className="block text-[11px] truncate">{s.id === 'pop' ? 'Pop' : s.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Launch Full-Screen Demo */}
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => startDemo('boy')}
                      className="group rounded-2xl border border-sky-200 dark:border-sky-400/40 bg-sky-50 hover:bg-sky-100/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 py-3.5 px-2.5 sm:px-4 text-sky-900 dark:text-sky-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-all hover:scale-[1.01]"
                    >
                      <PlayIcon className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-300 group-hover:scale-110 transition-transform" />
                      <span>Try boy demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startDemo('girl')}
                      className="group rounded-2xl border border-pink-200 dark:border-pink-400/40 bg-pink-50 hover:bg-pink-100/90 dark:bg-pink-500/20 dark:hover:bg-pink-500/30 py-3.5 px-2.5 sm:px-4 text-pink-900 dark:text-pink-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-all hover:scale-[1.01]"
                    >
                      <PlayIcon className="w-3.5 h-3.5 shrink-0 text-pink-600 dark:text-pink-300 group-hover:scale-110 transition-transform" />
                      <span>Try girl demo</span>
                    </button>
                  </div>
                  {/* What unlocks with a free account */}
                  <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-white/85">
                        Unlock full customization free after sign-up:
                      </span>
                      <button
                        type="button"
                        onClick={() => goCreate('known')}
                        className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:underline whitespace-nowrap"
                      >
                        Customize yours →
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Custom MP3 music',
                        '4 color themes',
                        'Twins & triplets',
                        'Skin-tone emojis',
                        'Scheduled date & time',
                        'Guest password',
                      ].map(perk => (
                        <span
                          key={perk}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100/90 dark:bg-white/[0.07] border border-slate-200/80 dark:border-white/10 px-2.5 py-0.5 text-[10px] font-medium text-slate-600 dark:text-white/75"
                        >
                          <CheckIcon className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{perk}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Two Ways Section: Crystal-Clear Product Explanation */}
          <section id="two-ways" className="bg-white dark:bg-[#0e1526] border-y border-slate-200/80 dark:border-slate-800 py-16 sm:py-20 scroll-mt-16 transition-colors">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400 mb-2">
                  Two ways to celebrate
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-3">
                  Whether you already know or want to be surprised too.
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-base">
                  Choose the setup that fits your pregnancy. Both share the same live countdown, voting, music, and celebration.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Path 1: Already Know */}
                <div className="rounded-3xl border border-indigo-100 dark:border-indigo-900/70 bg-gradient-to-b from-indigo-50/50 to-white dark:from-indigo-950/45 dark:to-[#131b2e] p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 px-3 py-1 text-xs font-semibold mb-4">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Already know the gender
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                      Schedule a reveal party for family &amp; friends
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
                      Perfect when you already opened the envelope or NIPT results and want a magical moment to tell everyone, near or far.
                    </p>
                    <ol className="space-y-3.5 text-sm text-slate-700 dark:text-slate-300 mb-7">
                      {[
                        ['Select Boy, Girl, or Twins/Triplets', 'Even mixed Boy & Girl twins, saved and hidden from guests until go-time.'],
                        ['Schedule your exact party date & time', 'Or start live together whenever everyone joins, or let guests open anytime.'],
                        ['Share one link and celebrate together', 'Guests add it to their calendar, vote Team Boy vs. Girl, and watch the reveal unfold.'],
                      ].map(([title, desc], i) => (
                        <li key={title} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-slate-900 dark:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-900 dark:text-white block">{title}</strong>
                            <span className="text-slate-600 dark:text-slate-400 text-xs">{desc}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <button onClick={() => goCreate('known')} className="btn-primary w-full sm:w-auto self-start">
                    Schedule my reveal →
                  </button>
                </div>

                {/* Path 2: Secret Keeper */}
                <div className="rounded-3xl border border-pink-100 dark:border-pink-900/70 bg-gradient-to-b from-pink-50/45 to-white dark:from-pink-950/40 dark:to-[#131b2e] p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 dark:bg-pink-900/70 text-pink-800 dark:text-pink-200 px-3 py-1 text-xs font-semibold mb-4">
                      <ShieldLockIcon className="w-3.5 h-3.5" />
                      Want to be surprised too
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                      Keep it a secret with a Secret Keeper link
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
                      Don’t want to peek before the party? Give your private Secret Keeper link to your clinic, ultrasound tech, or trusted friend.
                    </p>
                    <ol className="space-y-3.5 text-sm text-slate-700 dark:text-slate-300 mb-7">
                      {[
                        ['Send your private Secret Keeper link', 'No app or login needed for your doctor or friend. Takes 10 seconds.'],
                        ['They pick & permanently lock the answer', 'Encrypted immediately. Your dashboard only shows “Ready” and never the answer.'],
                        ['Schedule or open your Reveal link at the party', 'You discover the surprise right alongside your family and friends!'],
                      ].map(([title, desc], i) => (
                        <li key={title} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-pink-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-900 dark:text-white block">{title}</strong>
                            <span className="text-slate-600 dark:text-slate-400 text-xs">{desc}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                  <button onClick={() => goCreate('surprise')} className="btn-secondary w-full sm:w-auto self-start">
                    Start with Secret Keeper →
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Feature Bento Grid */}
          <section id="features" className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20 scroll-mt-16">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400 mb-2">
                Thoughtful details
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-3">
                Everything you need for an unforgettable online reveal.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  Icon: ClockIcon,
                  tint: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-900/80',
                  title: 'Scheduled Countdown Lobby',
                  desc: 'Pick any date and time. Every guest sees a server-synced clock, adds the event to Google or Apple Calendar, and watches it unlock automatically.',
                },
                {
                  Icon: PollIcon,
                  tint: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-300 border-sky-100 dark:border-sky-900/80',
                  title: 'Team Boy vs. Team Girl Voting',
                  desc: 'Turn waiting time into party hype. Guests cast live predictions without creating an account, and winners get celebrated right after the reveal.',
                },
                {
                  Icon: FireworksIcon,
                  tint: 'bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-300 border-violet-100 dark:border-violet-900/80',
                  title: '4 Stunning Reveal Animations',
                  desc: 'Choose Rising Balloons, Mystery Balloon Pop, Golden Wax-Sealed Envelope, or Midnight Fireworks, paired with drumroll & custom MP3 music.',
                },
                {
                  Icon: () => <BabyCountIcon count={2} className="w-5 h-5" />,
                  tint: 'bg-pink-50 dark:bg-pink-950/70 text-pink-600 dark:text-pink-300 border-pink-100 dark:border-pink-900/80',
                  title: 'Single, Twins & Mixed Triplets',
                  desc: 'Expecting multiples? Reveal Twin Boys, Twin Girls, or Boy & Girl twins together with blended celebration themes.',
                },
                {
                  Icon: ImageCardIcon,
                  tint: 'bg-amber-50 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 border-amber-100 dark:border-amber-900/80',
                  title: 'Shareable Keepsake Card',
                  desc: 'Download a crisp announcement graphic right after the reveal to share on Instagram, WhatsApp, or family group chats.',
                },
                {
                  Icon: LeafIcon,
                  tint: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/80',
                  title: 'Private, Free & Eco-Friendly',
                  desc: 'Built by a Canadian couple for zero-waste celebrations. Encrypted answers, optional guest password, zero tracking cookies, and free forever.',
                },
              ].map(({ Icon, tint, title, desc }) => (
                <div key={title} className="studio-card p-6 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                  <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-4 ${tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white mb-2">{title}</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ */}
          <section id="questions" className="bg-white dark:bg-[#0e1526] border-t border-slate-200/80 dark:border-slate-800 py-16 sm:py-20 scroll-mt-16 transition-colors" aria-labelledby="questions-heading">
            <div className="max-w-3xl mx-auto px-5 sm:px-8">
              <h2 id="questions-heading" className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-8 text-center">
                Frequently asked questions
              </h2>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {[
                  [
                    'Can I use this if I already know the baby’s gender?',
                    'Yes! Choose “We already know” on your dashboard, pick Boy, Girl, or Twins/Triplets yourself, and schedule a reveal date & time (or start it live together) for family and friends.',
                  ],
                  [
                    'How does a Scheduled Reveal work for guests?',
                    'When you set a date and time, your guest link opens a live countdown lobby with an Add-to-Calendar button and Team Boy vs. Team Girl voting. When the clock hits zero, the reveal automatically begins for everyone waiting. Late guests can still open the link later and play their own surprise countdown.',
                  ],
                  [
                    'Will I accidentally see the answer if I use Secret Keeper mode?',
                    'Never. In Secret Keeper mode, the answer is encrypted and permanently locked by your doctor or friend. Your dashboard only shows that it’s ready, and trying a demo or preview never changes or exposes your real answer.',
                  ],
                  [
                    'Do you support twins or mixed boy & girl multiples?',
                    'Yes! Pick Twins or Triplets in your setup (or Customize settings), and you or your Secret Keeper can choose each baby’s gender individually, including Boy & Girl twins.',
                  ],
                  [
                    'Is it really 100% free and private?',
                    'Yes. All themes, animations, scheduled reveals, live voting, custom music, and keepsake cards are completely free with no ads or tracking cookies. Answers are encrypted and automatically deleted 60 days after reveal.',
                  ],
                ].map(([question, answer]) => (
                  <details key={question} className="group py-5">
                    <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-4 list-none">
                      <span>{question}</span>
                      <span className="text-slate-400 dark:text-slate-500 group-open:rotate-45 transition-transform text-xl leading-none" aria-hidden="true">+</span>
                    </summary>
                    <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm leading-relaxed pr-6">{answer}</p>
                  </details>
                ))}
              </div>

              <div className="text-center mt-14 rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-pink-50/85 dark:from-[#16203a] dark:via-[#141d35] dark:to-[#1d1736] border border-indigo-200/80 dark:border-indigo-500/25 text-slate-900 dark:text-white p-8 sm:p-10 shadow-studio dark:shadow-none">
                <h2 className="text-2xl sm:text-3xl font-bold mb-2">Ready for your big moment?</h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 max-w-md mx-auto">
                  Create your free reveal in under a minute. Schedule a party or send a Secret Keeper link.
                </p>
                <button
                  onClick={() => goCreate()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-full py-3.5 px-7 font-semibold text-sm sm:text-base shadow-sm transition-colors"
                >
                  {isAuthenticated ? 'Open my reveal' : 'Create my free reveal'}
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      <Footer />

      {/* Full-Screen Cinematic Demo Overlay */}
      <AnimatePresence>
        {demoActive && (
          <DemoOverlay
            step={demoStep}
            gender={demoGender}
            revealStyle={demoStyle}
            count={count}
            onClose={closeDemo}
            onMoreConfetti={() => triggerDemoConfetti(demoGender)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DemoOverlay({ step, gender, revealStyle, count, onClose, onMoreConfetti }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const close = useCallback(() => closeRef.current(), []);
  useDialog(dialogRef, true, close);

  const isBoy = gender === 'boy';
  const colors = isBoy ? THEME_COLORS.classic.boy : THEME_COLORS.classic.girl;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Reveal demo"
      className="fixed inset-0 z-50 overflow-y-auto reveal-stage"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        aria-label="Close demo"
        onClick={onClose}
        style={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
        className="fixed right-4 z-50 text-white/70 hover:text-white bg-black/30 hover:bg-black/50 rounded-full p-2.5 transition-all"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div
        style={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
        className="fixed left-4 z-50 bg-white/10 backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15"
      >
        Demo Mode
      </div>

      {step === 'countdown' && (
        <div className="min-h-viewport relative overflow-hidden flex items-center justify-center bg-[#0b1020]">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
          </div>
          <motion.div
            className="relative z-10 text-[11rem] md:text-[15rem] font-display font-extrabold text-white drop-shadow-2xl tabular-nums"
            key={count}
            initial={{ scale: 0.55, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            {count}
          </motion.div>
        </div>
      )}

      {step === 'opening' && (
        <RevealOpeningStage
          style={revealStyle}
          outcome={isBoy ? 'boy' : 'girl'}
          colors={[...colors, colors[0]]}
          openingBg={isBoy ? THEME_COLORS.classic.openingBgBoy : THEME_COLORS.classic.openingBgGirl}
          balloonPositions={DEMO_BALLOONS}
          particlePositions={DEMO_PARTICLES}
        />
      )}

      {step === 'reveal' && (
        <CelebrationStage
          outcome={isBoy ? 'boy' : 'girl'}
          genderList={[isBoy ? 'boy' : 'girl']}
          eyebrow="It's a"
          headline={isBoy ? 'BOY!' : 'GIRL!'}
          customMessage="Congratulations!"
          bgClass={
            isBoy
              ? 'from-blue-950 via-blue-900 to-cyan-950'
              : 'from-pink-950 via-rose-900 to-fuchsia-950'
          }
          glowClass={isBoy ? 'bg-sky-400/35' : 'bg-pink-400/35'}
          onMoreConfetti={onMoreConfetti}
          onClose={onClose}
        />
      )}
    </motion.div>
  );
}

export default Home;
