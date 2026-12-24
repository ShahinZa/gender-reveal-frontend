import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';

function Disclaimer() {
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
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">Terms of Service &amp; Disclaimer</h1>
        <p className="text-slate-500 text-sm mb-8">Last updated: December 2026</p>

        <div className="space-y-5">
          {[
            ['Agreement to Terms', 'By creating an account or using babyreveal.party, you confirm you are at least 18 years of age and agree to these terms.'],
            ['Service Provided As-Is', 'This free service is provided "as is" and "as available" without warranties of any kind. We recommend running a quick preview before your party to verify sound and animations on your device.'],
            ['Limitation of Liability', 'To the maximum extent permitted by law, babyreveal.party and its creators are not liable for any indirect, incidental, or consequential damages arising from your use of the service. Aggregate liability is limited to $0.00.'],
            ['Service Changes', 'We may update or discontinue features over time to keep the service fast, secure, and free for families worldwide.'],
          ].map(([title, body]) => (
            <section key={title} className="studio-card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-slate-900 mb-2">{title}</h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{body}</p>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Disclaimer;
