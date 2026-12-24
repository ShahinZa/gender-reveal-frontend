import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useAuth } from '../context/AuthContext';
import { useCountdown, useAudio } from '../hooks';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';
import RevealOpeningStage from '../components/RevealOpeningStage';
import useDialog from '../hooks/useDialog';
import { REVEAL_STYLES, THEME_COLORS } from '../constants/revealThemes';
import { generateBalloonPositions, generateParticlePositions } from '../utils/balloonUtils';

const DEMO_BALLOONS = generateBalloonPositions({ count: 16, colorCount: 5, seed: 112 });
const DEMO_PARTICLES = generateParticlePositions(14);

function Home() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, loading } = useAuth();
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
  const demoActiveRef = useRef(false);
  const openingTimeoutRef = useRef(null);
  const confettiFrameRef = useRef(null);

  useEffect(
    () => () => {
      demoActiveRef.current = false;
      clearTimeout(openingTimeoutRef.current);
      cancelAnimationFrame(confettiFrameRef.current);
      confetti.reset();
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
    confetti.reset();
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

  if (loading) {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center">
        <div className="w-9 h-9 border-[3px] border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-viewport bg-studio-bg text-slate-900 flex flex-col">
      {/* Subtle studio top radial tint */}
      <div className="relative overflow-x-clip flex-1">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[1100px] h-[520px] rounded-full opacity-60 blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse at 30% 40%, rgba(244,114,182,0.16), transparent 55%), radial-gradient(ellipse at 70% 40%, rgba(96,165,250,0.18), transparent 55%)',
          }}
        />

        {/* Navigation */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/75">
          <nav
            aria-label="Main navigation"
            className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4"
          >
            <a href="/" className="shrink-0">
              <BrandLogo />
            </a>

            <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
              <a href="#two-ways" className="hover:text-slate-900 transition-colors">
                How it works
              </a>
              <a href="#try-reveal" className="hover:text-slate-900 transition-colors">
                Live demo
              </a>
              <a href="#features" className="hover:text-slate-900 transition-colors">
                Features
              </a>
              <a href="#questions" className="hover:text-slate-900 transition-colors">
                FAQ
              </a>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/auth?mode=login')}
                className="min-h-10 px-4 rounded-full text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {isAuthenticated ? 'My reveal' : 'Sign in'}
              </button>
              {!isAuthenticated && (
                <button
                  onClick={() => goCreate()}
                  className="hidden sm:inline-flex items-center justify-center min-h-10 px-5 rounded-full bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 shadow-sm transition-all"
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
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900">
                <span className="font-medium">✓ You&apos;ve been signed out safely.</span>
                <button
                  type="button"
                  onClick={() => setSignedOutBanner(false)}
                  aria-label="Dismiss notice"
                  className="text-emerald-700 hover:text-emerald-950 font-semibold px-2"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-studio-sm mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                100% Free · No Ads · Eco-Friendly Digital Reveal
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-slate-900 leading-[1.08] tracking-tight mb-5">
                Keep the secret.
                <span className="block mt-1.5 gradient-text">Share the surprise.</span>
              </h1>

              <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-xl mb-7">
                Already know the gender and want to <strong className="font-semibold text-slate-900">schedule a live reveal party</strong> with friends &amp; family? Or want to <strong className="font-semibold text-slate-900">keep it a surprise for yourselves too</strong>? Set it up in 60 seconds.
              </p>

              {/* Two Clear Start Paths */}
              <div className="grid sm:grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => goCreate('known')}
                  className="group text-left rounded-2xl bg-slate-900 text-white p-4 sm:p-5 hover:bg-slate-800 shadow-studio transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                      📅 Most Popular
                    </span>
                    <span className="text-white/60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </div>
                  <span className="block font-display font-bold text-base mb-1">
                    We already know
                  </span>
                  <span className="block text-xs text-slate-300 leading-relaxed">
                    Pick Boy, Girl, or Twins &amp; schedule a live countdown party for guests.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => goCreate('surprise')}
                  className="group text-left rounded-2xl bg-white text-slate-900 border border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 p-4 sm:p-5 shadow-studio-sm transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-pink-600">
                      🤫 Secret Keeper
                    </span>
                    <span className="text-slate-400 group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </div>
                  <span className="block font-display font-bold text-base mb-1">
                    Surprise us too
                  </span>
                  <span className="block text-xs text-slate-600 leading-relaxed">
                    Send a private link to your doctor or friend. Stays hidden from you too.
                  </span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-slate-200/80 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="text-emerald-600">✓</span> 100% free — no card needed
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="text-emerald-600">✓</span> Encrypted &amp; optional password
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="text-emerald-600">✓</span> Guests need zero account
                </span>
              </div>
            </div>

            {/* Interactive Dark Stage Demo Preview Card */}
            <div id="try-reveal" className="lg:col-span-6 scroll-mt-20">
              <div className="rounded-[28px] bg-[#0b1020] text-white p-6 sm:p-7 shadow-studio-lg border border-slate-800/80 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-pink-500/20 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-blue-500/20 blur-3xl"
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-medium text-indigo-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Interactive Live Preview
                    </span>
                    <span className="text-[11px] text-white/50">14 friends waiting</span>
                  </div>

                  {/* Mini Scheduled Countdown Mock */}
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-4">
                    <p className="text-xs text-white/60 text-center mb-2">
                      Baby Jordan’s Big Reveal · Unlocks Saturday 6:00 PM
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-center mb-4">
                      {[
                        ['02', 'DAYS'],
                        ['06', 'HRS'],
                        ['14', 'MIN'],
                        ['38', 'SEC'],
                      ].map(([val, label]) => (
                        <div key={label} className="rounded-xl bg-white/[0.08] py-2 border border-white/10">
                          <div className="font-display font-bold text-lg sm:text-xl tabular-nums">{val}</div>
                          <div className="text-[9px] tracking-widest text-white/45">{label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Mini Live Poll */}
                    <div className="flex items-center justify-between text-[11px] text-white/65 mb-2">
                      <span>Try voting right here:</span>
                      <span className="tabular-nums">{boyPct}% Boy · {girlPct}% Girl</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mb-2.5">
                      <button
                        type="button"
                        onClick={() => setDemoPollChoice('boy')}
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border transition-all ${
                          demoPollChoice === 'boy'
                            ? 'bg-blue-500/30 border-blue-400 text-blue-100'
                            : 'bg-white/[0.05] border-white/15 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        💙 Team Boy
                      </button>
                      <button
                        type="button"
                        onClick={() => setDemoPollChoice('girl')}
                        className={`rounded-xl py-2 px-3 text-xs font-semibold border transition-all ${
                          demoPollChoice === 'girl'
                            ? 'bg-pink-500/30 border-pink-400 text-pink-100'
                            : 'bg-white/[0.05] border-white/15 text-white/80 hover:bg-white/10'
                        }`}
                      >
                        💗 Team Girl
                      </button>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden flex">
                      <div className="bg-blue-500 transition-all duration-300" style={{ width: `${boyPct}%` }} />
                      <div className="bg-pink-500 transition-all duration-300" style={{ width: `${girlPct}%` }} />
                    </div>
                  </div>

                  {/* Style Selector for Demo */}
                  <div className="mb-4">
                    <p className="text-[11px] uppercase tracking-wider text-white/45 font-semibold mb-2">
                      Pick an animation style to preview
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {REVEAL_STYLES.map(s => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setDemoStyle(s.id)}
                          aria-pressed={demoStyle === s.id}
                          className={`rounded-xl py-2 px-1.5 text-center border text-xs font-medium transition-all ${
                            demoStyle === s.id
                              ? 'bg-white text-slate-900 border-white'
                              : 'bg-white/[0.06] text-white/75 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <span className="block text-base leading-none mb-1" aria-hidden="true">{s.emoji}</span>
                          <span className="block text-[11px] truncate">{s.id === 'pop' ? 'Pop' : s.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Launch Full-Screen Demo */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => startDemo('boy')}
                      className="rounded-2xl border border-blue-400/35 bg-blue-500/15 hover:bg-blue-500/25 py-3.5 px-4 text-blue-100 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                    >
                      <span aria-hidden="true" className="text-xl">👦</span>
                      Try boy demo
                    </button>
                    <button
                      type="button"
                      onClick={() => startDemo('girl')}
                      className="rounded-2xl border border-pink-400/35 bg-pink-500/15 hover:bg-pink-500/25 py-3.5 px-4 text-pink-100 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                    >
                      <span aria-hidden="true" className="text-xl">👧</span>
                      Try girl demo
                    </button>
                  </div>
                  <p className="text-white/45 text-[11px] text-center mt-3">
                    Just a demo — it won’t create or reveal your own surprise.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Two Ways Section — Crystal-Clear Product Explanation */}
          <section id="two-ways" className="bg-white border-y border-slate-200/80 py-16 sm:py-20 scroll-mt-16">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 mb-2">
                  Two ways to celebrate
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
                  Whether you already know or want to be surprised too.
                </h2>
                <p className="text-slate-600 text-base">
                  Choose the setup that fits your pregnancy — both share the same live countdown, voting, music, and celebration.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Path 1: Already Know */}
                <div className="rounded-3xl border border-indigo-100 bg-gradient-to-b from-indigo-50/50 to-white p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 text-indigo-800 px-3 py-1 text-xs font-semibold mb-4">
                      📅 Already know the gender
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">
                      Schedule a reveal party for family &amp; friends
                    </h3>
                    <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                      Perfect when you already opened the envelope or NIPT results and want a magical moment to tell everyone — near or far.
                    </p>
                    <ol className="space-y-3.5 text-sm text-slate-700 mb-7">
                      {[
                        ['Select Boy, Girl, or Twins/Triplets', 'Even mixed Boy & Girl twins — saved and hidden from guests until go-time.'],
                        ['Schedule your exact party date & time', 'Or start live together whenever everyone joins, or let guests open anytime.'],
                        ['Share one link — celebrate together', 'Guests add it to their calendar, vote Team Boy vs. Girl, and watch the reveal unfold.'],
                      ].map(([title, desc], i) => (
                        <li key={title} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-900 block">{title}</strong>
                            <span className="text-slate-600 text-xs">{desc}</span>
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
                <div className="rounded-3xl border border-pink-100 bg-gradient-to-b from-pink-50/45 to-white p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-pink-100 text-pink-800 px-3 py-1 text-xs font-semibold mb-4">
                      🤫 Want to be surprised too
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">
                      Keep it a secret with a Secret Keeper link
                    </h3>
                    <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                      Don’t want to peek before the party? Give your private Secret Keeper link to your clinic, ultrasound tech, or trusted friend.
                    </p>
                    <ol className="space-y-3.5 text-sm text-slate-700 mb-7">
                      {[
                        ['Send your private Secret Keeper link', 'No app or login needed for your doctor or friend — takes 10 seconds.'],
                        ['They pick & permanently lock the answer', 'Encrypted immediately. Your dashboard only shows “Ready” — never the answer.'],
                        ['Schedule or open your Reveal link at the party', 'You discover the surprise right alongside your family and friends!'],
                      ].map(([title, desc], i) => (
                        <li key={title} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-pink-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <span>
                            <strong className="font-semibold text-slate-900 block">{title}</strong>
                            <span className="text-slate-600 text-xs">{desc}</span>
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
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600 mb-2">
                Thoughtful details
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-3">
                Everything you need for an unforgettable online reveal.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                ['⏳', 'Scheduled Countdown Lobby', 'Pick any date and time. Every guest sees a server-synced clock, adds the event to Google or Apple Calendar, and watches it unlock automatically.'],
                ['🗳️', 'Team Boy vs. Team Girl Voting', 'Turn waiting time into party hype. Guests cast live predictions without creating an account, and winners get celebrated right after the reveal.'],
                ['🎆', '4 Stunning Reveal Animations', 'Choose Rising Balloons, Mystery Balloon Pop, Golden Wax-Sealed Envelope, or Midnight Fireworks — paired with drumroll & custom MP3 music.'],
                ['👶👶', 'Single, Twins & Mixed Triplets', 'Expecting multiples? Reveal Twin Boys, Twin Girls, or Boy & Girl twins together with blended celebration themes.'],
                ['🖼️', 'Shareable Keepsake Card', 'Download a crisp announcement graphic right after the reveal to share on Instagram, WhatsApp, or family group chats.'],
                ['🌱', 'Private, Free & Eco-Friendly', 'Built by a Canadian couple for zero-waste celebrations. Encrypted answers, optional guest password, zero tracking cookies, and free forever.'],
              ].map(([icon, title, desc]) => (
                <div key={title} className="studio-card p-6 hover:border-slate-300 transition-colors">
                  <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-xl whitespace-nowrap mb-4" aria-hidden="true">
                    {icon}
                  </div>
                  <h3 className="font-bold text-base text-slate-900 mb-2">{title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ */}
          <section id="questions" className="bg-white border-t border-slate-200/80 py-16 sm:py-20 scroll-mt-16" aria-labelledby="questions-heading">
            <div className="max-w-3xl mx-auto px-5 sm:px-8">
              <h2 id="questions-heading" className="text-2xl sm:text-3xl font-bold text-slate-900 mb-8 text-center">
                Frequently asked questions
              </h2>

              <div className="divide-y divide-slate-200 border-y border-slate-200">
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
                    'Yes! Pick Twins or Triplets in your setup (or Customize settings), and you or your Secret Keeper can choose each baby’s gender individually — including Boy & Girl twins.',
                  ],
                  [
                    'Is it really 100% free and private?',
                    'Yes. All themes, animations, scheduled reveals, live voting, custom music, and keepsake cards are completely free with no ads or tracking cookies. Answers are encrypted and automatically deleted 60 days after reveal.',
                  ],
                ].map(([question, answer]) => (
                  <details key={question} className="group py-5">
                    <summary className="cursor-pointer font-semibold text-slate-900 flex items-center justify-between gap-4 list-none">
                      <span>{question}</span>
                      <span className="text-slate-400 group-open:rotate-45 transition-transform text-xl leading-none" aria-hidden="true">+</span>
                    </summary>
                    <p className="mt-3 text-slate-600 text-sm leading-relaxed pr-6">{answer}</p>
                  </details>
                ))}
              </div>

              <div className="text-center mt-14 rounded-3xl bg-slate-900 text-white p-8 sm:p-10">
                <h2 className="text-2xl sm:text-3xl font-bold mb-2">Ready for your big moment?</h2>
                <p className="text-slate-300 text-sm mb-6 max-w-md mx-auto">
                  Create your free reveal in under a minute — schedule a party or send a Secret Keeper link.
                </p>
                <button
                  onClick={() => goCreate()}
                  className="bg-white text-slate-900 rounded-full py-3.5 px-7 font-semibold text-sm sm:text-base hover:bg-slate-100 transition-colors"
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
        className="fixed top-4 right-4 z-50 text-white/70 hover:text-white bg-black/30 hover:bg-black/50 rounded-full p-2.5 transition-all"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="fixed top-4 left-4 z-50 bg-white/10 backdrop-blur-sm text-white/85 text-xs font-medium px-3 py-1.5 rounded-full border border-white/15">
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
        <div
          className={`min-h-viewport relative overflow-hidden flex items-center justify-center ${
            isBoy
              ? 'bg-gradient-to-br from-blue-900 via-blue-800 to-cyan-900'
              : 'bg-gradient-to-br from-pink-900 via-pink-800 to-rose-900'
          }`}
        >
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className={`absolute top-20 left-10 w-72 h-72 ${isBoy ? 'bg-blue-400/30' : 'bg-pink-400/30'} rounded-full blur-3xl animate-pulse`} />
            <div className={`absolute bottom-20 right-10 w-96 h-96 ${isBoy ? 'bg-cyan-400/30' : 'bg-rose-400/30'} rounded-full blur-3xl animate-pulse`} />
          </div>

          <div className="relative z-10 text-center px-4 py-20">
            <motion.p
              className={`text-2xl md:text-3xl font-medium mb-4 ${isBoy ? 'text-blue-200' : 'text-pink-200'}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
            >
              It&apos;s a
            </motion.p>

            <motion.div
              className="text-9xl md:text-[12rem] mb-6"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.18, 1] }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
            >
              {isBoy ? '👦' : '👧'}
            </motion.div>

            <motion.h1
              className={`text-6xl md:text-8xl font-extrabold mb-7 ${isBoy ? 'text-blue-50' : 'text-pink-50'}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              {isBoy ? 'BOY!' : 'GIRL!'}
            </motion.h1>

            <div className="flex justify-center gap-4 mb-8">
              {(isBoy ? ['💙', '⭐', '💙', '⭐', '💙'] : ['💗', '⭐', '💗', '⭐', '💗']).map((emoji, i) => (
                <motion.span
                  key={i}
                  className="text-3xl md:text-4xl"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.25 + i * 0.08 }}
                >
                  {emoji}
                </motion.span>
              ))}
            </div>

            <motion.p
              className={`text-3xl md:text-4xl font-script mb-10 ${isBoy ? 'text-blue-100' : 'text-pink-100'}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Congratulations!
            </motion.p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                className="py-3.5 px-7 rounded-full font-semibold text-base bg-white text-slate-900 hover:bg-slate-100 transition-all"
                onClick={onMoreConfetti}
              >
                More Confetti!
              </button>
              <button
                className="py-3.5 px-7 rounded-full font-semibold text-base bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-all"
                onClick={onClose}
              >
                Close Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default Home;
