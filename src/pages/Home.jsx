import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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

const HERO_GLOW_STYLE = {
  background:
    'radial-gradient(ellipse 42% 55% at 28% 35%, rgba(244,114,182,0.14), transparent 70%), radial-gradient(ellipse 42% 55% at 72% 35%, rgba(99,102,241,0.15), transparent 70%)',
};

const DEMO_CARD_GLOW_STYLE = {
  background:
    'radial-gradient(circle 220px at 92% 6%, rgba(244,114,182,0.12), transparent 70%), radial-gradient(circle 220px at 8% 96%, rgba(56,189,248,0.12), transparent 70%)',
};

const COUNTDOWN_GLOW_STYLE = {
  background:
    'radial-gradient(circle 260px at 26% 28%, rgba(236,72,153,0.18), transparent 70%), radial-gradient(circle 280px at 76% 74%, rgba(59,130,246,0.18), transparent 70%)',
};

const HOW_IT_WORKS_STEPS = {
  known: {
    cta: 'Schedule my reveal',
    steps: [
      {
        title: 'Set the answer',
        desc: 'Pick Boy, Girl, Twins, or Triplets. Encrypted and hidden until reveal.',
      },
      {
        title: 'Choose when to reveal',
        desc: 'Set a party date and time, start everyone live together, or let guests open anytime.',
      },
      {
        title: 'Share one link',
        desc: 'Guests vote, send live hearts, and save a keepsake card with no account needed.',
      },
    ],
  },
  surprise: {
    cta: 'Get my Secret Keeper link',
    steps: [
      {
        title: 'Send your Secret Keeper link',
        desc: 'Share one private link with your doctor, clinic, or friend. No login required.',
      },
      {
        title: 'They lock the answer',
        desc: 'Encrypted immediately and hidden from you too, including surprise twins.',
      },
      {
        title: 'Find out together',
        desc: 'Schedule your countdown or tap Reveal Now to celebrate live with everyone.',
      },
    ],
  },
};

const HIGHLIGHTS = [
  {
    Icon: LeafIcon,
    tint: 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/80',
    title: 'Always free, encrypted & zero trackers',
    desc: 'No ads, no tracking cookies, and no single-use plastic waste. Add an optional guest password anytime.',
  },
  {
    Icon: ClockIcon,
    tint: 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 border-indigo-100 dark:border-indigo-900/80',
    title: 'Synced countdown & calendar invites',
    desc: 'Server-synced clock across every time zone with 1-tap Google and Apple Calendar invites.',
  },
  {
    Icon: PollIcon,
    tint: 'bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-300 border-sky-100 dark:border-sky-900/80',
    title: 'Live voting & heart reactions',
    desc: 'Guests cast Team Boy vs. Team Girl guesses, share their name, and react live without signing up.',
  },
  {
    Icon: FireworksIcon,
    tint: 'bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-300 border-violet-100 dark:border-violet-900/80',
    title: 'Custom themes, twins & keepsake card',
    desc: '4 animations, 4 color themes, twins and triplets, custom MP3 music, and an instant download card.',
  },
];

const FAQS = [
  [
    'Is it really always free, private, and ad-free?',
    'Yes. Every feature is 100% free forever with no ads, no tracking cookies, and no analytics trackers. Answers are encrypted and automatically deleted 60 days after your reveal.',
  ],
  [
    'Can I use this if I already know the baby’s gender?',
    'Yes. Choose "We already know", pick Boy, Girl, Twins, or Triplets, and schedule a live countdown party or share a link for guests to open anytime.',
  ],
  [
    'Will I accidentally see the answer in Secret Keeper mode?',
    'Never. Your doctor or friend locks the answer on a separate Secret Keeper link. Your dashboard only shows that it is ready, and even twins stay hidden in voting by default so nothing gets spoiled.',
  ],
  [
    'Do my guests need an account or app?',
    'No. Guests simply tap your link in any browser to join the countdown, vote Team Boy or Team Girl, send live hearts, and save the keepsake card.',
  ],
];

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
  const [howTab, setHowTab] = useState('known');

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
        particleCount: 90,
        spread: 100,
        origin: { y: 0.6 },
        colors,
      });

      cancelAnimationFrame(confettiFrameRef.current);
      const end = Date.now() + 2400;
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
  const activeHow = HOW_IT_WORKS_STEPS[howTab];

  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <div className="relative overflow-x-clip flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-85 dark:opacity-70"
          style={HERO_GLOW_STYLE}
        />

        {/* Navigation */}
        <header className="sticky top-0 z-30 bg-white/85 dark:bg-[#0b1020]/85 sm:backdrop-blur-md border-b border-slate-200/75 dark:border-slate-800/90 transition-colors">
          <nav
            aria-label="Main navigation"
            className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4"
          >
            <Link to="/" className="shrink-0">
              <BrandLogo />
            </Link>

            <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
              <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                How it works
              </a>
              <a href="#try-reveal" className="hover:text-slate-900 dark:hover:text-white transition-colors">
                Live demo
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

          {/* Clean, Spacious Google-Style Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-studio-sm dark:shadow-none mb-5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Always free · Encrypted · No ads or trackers
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-slate-900 dark:text-white leading-[1.08] tracking-tight mb-4">
                Keep the secret.
                <span className="block mt-1.5 gradient-text">Share the surprise.</span>
              </h1>

              <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed max-w-lg mb-7">
                Schedule a live online gender reveal with family and friends, or let a doctor lock the answer so you&apos;re surprised too.
              </p>

              {/* Two Clean Start Paths */}
              <div className="grid sm:grid-cols-2 gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => goCreate('known')}
                  className="group text-left rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-violet-50/90 dark:from-indigo-600 dark:via-indigo-600 dark:to-violet-600 text-slate-900 dark:text-white border-2 border-indigo-200/90 dark:border-indigo-400/35 p-4 sm:p-5 hover:border-indigo-400 hover:shadow-studio-lg dark:hover:from-indigo-500 dark:hover:to-violet-500 shadow-studio transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-100">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      Host a party
                    </span>
                    <span className="text-indigo-500 dark:text-white/85 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </div>
                  <span className="block font-display font-bold text-base text-slate-900 dark:text-white mb-1">
                    We already know
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-indigo-100/90 leading-relaxed">
                    Set the gender and schedule a live countdown reveal.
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
                    Send a private link to your doctor or trusted friend.
                  </span>
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set up in 60 seconds · Guests need no account · Zero plastic waste
              </p>
            </div>

            {/* Streamlined Interactive Demo Card */}
            <div id="try-reveal" className="lg:col-span-6 scroll-mt-20">
              <div className="rounded-[28px] bg-white dark:bg-[#11192e] text-slate-900 dark:text-white p-5 sm:p-6 shadow-[0_24px_65px_-20px_rgba(79,70,229,0.16)] dark:shadow-[0_28px_70px_-18px_rgba(15,23,42,0.55)] border border-slate-200/90 dark:border-indigo-500/30 relative overflow-hidden transition-colors">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={DEMO_CARD_GLOW_STYLE} />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/20 border border-indigo-200/80 dark:border-indigo-400/35 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-100">
                      <SparklesIcon className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                      Interactive Demo
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-white/60">
                      No sign-up needed
                    </span>
                  </div>

                  {/* Compact Live Countdown + Mini Poll */}
                  <div className="rounded-2xl bg-slate-50/90 dark:bg-white/[0.06] border border-slate-200/85 dark:border-white/15 p-4 mb-3.5">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white/90 truncate">
                        Our Little One’s Reveal
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                        Live preview
                      </span>
                    </div>

                    <div aria-label="Live demo countdown" className="grid grid-cols-4 gap-2 text-center mb-3.5">
                      {[
                        [demoClock.days, 'DAYS'],
                        [demoClock.hours, 'HRS'],
                        [demoClock.minutes, 'MIN'],
                        [demoClock.seconds, 'SEC'],
                      ].map(([val, label], idx) => (
                        <div
                          key={label}
                          className={`rounded-xl py-2 border transition-colors ${
                            idx === 3
                              ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-200 dark:border-indigo-400/35'
                              : 'bg-white dark:bg-white/[0.08] border-slate-200/90 dark:border-white/10'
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
                          <div className="text-[9px] font-semibold tracking-[0.14em] text-slate-400 dark:text-white/50">
                            {label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-white/65 mb-2">
                      <span>{demoPollChoice ? 'Sample vote counted' : 'Try guest voting'}</span>
                      <span className="tabular-nums font-semibold text-slate-700 dark:text-white/80">
                        {boyPct}% Boy · {girlPct}% Girl
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setDemoPollChoice('boy')}
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all ${
                          demoPollChoice === 'boy'
                            ? 'bg-sky-50 dark:bg-sky-500/25 border-sky-400 text-sky-900 dark:text-sky-100'
                            : 'bg-white dark:bg-white/[0.05] border-slate-200 dark:border-white/15 text-slate-700 dark:text-white/85 hover:bg-sky-50/60 dark:hover:bg-white/10'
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
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all ${
                          demoPollChoice === 'girl'
                            ? 'bg-pink-50 dark:bg-pink-500/25 border-pink-400 text-pink-900 dark:text-pink-100'
                            : 'bg-white dark:bg-white/[0.05] border-slate-200 dark:border-white/15 text-slate-700 dark:text-white/85 hover:bg-pink-50/60 dark:hover:bg-white/10'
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

                  {/* Compact Animation Style Row */}
                  <div className="grid grid-cols-4 gap-1.5 mb-3.5" role="group" aria-label="Demo animation style">
                    {REVEAL_STYLES.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setDemoStyle(s.id)}
                        aria-pressed={demoStyle === s.id}
                        className={`rounded-xl py-2 px-1.5 text-center border text-xs font-semibold transition-all flex flex-col items-center justify-center gap-1 ${
                          demoStyle === s.id
                            ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-white dark:text-slate-900 dark:border-white shadow-sm'
                            : 'bg-slate-50 dark:bg-white/[0.06] text-slate-700 dark:text-white/75 border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/15'
                        }`}
                      >
                        <RevealStyleIcon styleId={s.id} className="w-4 h-4" />
                        <span className="block text-[11px] truncate">{s.id === 'pop' ? 'Pop' : s.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Launch Demo Buttons */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => startDemo('boy')}
                      className="group rounded-2xl border border-sky-200 dark:border-sky-400/40 bg-sky-50 hover:bg-sky-100/90 dark:bg-sky-500/20 dark:hover:bg-sky-500/30 py-3 px-3 text-sky-900 dark:text-sky-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all"
                    >
                      <PlayIcon className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-300" />
                      <span>Try boy demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startDemo('girl')}
                      className="group rounded-2xl border border-pink-200 dark:border-pink-400/40 bg-pink-50 hover:bg-pink-100/90 dark:bg-pink-500/20 dark:hover:bg-pink-500/30 py-3 px-3 text-pink-900 dark:text-pink-50 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all"
                    >
                      <PlayIcon className="w-3.5 h-3.5 shrink-0 text-pink-600 dark:text-pink-300" />
                      <span>Try girl demo</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-white/55 text-center mt-3">
                    Sample preview only. Free accounts unlock themes, twins, custom music, and scheduling.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Calm 2-Tab "How It Works" Section (3 short steps) */}
          <section
            id="how-it-works"
            className="bg-white dark:bg-[#0e1526] border-y border-slate-200/80 dark:border-slate-800 py-14 sm:py-16 scroll-mt-16 transition-colors"
          >
            <div className="max-w-5xl mx-auto px-5 sm:px-8">
              <div className="text-center max-w-xl mx-auto mb-8">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400 mb-2">
                  How it works
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-5">
                  Two simple ways to celebrate
                </h2>

                <div
                  role="tablist"
                  aria-label="Choose a celebration path"
                  className="inline-grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={howTab === 'known'}
                    onClick={() => setHowTab('known')}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                      howTab === 'known'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-studio-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    If you already know
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={howTab === 'surprise'}
                    onClick={() => setHowTab('surprise')}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                      howTab === 'surprise'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-studio-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    If you want a surprise
                  </button>
                </div>
              </div>

              <ol className="grid md:grid-cols-3 gap-4 sm:gap-5 mb-8">
                {activeHow.steps.map((item, idx) => (
                  <li
                    key={item.title}
                    className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-[#131b2e] p-5 sm:p-6"
                  >
                    <span
                      className={`w-7 h-7 rounded-full text-white text-xs font-bold inline-flex items-center justify-center mb-3.5 ${
                        howTab === 'known' ? 'bg-indigo-600' : 'bg-pink-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white mb-1.5">{item.title}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                  </li>
                ))}
              </ol>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => goCreate(howTab)}
                  className="btn-primary text-sm sm:text-base py-3 px-7"
                >
                  {activeHow.cta} →
                </button>
              </div>
            </div>
          </section>

          {/* Compact 4-Card Highlights */}
          <section className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
            <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
              {HIGHLIGHTS.map(({ Icon, tint, title, desc }) => (
                <div key={title} className="studio-card p-5 sm:p-6 flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white mb-1">{title}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Crisp FAQ + Calm Final CTA */}
          <section
            id="questions"
            className="bg-white dark:bg-[#0e1526] border-t border-slate-200/80 dark:border-slate-800 py-14 sm:py-16 scroll-mt-16 transition-colors"
            aria-labelledby="questions-heading"
          >
            <div className="max-w-2xl mx-auto px-5 sm:px-8">
              <h2 id="questions-heading" className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 text-center">
                Common questions
              </h2>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                {FAQS.map(([question, answer]) => (
                  <details key={question} className="group py-4">
                    <summary className="cursor-pointer font-semibold text-sm sm:text-base text-slate-900 dark:text-white flex items-center justify-between gap-4 list-none">
                      <span>{question}</span>
                      <span className="text-slate-400 dark:text-slate-500 group-open:rotate-45 transition-transform text-xl leading-none" aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className="mt-2.5 text-slate-600 dark:text-slate-300 text-sm leading-relaxed pr-6">{answer}</p>
                  </details>
                ))}
              </div>

              <div className="text-center mt-12">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  Ready to share the news?
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm mb-6">
                  Always free, encrypted, and zero ads or trackers.
                </p>
                <button
                  onClick={() => goCreate()}
                  className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 rounded-full py-3.5 px-8 font-semibold text-sm sm:text-base shadow-sm transition-colors"
                >
                  {isAuthenticated ? 'Open my reveal' : 'Create free reveal'}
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
        className="fixed right-4 z-50 text-white/75 hover:text-white bg-black/35 hover:bg-black/55 rounded-full p-2.5 transition-all"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div
        style={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
        className="fixed left-4 z-50 bg-white/10 sm:backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15"
      >
        Demo Mode
      </div>

      {step === 'countdown' && (
        <div className="min-h-viewport relative overflow-hidden flex items-center justify-center bg-[#0b1020]">
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={COUNTDOWN_GLOW_STYLE} />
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
