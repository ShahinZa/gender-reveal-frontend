import React from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import Footer from '../components/Footer';

function About() {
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
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">About Us</h1>
        <p className="text-slate-500 text-sm mb-8">The story behind babyreveal.party</p>

        <div className="space-y-5">
          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span aria-hidden="true">👋</span> Our Story
            </h2>
            <div className="space-y-3 text-slate-600 text-sm sm:text-base leading-relaxed">
              <p>
                Hi! We&apos;re a husband and wife team from Canada 🇨🇦, both PhD students in science — Computer Science and Biochemistry.
              </p>
              <p>
                When we were expecting, we wanted to share our gender reveal with family near and far, but realized that traditional reveals with single-use plastic confetti and balloons aren&apos;t eco-friendly — and leave remote loved ones out.
              </p>
              <p>
                So we built a joyful digital alternative: keep the secret or schedule a live reveal party, complete with countdowns, live voting, music, and zero waste.
              </p>
            </div>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span aria-hidden="true">🎁</span> Why Free?
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              Our family and friends loved it, so we shared it with expecting parents everywhere. No catch, no ads, no hidden fees — just a clean, magical tool for a once-in-a-lifetime moment.
            </p>
          </section>

          <section className="studio-card p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span aria-hidden="true">🌱</span> Eco-Friendly Celebrations
            </h2>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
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
