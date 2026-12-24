import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { genderService } from '../api';
import { Card, Spinner, Alert } from '../components/common';
import BrandLogo from '../components/BrandLogo';
import ThemeToggle from '../components/ThemeToggle';
import {
  LockIcon,
  AlertTriangleIcon,
  ShieldLockIcon,
  GenderEmblemIcon,
  BabyCountIcon,
} from '../components/Icons';
import { BABY_COUNT_OPTIONS, summarizeGenderOutcome } from '../constants/revealThemes';

function DoctorPage() {
  const { code } = useParams();

  const [step, setStep] = useState('loading');
  const [selectedGenders, setSelectedGenders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [babyCount, setBabyCount] = useState(1);
  // Default to keeping twins/triplets hidden before reveal so neither parents nor guests get spoiled early
  const [hideMultiples, setHideMultiples] = useState(true);

  useEffect(() => {
    checkStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const checkStatus = async () => {
    setStep('loading');
    setError('');
    try {
      const data = await genderService.getStatusByCode(code);

      if (!data.isDoctor) {
        setError('This is not a valid Secret Keeper link.');
        setStep('error');
        return;
      }

      if (data.isSet) {
        setUserInfo(data);
        setStep('locked');
      } else {
        const count = data.babyCount || 1;
        setUserInfo(data);
        setBabyCount(count);
        setHideMultiples(data.defaultHideMultiples !== undefined ? Boolean(data.defaultHideMultiples) : true);
        setSelectedGenders(Array(count).fill(null));
        setStep('select');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired link');
      setStep('error');
    }
  };

  const handleBabyCountChange = nextCount => {
    setBabyCount(nextCount);
    setSelectedGenders(Array(nextCount).fill(null));
  };

  const handleSingleSelect = gender => {
    setSelectedGenders([gender]);
    setStep('confirm');
  };

  const handleMultiSelect = (index, gender) => {
    setSelectedGenders(prev => {
      const next = [...prev];
      next[index] = gender;
      return next;
    });
  };

  const handleContinueMulti = () => {
    if (selectedGenders.length === babyCount && selectedGenders.every(Boolean)) {
      setStep('confirm');
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      await genderService.setGender(code, selectedGenders, {
        hideMultiplesBeforeReveal: babyCount > 1 ? hideMultiples : false,
      });
      setStep('success');
    } catch (err) {
      setError(err.message || 'Failed to save');
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 'confirm') {
      setStep('select');
      if (babyCount === 1) setSelectedGenders([]);
    } else if (step === 'error') {
      checkStatus();
    }
  };

  const forLabel = userInfo?.eventTitle
    ? `For ${userInfo.eventTitle}`
    : userInfo?.userEmail
      ? `For ${userInfo.userEmail}'s reveal`
      : '';

  const themeButton = (
    <div className="fixed top-4 right-4 z-30">
      <ThemeToggle />
    </div>
  );

  if (step === 'loading') {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center transition-colors">
        <Spinner size="large" color="slate" />
      </div>
    );
  }

  if (step === 'locked') {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-4 py-12 transition-colors">
        {themeButton}
        <Card className="w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-600 dark:text-amber-300 flex items-center justify-center">
            <LockIcon className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Already Done</h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
            The gender was already picked and locked. It can&apos;t be viewed or changed from this link.
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-xs">You can safely close this page.</p>
        </Card>
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-4 py-12 transition-colors">
        {themeButton}
        <Card className="w-full max-w-md text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 text-amber-600 dark:text-amber-300 flex items-center justify-center">
            <AlertTriangleIcon className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Something went wrong</h1>
          <Alert variant="error">{error}</Alert>
          <button onClick={handleBack} className="btn-primary w-full mt-4">
            Try Again
          </button>
        </Card>
      </div>
    );
  }

  if (step === 'select') {
    const allMultiPicked = selectedGenders.length === babyCount && selectedGenders.every(Boolean);

    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex flex-col items-center justify-center px-4 py-12 transition-colors">
        {themeButton}
        <div className="mb-6">
          <BrandLogo />
        </div>

        <Card className="w-full max-w-lg text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-200 mb-4">
            <ShieldLockIcon className="w-3.5 h-3.5" />
            You&apos;re the Secret Keeper
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
            {babyCount === 1
              ? 'Tap the gender you know'
              : `Select the gender for each ${babyCount === 2 ? 'twin' : 'triplet'}`}
          </h1>

          {forLabel && <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">{forLabel}</p>}

          {/* Secret Keeper chooses 1 Baby, Twins, or Triplets directly on this screen */}
          <div className="mb-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 mb-2">
              How many babies?
            </p>
            <div role="group" aria-label="How many babies?" className="flex flex-wrap items-center justify-center gap-2">
              {BABY_COUNT_OPTIONS.map(opt => {
                const active = babyCount === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleBabyCountChange(opt.value)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
                        : 'bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <BabyCountIcon count={opt.value} className="w-4 h-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {babyCount === 1 ? (
            <div className="grid grid-cols-2 gap-4 my-6">
              <button
                type="button"
                onClick={() => handleSingleSelect('boy')}
                className="group p-6 sm:p-8 rounded-2xl bg-blue-50/70 dark:bg-blue-950/50 border-2 border-blue-200 dark:border-blue-800/80 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/80 transition-all flex flex-col items-center justify-center"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-blue-100 dark:bg-blue-900/70 text-blue-600 dark:text-blue-300 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                  <GenderEmblemIcon gender="boy" className="w-9 h-9 sm:w-10 sm:h-10" />
                </div>
                <div className="text-blue-950 dark:text-blue-100 font-bold text-lg sm:text-xl">Boy</div>
              </button>

              <button
                type="button"
                onClick={() => handleSingleSelect('girl')}
                className="group p-6 sm:p-8 rounded-2xl bg-pink-50/70 dark:bg-pink-950/50 border-2 border-pink-200 dark:border-pink-800/80 hover:border-pink-500 dark:hover:border-pink-400 hover:bg-pink-50 dark:hover:bg-pink-950/80 transition-all flex flex-col items-center justify-center"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-pink-100 dark:bg-pink-900/70 text-pink-600 dark:text-pink-300 flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                  <GenderEmblemIcon gender="girl" className="w-9 h-9 sm:w-10 sm:h-10" />
                </div>
                <div className="text-pink-950 dark:text-pink-100 font-bold text-lg sm:text-xl">Girl</div>
              </button>
            </div>
          ) : (
            <div className="space-y-3 my-6 text-left">
              {Array.from({ length: babyCount }).map((_, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
                    Baby {idx + 1}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      aria-pressed={selectedGenders[idx] === 'boy'}
                      onClick={() => handleMultiSelect(idx, 'boy')}
                      className={`py-3.5 px-4 rounded-xl border-2 font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                        selectedGenders[idx] === 'boy'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <GenderEmblemIcon gender="boy" className="w-4 h-4" />
                      <span>Boy</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={selectedGenders[idx] === 'girl'}
                      onClick={() => handleMultiSelect(idx, 'girl')}
                      className={`py-3.5 px-4 rounded-xl border-2 font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                        selectedGenders[idx] === 'girl'
                          ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                      }`}
                    >
                      <GenderEmblemIcon gender="girl" className="w-4 h-4" />
                      <span>Girl</span>
                    </button>
                  </div>
                </div>
              ))}

              {/* Clean 2-option guest voting choice (defaults to hiding twins/triplets to prevent accidental spoilers) */}
              <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 mb-2">
                  Guest voting options before reveal
                </p>
                <div role="group" aria-label="Guest voting options before reveal" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={hideMultiples}
                    onClick={() => setHideMultiples(true)}
                    className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                      hideMultiples
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/55 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      Team Boy · Girl only
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      Keep {babyCount === 2 ? 'twins' : 'triplets'} a surprise
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={!hideMultiples}
                    onClick={() => setHideMultiples(false)}
                    className={`rounded-xl border-2 p-2.5 text-left transition-all ${
                      !hideMultiples
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/55 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {babyCount === 2 ? 'Twin Boys · Mix · Girls' : 'All Boys · Mix · Girls'}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      Everyone already knows
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!allMultiPicked}
                onClick={handleContinueMulti}
                className="btn-primary w-full mt-2"
              >
                Review &amp; Confirm
              </button>
            </div>
          )}

          <p className="text-slate-500 dark:text-slate-400 text-xs max-w-xs mx-auto leading-relaxed">
            You&apos;ll double-check on the next step. The parents won&apos;t see your choice, as it stays encrypted until the reveal.
          </p>
        </Card>
      </div>
    );
  }

  if (step === 'confirm') {
    const summary = summarizeGenderOutcome(selectedGenders);
    const isBoy = summary.outcome === 'boy';
    const isGirl = summary.outcome === 'girl';

    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-4 py-12 transition-colors">
        {themeButton}
        <Card className="w-full max-w-md text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">Is this correct?</h1>

          <div
            className={`p-7 rounded-2xl mb-6 border-2 ${
              isBoy
                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800/80'
                : isGirl
                  ? 'bg-pink-50 dark:bg-pink-950/50 border-pink-200 dark:border-pink-800/80'
                  : 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800/80'
            }`}
          >
            <div className="flex justify-center gap-3 mb-4">
              {selectedGenders.map((g, idx) => (
                <div
                  key={idx}
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                    g === 'boy'
                      ? 'bg-blue-600 text-white'
                      : 'bg-pink-600 text-white'
                  }`}
                >
                  <GenderEmblemIcon gender={g} className="w-8 h-8" />
                </div>
              ))}
            </div>
            <div
              className={`text-2xl sm:text-3xl font-extrabold ${
                isBoy
                  ? 'text-blue-700 dark:text-blue-200'
                  : isGirl
                    ? 'text-pink-700 dark:text-pink-200'
                    : 'text-purple-700 dark:text-purple-200'
              }`}
            >
              {summary.shortLabel.toUpperCase()}
            </div>
            {babyCount > 1 && (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                  {selectedGenders.map((g, i) => `Baby ${i + 1}: ${g === 'boy' ? 'Boy' : 'Girl'}`).join(' · ')}
                </p>
                <span className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/80 px-3 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <ShieldLockIcon className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                  {hideMultiples
                    ? `${babyCount === 2 ? 'Twins' : 'Triplets'} stay hidden until reveal`
                    : `${babyCount === 2 ? 'Twin' : 'Triplet'} voting options enabled`}
                </span>
              </>
            )}
          </div>

          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            Once locked, this can&apos;t be changed.
          </p>

          <div className="flex gap-3">
            <button onClick={handleBack} disabled={loading} className="btn-secondary flex-1">
              Back
            </button>
            <button
              onClick={handleConfirm}
              disabled={loading}
              className={`flex-1 py-3.5 px-6 rounded-full font-semibold text-white transition-all disabled:opacity-50 ${
                isBoy
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : isGirl
                    ? 'bg-pink-600 hover:bg-pink-700'
                    : 'bg-purple-600 hover:bg-purple-700'
              }`}
            >
              {loading ? 'Saving…' : 'Yes, lock it'}
            </button>
          </div>
        </Card>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center px-4 py-12 transition-colors">
        {themeButton}
        <Card className="w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">Done!</h1>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
            The secret is encrypted and locked. No one can see it until the big reveal.
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-xs">You can close this page now.</p>
        </Card>
      </div>
    );
  }

  return null;
}

export default DoctorPage;
