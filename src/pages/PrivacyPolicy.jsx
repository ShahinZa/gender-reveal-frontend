import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';

function PrivacyPolicy() {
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
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">Privacy Policy</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">Last updated: December 2026</p>

        <div className="space-y-5">
          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">Our Commitment to Your Privacy</h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              At babyreveal.party, your personal moments stay personal. We do not use tracking cookies, third-party analytics scripts, ad networks, or behavioral profiling, and we never sell or rent your data.
            </p>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">What We Collect</h2>
            <ul className="space-y-3 text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              <li><strong className="text-slate-900 dark:text-white">Email &amp; hashed password:</strong> Used strictly to sign in and host your reveal. We do not send marketing emails.</li>
              <li><strong className="text-slate-900 dark:text-white">Encrypted gender selection:</strong> Encrypted at rest and automatically deleted 60 days after your reveal.</li>
              <li><strong className="text-slate-900 dark:text-white">Guest votes &amp; optional names:</strong> Team Boy / Team Girl predictions use a signed random device cookie to ensure one vote per device, plus an optional display name only if you choose to enter one.</li>
              <li><strong className="text-slate-900 dark:text-white">Optional dashboard feedback:</strong> If you submit feedback from your dashboard, we store your message and optional rating to improve the service. Your email is attached only when you keep the follow-up checkbox selected, and deleting your account removes feedback linked to it.</li>
              <li><strong className="text-slate-900 dark:text-white">Essential infrastructure:</strong> Cloudflare and hosting providers may process standard operational logs and security cookies to protect service availability.</li>
            </ul>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">Contact Us</h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">
              Questions or account deletion requests? Email{' '}
              <a href="mailto:privacy@babyreveal.party" className="text-indigo-600 dark:text-indigo-400 underline hover:text-indigo-700 dark:hover:text-indigo-300">
                privacy@babyreveal.party
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default PrivacyPolicy;
