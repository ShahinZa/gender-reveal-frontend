import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import { HeartSolidIcon, GiftIcon, LeafIcon } from '../components/Icons';

function About() {
  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <header className="bg-white dark:bg-[#0e1526] border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link to="/" className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
              ← <span className="hidden sm:inline">Back </span>Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-5 sm:px-8 py-12">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">About Us</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">The story behind babyreveal.party</p>

        <div className="space-y-5">
          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <HeartSolidIcon className="w-4 h-4" />
              </span>
              Our Story
            </h2>
            <div className="space-y-3 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              <p>
                Hi! We&apos;re a husband and wife team from Canada, both PhD students in science (Computer Science and Biochemistry).
              </p>
              <p>
                When we were expecting, we wanted to share our gender reveal with family near and far, but realized that traditional reveals with single-use plastic confetti and balloons aren&apos;t eco-friendly and leave remote loved ones out.
              </p>
              <p>
                So we built a joyful digital alternative: keep the secret or schedule a live reveal party, complete with countdowns, live voting, music, and zero waste.
              </p>
            </div>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <GiftIcon className="w-4 h-4" />
              </span>
              Why Free?
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              Our family and friends loved it, so we shared it with expecting parents everywhere. No catch, no ads, and no hidden fees: just a clean, magical tool for a once-in-a-lifetime moment.
            </p>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <LeafIcon className="w-4 h-4" />
              </span>
              Eco-Friendly Celebrations
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              Traditional gender reveals often leave behind balloons and plastic confetti that harm wildlife. Going digital keeps all the suspense and excitement without leaving a trace on the planet.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default About;
