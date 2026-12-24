import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { genderService } from '../api';
import { Card, Spinner, Alert } from '../components/common';
import BrandLogo from '../components/BrandLogo';
import { summarizeGenderOutcome } from '../constants/revealThemes';

function DoctorPage() {
  const { code } = useParams();

  const [step, setStep] = useState('loading');
  const [selectedGenders, setSelectedGenders] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [babyCount, setBabyCount] = useState(1);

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
        setSelectedGenders(Array(count).fill(null));
        setStep('select');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired link');
      setStep('error');
    }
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
      const payload = babyCount === 1 ? selectedGenders[0] : selectedGenders;
      await genderService.setGender(code, payload);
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

  if (step === 'loading') {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center">
        <Spinner size="large" color="slate" />
      </div>
    );
  }

  if (step === 'locked') {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl">
            🔒
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Already Done</h1>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            The gender was already picked and locked. It can&apos;t be viewed or changed from this link.
          </p>
          <p className="text-slate-400 text-xs">You can safely close this page.</p>
        </Card>
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <h1 className="text-xl font-bold text-slate-900 mb-3">Something went wrong</h1>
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
      <div className="min-h-viewport bg-studio-bg flex flex-col items-center justify-center px-4 py-10">
        <div className="mb-6">
          <BrandLogo />
        </div>

        <Card className="w-full max-w-lg text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 px-3 py-1 text-xs font-semibold text-indigo-700 mb-4">
            🤫 You&apos;re the Secret Keeper
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">
            {babyCount === 1
              ? 'Tap the gender you know'
              : `Select the gender for each ${babyCount === 2 ? 'twin' : 'triplet'}`}
          </h1>

          {forLabel && <p className="text-slate-500 text-sm mb-6">{forLabel}</p>}

          {babyCount === 1 ? (
            <div className="grid grid-cols-2 gap-4 my-6">
              <button
                type="button"
                onClick={() => handleSingleSelect('boy')}
                className="group p-6 sm:p-8 rounded-2xl bg-blue-50/70 border-2 border-blue-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
              >
                <div className="text-6xl sm:text-7xl mb-3 group-hover:scale-105 transition-transform" aria-hidden="true">
                  👦
                </div>
                <div className="text-blue-950 font-bold text-lg sm:text-xl">Boy</div>
              </button>

              <button
                type="button"
                onClick={() => handleSingleSelect('girl')}
                className="group p-6 sm:p-8 rounded-2xl bg-pink-50/70 border-2 border-pink-200 hover:border-pink-500 hover:bg-pink-50 transition-all"
              >
                <div className="text-6xl sm:text-7xl mb-3 group-hover:scale-105 transition-transform" aria-hidden="true">
                  👧
                </div>
                <div className="text-pink-950 font-bold text-lg sm:text-xl">Girl</div>
              </button>
            </div>
          ) : (
            <div className="space-y-3 my-6 text-left">
              {Array.from({ length: babyCount }).map((_, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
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
                          : 'bg-white text-slate-800 border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      <span aria-hidden="true">👦</span> Boy
                    </button>
                    <button
                      type="button"
                      aria-pressed={selectedGenders[idx] === 'girl'}
                      onClick={() => handleMultiSelect(idx, 'girl')}
                      className={`py-3.5 px-4 rounded-xl border-2 font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                        selectedGenders[idx] === 'girl'
                          ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-pink-400'
                      }`}
                    >
                      <span aria-hidden="true">👧</span> Girl
                    </button>
                  </div>
                </div>
              ))}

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

          <p className="text-slate-500 text-xs max-w-xs mx-auto leading-relaxed">
            You&apos;ll double-check on the next step. The parents won&apos;t see your choice — it stays encrypted until the reveal.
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
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-6">Is this correct?</h1>

          <div
            className={`p-7 rounded-2xl mb-6 border-2 ${
              isBoy
                ? 'bg-blue-50 border-blue-200'
                : isGirl
                  ? 'bg-pink-50 border-pink-200'
                  : 'bg-purple-50 border-purple-200'
            }`}
          >
            <div className="flex justify-center gap-3 text-6xl mb-3">
              {selectedGenders.map((g, idx) => (
                <span key={idx}>{g === 'boy' ? '👦' : '👧'}</span>
              ))}
            </div>
            <div
              className={`text-2xl sm:text-3xl font-extrabold ${
                isBoy ? 'text-blue-700' : isGirl ? 'text-pink-700' : 'text-purple-700'
              }`}
            >
              {summary.shortLabel.toUpperCase()}
            </div>
            {babyCount > 1 && (
              <p className="text-xs text-slate-600 mt-2">
                {selectedGenders.map((g, i) => `Baby ${i + 1}: ${g === 'boy' ? 'Boy' : 'Girl'}`).join(' · ')}
              </p>
            )}
          </div>

          <p className="text-slate-500 text-sm mb-6">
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
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md text-center">
          <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <svg className="w-9 h-9" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">Done!</h1>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            The secret is encrypted and locked. No one can see it until the big reveal.
          </p>
          <p className="text-slate-400 text-xs">You can close this page now.</p>
        </Card>
      </div>
    );
  }

  return null;
}

export default DoctorPage;
