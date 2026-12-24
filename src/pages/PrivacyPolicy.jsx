import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';

function PrivacyPolicy() {
  return (
    <div className="min-h-viewport bg-studio-bg text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            ← Back home
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-5 sm:px-8 py-12">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">Privacy Policy</h1>
        <p className="text-slate-500 text-sm mb-8">Last updated: December 2026</p>

        <div className="space-y-5">
          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Our Commitment to Your Privacy</h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              At babyreveal.party, your personal moments stay personal. We do not use tracking cookies, third-party analytics scripts, ad networks, or behavioral profiling — and we never sell or rent your data.
            </p>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3">What We Collect</h2>
            <ul className="space-y-3 text-slate-600 text-sm sm:text-base leading-relaxed">
              <li><strong className="text-slate-900">Email &amp; hashed password:</strong> Used strictly to sign in and host your reveal. We do not send marketing emails.</li>
              <li><strong className="text-slate-900">Encrypted gender selection:</strong> Encrypted at rest and automatically deleted 60 days after your reveal.</li>
              <li><strong className="text-slate-900">Anonymous guest votes:</strong> Team Boy / Team Girl predictions use a random browser identifier with no personal information.</li>
              <li><strong className="text-slate-900">Essential infrastructure:</strong> Cloudflare and hosting providers may process standard operational logs and security cookies to protect service availability.</li>
            </ul>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3">Contact Us</h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Questions or account deletion requests? Email{' '}
              <a href="mailto:privacy@babyreveal.party" className="text-indigo-600 underline hover:text-indigo-700">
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
