import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';

function Disclaimer() {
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
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">Terms of Service &amp; Disclaimer</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">Last updated: December 2026</p>

        <div className="space-y-5">
          {[
            ['Agreement to Terms', 'By creating an account or using babyreveal.party, you confirm you are at least 18 years of age and agree to these terms.'],
            ['Service Provided As-Is', 'This free service is provided "as is" and "as available" without warranties of any kind. We recommend running a quick preview before your party to verify sound and animations on your device.'],
            ['Limitation of Liability', 'To the maximum extent permitted by law, babyreveal.party and its creators are not liable for any indirect, incidental, or consequential damages arising from your use of the service. Aggregate liability is limited to $0.00.'],
            ['Service Changes', 'We may update or discontinue features over time to keep the service fast, secure, and free for families worldwide.'],
          ].map(([title, body]) => (
            <section key={title} className="studio-card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{title}</h2>
              <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed">{body}</p>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Disclaimer;
