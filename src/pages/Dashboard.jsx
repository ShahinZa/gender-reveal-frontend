import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import RevealSettings from '../components/RevealSettings';
import RevealModeSelector from '../components/RevealModeSelector';
import BrandLogo from '../components/BrandLogo';
import AccountMenu from '../components/AccountMenu';
import Footer from '../components/Footer';
import authService from '../api/authService';
import genderService from '../api/genderService';
import useDialog from '../hooks/useDialog';
import { BABY_COUNT_OPTIONS, summarizeGenderOutcome } from '../constants/revealThemes';
import { formatScheduledDateTime, buildGoogleCalendarUrl, downloadIcsFile } from '../utils/calendarUtils';
import {
  buildGuestInviteMessage,
  buildKeeperInviteMessage,
  buildWhatsAppUrl,
  canNativeShare,
  nativeShare,
} from '../utils/shareUtils';

function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const {
    user,
    status,
    logout,
    changePassword,
    deleteAccount,
    regenerateCodes,
    isAuthenticated,
    loading,
    refreshStatus,
    authError,
    retryAuth,
  } = useAuth();

  // Setup mode tab: 'surprise' (Secret Keeper) or 'known' (I already know)
  const initialIntent = searchParams.get('intent') === 'known' ? 'known' : 'surprise';
  const [setupPath, setSetupPath] = useState(initialIntent);

  // Host direct gender selection state ("We already know")
  const [hostBabyCount, setHostBabyCount] = useState(1);
  const [hostChoices, setHostChoices] = useState([null]);
  const [hostEditing, setHostEditing] = useState(false);
  const [hostSaving, setHostSaving] = useState(false);
  const [hostError, setHostError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Copy / QR / Feedback state
  const [copied, setCopied] = useState(null);
  const [copying, setCopying] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showQR, setShowQR] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [statusError, setStatusError] = useState('');
  const signingOutRef = useRef(false);
  const copyTimer = useRef(null);
  const qrRef = useRef(null);
  const closeQR = useCallback(() => setShowQR(null), []);
  useDialog(qrRef, !!showQR, closeQR);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  // Guest password protection state
  const [passwordEnabled, setPasswordEnabled] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Shared reveal preferences state synced from RevealSettings
  const [revealState, setRevealState] = useState({
    syncedReveal: false,
    revealMode: 'individual',
    scheduledAt: null,
    eventTitle: '',
    votingEnabled: true,
    babyCount: 1,
    revealStyle: 'balloons',
    loading: true,
  });
  const revealSettingsRef = useRef(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    setStatusError('');
    try {
      await refreshStatus();
    } catch (error) {
      setStatusError(error.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!loading && !isAuthenticated && !authError && !signingOutRef.current) {
      navigate('/auth');
    }
  }, [isAuthenticated, loading, navigate, authError]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshStatus().catch(error => setStatusError(error.message));
      authService
        .getRevealPasswordStatus()
        .then(data => {
          if (data.success) {
            setPasswordEnabled(data.enabled);
            setShowPasswordSection(data.enabled);
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  // Keep hostBabyCount aligned with saved preference until edited
  useEffect(() => {
    if (!revealState.loading && revealState.babyCount) {
      setHostBabyCount(prev => {
        if (prev === revealState.babyCount) return prev;
        setHostChoices(Array(revealState.babyCount).fill(null));
        return revealState.babyCount;
      });
    }
  }, [revealState.loading, revealState.babyCount]);

  // Gentle auto-refresh while waiting for a Secret Keeper
  useEffect(() => {
    if (!isAuthenticated || status?.isSet || setupPath !== 'surprise') return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshStatus().catch(() => {});
      }
    }, 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, status?.isSet, setupPath]);

  const handleHostBabyCountChange = count => {
    setHostBabyCount(count);
    setHostChoices(Array(count).fill(null));
    setHostError('');
    revealSettingsRef.current?.setBabyCount(count);
  };

  const handleHostPick = (index, gender) => {
    setHostError('');
    setHostChoices(prev => {
      const next = [...prev];
      next[index] = gender;
      return next;
    });
  };

  const handleHostSaveGender = async () => {
    if (hostChoices.length !== hostBabyCount || !hostChoices.every(Boolean)) {
      setHostError('Please choose Boy or Girl first.');
      return;
    }
    setHostSaving(true);
    setHostError('');
    try {
      const payload = hostBabyCount === 1 ? hostChoices[0] : hostChoices;
      await genderService.hostSetGender(payload);
      await refreshStatus();
      setHostEditing(false);
      setHostChoices(Array(hostBabyCount).fill(null));
      setFeedback('Gender saved securely! Now pick your reveal time or share your guest link below.');
    } catch (err) {
      setHostError(err.message || 'Could not save gender');
    } finally {
      setHostSaving(false);
    }
  };

  const handleHostReset = async () => {
    setHostSaving(true);
    setHostError('');
    try {
      await genderService.hostResetGender(true);
      await refreshStatus();
      setConfirmReset(false);
      setHostEditing(false);
      setHostChoices(Array(hostBabyCount).fill(null));
      setFeedback('Reveal reset. You can pick a new answer or switch to Secret Keeper mode.');
    } catch (err) {
      setHostError(err.message || 'Could not reset reveal');
    } finally {
      setHostSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    if (showPasswordSection && passwordInput.length < 4) {
      setPasswordError('Password must be at least 4 characters');
      return;
    }
    setPasswordError('');
    setPasswordSaving(true);
    try {
      const result = await authService.setRevealPassword(
        showPasswordSection ? passwordInput : null,
        showPasswordSection
      );
      if (result.success) {
        setPasswordEnabled(result.enabled);
        if (!result.enabled) setPasswordInput('');
      }
    } catch (err) {
      setPasswordError(err.message || 'Failed to save');
    } finally {
      setPasswordSaving(false);
    }
  };

  const getLink = type => {
    const code = type === 'doctor' ? user.doctorCode : user.revealCode;
    const baseUrl = window.location.origin;
    const path = type === 'doctor' ? 'secret' : 'reveal';
    return `${baseUrl}/${path}/${code}`;
  };

  const copyToClipboard = async (text, type, customMessage) => {
    if (copying) return;
    setCopying(type);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setFeedback(
        customMessage ||
          (type === 'doctor'
            ? 'Link copied. Paste it into a message to your secret keeper.'
            : 'Reveal link copied. Paste it into a message to your guests.')
      );
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(null), 3000);
    } catch {
      setFeedback('Copying is unavailable in this browser. Select and copy the link shown in the QR panel.');
      setShowQR(type === 'doctor' || type === 'doctor-msg' ? 'doctor' : 'reveal');
    } finally {
      setCopying(null);
    }
  };

  const copyLink = type => copyToClipboard(getLink(type), type);

  const getGuestInviteText = () =>
    buildGuestInviteMessage({
      eventTitle: revealState.eventTitle,
      revealUrl: getLink('reveal'),
      revealMode: revealState.revealMode,
      scheduledAt: revealState.scheduledAt,
      passwordEnabled,
    });

  const getKeeperInviteText = () =>
    buildKeeperInviteMessage({
      eventTitle: revealState.eventTitle,
      doctorUrl: getLink('doctor'),
    });

  const handleNativeShare = async type => {
    const isDoctor = type === 'doctor';
    const text = isDoctor ? getKeeperInviteText() : getGuestInviteText();
    const url = getLink(type);
    const ok = await nativeShare({
      title: revealState.eventTitle || (isDoctor ? 'Be our Secret Keeper' : 'Baby Gender Reveal Party'),
      text,
      url,
    });
    if (!ok) {
      copyToClipboard(text, `${type}-msg`, 'Invite message copied! Paste it in your group chat.');
    }
  };

  const openPreview = async (event, gender) => {
    event.preventDefault();
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      setFeedback('Allow pop-ups to open your preview.');
      return;
    }
    tab.opener = null;
    if (await revealSettingsRef.current?.flush()) {
      tab.location.href = `/reveal/${user.revealCode}?preview=true&gender=${gender}`;
    } else {
      tab.close();
      setFeedback('Your settings haven’t saved yet. Retry the save below before opening your preview.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="min-h-viewport bg-studio-bg flex items-center justify-center p-5">
        <div className="studio-card p-8 max-w-sm w-full text-center">
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Let’s reconnect</h1>
          <p role="alert" className="text-slate-600 text-sm mb-6">
            {authError} Your sign-in is saved.
          </p>
          <button onClick={retryAuth} className="btn-primary w-full">
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!user) return null;

  const isScheduledMode = revealState.revealMode === 'scheduled' && !!revealState.scheduledAt;
  const hostPickedAll = hostChoices.length === hostBabyCount && hostChoices.every(Boolean);
  const hostPreviewSummary = hostPickedAll ? summarizeGenderOutcome(hostChoices) : null;
  const totalVotes = status?.votes?.total || 0;

  return (
    <div className="min-h-viewport bg-studio-bg text-slate-900 flex flex-col">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:opacity-85 transition-opacity"
            aria-label="Back to home"
          >
            <BrandLogo size="sm" />
          </button>

          <AccountMenu
            user={user}
            status={status}
            onSignOut={async () => {
              signingOutRef.current = true;
              await logout(false);
              navigate('/?signedOut=1');
            }}
            onSignOutAll={async () => {
              signingOutRef.current = true;
              await logout(true);
              navigate('/auth?mode=login&signedOut=1');
            }}
            onChangePassword={changePassword}
            onRegenerateCodes={regenerateCodes}
            onDeleteAccount={async password => {
              signingOutRef.current = true;
              await deleteAccount(password);
              navigate('/?signedOut=1');
            }}
          />
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10">
        {/* Page Heading + Status Pill */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Your Gender Reveal</h1>
            <p className="text-slate-600 text-sm mt-1">
              {status?.isRevealed
                ? 'Congratulations! The big moment has happened. 🎉'
                : status?.isSet
                  ? isScheduledMode
                    ? `All set! Scheduled for ${formatScheduledDateTime(revealState.scheduledAt)}.`
                    : 'The gender is safely locked in. Ready whenever your party starts!'
                  : 'Pick the gender yourself or send a private Secret Keeper link.'}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
              status?.isRevealed
                ? 'bg-pink-50 border-pink-200 text-pink-800'
                : status?.isSet
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                status?.isRevealed ? 'bg-pink-500' : status?.isSet ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {status?.isRevealed ? 'Revealed' : status?.isSet ? (isScheduledMode ? 'Scheduled & Ready' : 'Ready to Reveal') : 'Step 1 of 3'}
          </span>
        </div>

        {/* Inline Event Title Bar */}
        <div className="studio-card px-4 py-3 sm:px-5 mb-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <label htmlFor="event-title-input" className="text-xs font-semibold uppercase tracking-wider text-slate-500 shrink-0">
            Party Title
          </label>
          <input
            id="event-title-input"
            type="text"
            maxLength={80}
            disabled={revealState.loading}
            value={revealState.eventTitle || ''}
            onChange={e => revealSettingsRef.current?.setEventTitle(e.target.value)}
            placeholder="e.g. Baby Smith's Big Reveal (optional)"
            className="flex-1 bg-transparent text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none py-1 disabled:opacity-50"
          />
          {revealState.eventTitle && (
            <span className="text-[11px] text-slate-400 hidden sm:inline shrink-0">Shown on guest lobby &amp; card</span>
          )}
        </div>

        {feedback && (
          <p role="status" className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 mb-5 text-sm text-indigo-900 font-medium">
            {feedback}
          </p>
        )}
        {statusError && (
          <div role="alert" className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 mb-5 text-sm text-amber-900">
            Status couldn’t refresh: {statusError}{' '}
            <button className="underline font-semibold ml-2 min-h-10" onClick={handleRefresh}>
              Try again
            </button>
          </div>
        )}

        {/* STEP 1 CARD: Answer Status / Dual Setup Flow */}
        {status?.isRevealed ? (
          <section className="studio-card p-6 sm:p-8 mb-6 text-center bg-gradient-to-b from-pink-50/50 to-white border-pink-200/80">
            <div className="text-4xl mb-3" aria-hidden="true">🎉</div>
            <h2 className="text-slate-900 font-bold text-xl sm:text-2xl mb-1.5">You&apos;ve revealed!</h2>
            <p className="text-slate-600 text-sm mb-5 max-w-md mx-auto">
              Hope it was magical! Your reveal link stays active for 60 days so late family members can still watch and download the keepsake card.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => navigate(`/reveal/${user.revealCode}`)}
                className="btn-primary text-sm py-2.5 px-5"
              >
                Open Reveal Page
              </button>
              <button
                type="button"
                onClick={() => copyLink('reveal')}
                className="btn-secondary text-sm py-2.5 px-5"
              >
                {copied === 'reveal' ? '✓ Copied' : 'Share reveal link'}
              </button>
              {status?.setBy === 'host' && (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 px-3 py-2"
                >
                  Start a fresh reveal
                </button>
              )}
            </div>
            {confirmReset && (
              <div className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 max-w-md mx-auto text-sm">
                <p className="text-rose-900 font-medium mb-3">
                  Reset this reveal and clear votes so you can run a new one?
                </p>
                <div className="flex justify-center gap-2">
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={hostSaving}
                    onClick={handleHostReset}
                    className="py-2 px-4 rounded-full bg-rose-600 text-white font-semibold text-xs hover:bg-rose-700"
                  >
                    {hostSaving ? 'Resetting…' : 'Yes, reset reveal'}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : status?.isSet && !hostEditing ? (
          <section className="studio-card p-6 sm:p-8 mb-6 bg-gradient-to-b from-emerald-50/55 to-white border-emerald-200/80 text-center">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl">
              {isScheduledMode ? '⏳' : '🎁'}
            </div>
            <h2 className="text-slate-900 font-bold text-xl sm:text-2xl mb-1.5">
              {isScheduledMode ? 'Your reveal party is scheduled' : 'The gender is locked in'}
            </h2>
            <p className="text-slate-600 text-sm mb-5 max-w-md mx-auto leading-relaxed">
              {isScheduledMode
                ? `Hidden safely until ${formatScheduledDateTime(revealState.scheduledAt)}. Share your guest link below so friends can vote and add it to their calendar.`
                : 'It’s encrypted and hidden on screen. When everyone is gathered, open The Big Reveal for the countdown and confetti.'}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto mb-4">
              <button
                type="button"
                className="w-full sm:flex-1 py-3.5 px-6 rounded-full font-semibold bg-slate-900 text-white hover:bg-slate-800 shadow-sm transition-all"
                onClick={async () => {
                  if (await revealSettingsRef.current?.flush()) navigate(`/reveal/${user.revealCode}`);
                  else setFeedback('Your settings haven’t saved yet. Retry the save below before opening your reveal.');
                }}
              >
                {isScheduledMode ? 'Open Party Lobby' : 'Open The Big Reveal'}
              </button>
              {isScheduledMode && (
                <button
                  type="button"
                  onClick={() =>
                    downloadIcsFile({
                      title: revealState.eventTitle,
                      startIso: revealState.scheduledAt,
                      revealUrl: getLink('reveal'),
                    })
                  }
                  className="w-full sm:w-auto btn-secondary py-3.5 px-5 text-sm"
                >
                  📅 Add to Calendar
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t border-emerald-200/60 text-xs text-slate-600">
              {status?.setBy === 'host' ? (
                <>
                  <span>Saved by you (hidden on screen to prevent peeks)</span>
                  <button
                    type="button"
                    onClick={() => setHostEditing(true)}
                    className="text-indigo-700 font-semibold hover:underline"
                  >
                    Change answer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="text-slate-500 hover:text-rose-600 font-medium"
                  >
                    Reset
                  </button>
                </>
              ) : (
                <span>🔒 Locked privately by your Secret Keeper — hidden from you too.</span>
              )}
            </div>

            {confirmReset && (
              <div className="mt-4 p-4 rounded-2xl bg-rose-50 border border-rose-200 max-w-md mx-auto text-sm">
                <p className="text-rose-900 font-medium mb-3">Clear your saved answer and start fresh?</p>
                <div className="flex justify-center gap-2">
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={hostSaving}
                    onClick={handleHostReset}
                    className="py-2 px-4 rounded-full bg-rose-600 text-white font-semibold text-xs hover:bg-rose-700"
                  >
                    {hostSaving ? 'Resetting…' : 'Yes, reset'}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="studio-card p-6 sm:p-8 mb-6">
            {/* Dual Path Segmented Switcher */}
            {!hostEditing && (
              <div
                role="tablist"
                aria-label="Choose how to set the gender"
                className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100 mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={setupPath === 'known'}
                  onClick={() => setSetupPath('known')}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    setupPath === 'known'
                      ? 'bg-white text-slate-900 shadow-studio-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  📅 I already know
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={setupPath === 'surprise'}
                  onClick={() => setSetupPath('surprise')}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    setupPath === 'surprise'
                      ? 'bg-white text-slate-900 shadow-studio-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🤫 Keep it a secret from me
                </button>
              </div>
            )}

            {setupPath === 'known' || hostEditing ? (
              <div>
                <div className="text-center mb-6">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-600 mb-1.5">
                    {hostEditing ? 'Update your answer' : 'Step 1 · Set the surprise'}
                  </span>
                  <h2 className="text-slate-900 font-bold text-xl sm:text-2xl mb-1.5">
                    {hostEditing ? 'Choose the updated gender' : 'Pick the gender to reveal to your guests'}
                  </h2>
                  <p className="text-slate-500 text-sm max-w-md mx-auto">
                    Encrypted immediately and hidden from guests until your scheduled time or live reveal.
                  </p>
                </div>

                {/* Single / Twins / Triplets quick picker */}
                <div className="flex items-center justify-center gap-2 mb-5">
                  {BABY_COUNT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleHostBabyCountChange(opt.value)}
                      aria-pressed={hostBabyCount === opt.value}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                        hostBabyCount === opt.value
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.icon} {opt.label}
                    </button>
                  ))}
                </div>

                {hostBabyCount === 1 ? (
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-5">
                    <button
                      type="button"
                      aria-pressed={hostChoices[0] === 'boy'}
                      onClick={() => handleHostPick(0, 'boy')}
                      className={`p-6 rounded-2xl border-2 text-center transition-all ${
                        hostChoices[0] === 'boy'
                          ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                          : 'bg-blue-50/60 border-blue-200 text-blue-950 hover:border-blue-400'
                      }`}
                    >
                      <span className="block text-5xl mb-2" aria-hidden="true">👦</span>
                      <span className="font-bold text-lg">It&apos;s a Boy</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={hostChoices[0] === 'girl'}
                      onClick={() => handleHostPick(0, 'girl')}
                      className={`p-6 rounded-2xl border-2 text-center transition-all ${
                        hostChoices[0] === 'girl'
                          ? 'bg-pink-600 border-pink-600 text-white shadow-md'
                          : 'bg-pink-50/60 border-pink-200 text-pink-950 hover:border-pink-400'
                      }`}
                    >
                      <span className="block text-5xl mb-2" aria-hidden="true">👧</span>
                      <span className="font-bold text-lg">It&apos;s a Girl</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-w-md mx-auto mb-5">
                    {Array.from({ length: hostBabyCount }).map((_, idx) => (
                      <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          Baby {idx + 1}
                        </span>
                        <div className="grid grid-cols-2 gap-2 flex-1 max-w-[240px]">
                          <button
                            type="button"
                            aria-pressed={hostChoices[idx] === 'boy'}
                            onClick={() => handleHostPick(idx, 'boy')}
                            className={`py-2 px-3 rounded-xl border-2 text-xs font-semibold transition-all ${
                              hostChoices[idx] === 'boy'
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                            }`}
                          >
                            👦 Boy
                          </button>
                          <button
                            type="button"
                            aria-pressed={hostChoices[idx] === 'girl'}
                            onClick={() => handleHostPick(idx, 'girl')}
                            className={`py-2 px-3 rounded-xl border-2 text-xs font-semibold transition-all ${
                              hostChoices[idx] === 'girl'
                                ? 'bg-pink-600 text-white border-pink-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-pink-400'
                            }`}
                          >
                            👧 Girl
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {hostError && (
                  <p role="alert" className="text-rose-600 text-sm text-center mb-3">
                    {hostError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto">
                  {hostEditing && (
                    <button
                      type="button"
                      onClick={() => setHostEditing(false)}
                      className="btn-secondary w-full sm:w-auto"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!hostPickedAll || hostSaving}
                    onClick={handleHostSaveGender}
                    className="btn-primary w-full sm:flex-1"
                  >
                    {hostSaving
                      ? 'Saving…'
                      : hostPreviewSummary
                        ? `Save ${hostPreviewSummary.shortLabel} & Continue`
                        : 'Select gender to continue'}
                  </button>
                </div>
              </div>
            ) : (
              /* Secret Keeper Flow */
              <div className="text-center">
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-pink-600 mb-1.5">
                  Step 1 · Secret Keeper
                </span>
                <h2 className="text-slate-900 font-bold text-xl sm:text-2xl mb-2">
                  Send this to your secret keeper
                </h2>
                <p className="text-slate-600 text-sm mb-6 max-w-md mx-auto leading-relaxed">
                  Send this private link to your doctor, clinic, or a trusted friend. They choose{' '}
                  <strong className="text-slate-900">Boy</strong> or <strong className="text-slate-900">Girl</strong> (or Twins/Triplets), and it stays hidden from you too.
                </p>

                <div className="flex flex-col items-stretch gap-3 max-w-md mx-auto">
                  <button
                    type="button"
                    disabled={copying === 'doctor'}
                    onClick={() => copyLink('doctor')}
                    className="w-full min-h-12 flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-full bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm transition-colors disabled:cursor-wait"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {copied === 'doctor' ? (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      ) : (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      )}
                    </svg>
                    <span>
                      {copying === 'doctor' ? 'Copying…' : copied === 'doctor' ? 'Link copied' : 'Copy Secret Keeper link'}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(getKeeperInviteText(), 'doctor-msg', 'Secret Keeper message copied!')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium transition-colors"
                    >
                      {copied === 'doctor-msg' ? '✓ Message copied' : 'Copy message'}
                    </button>
                    {canNativeShare() && (
                      <button
                        type="button"
                        onClick={() => handleNativeShare('doctor')}
                        className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium transition-colors"
                      >
                        Share…
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.open(getLink('doctor'), '_blank', 'noopener,noreferrer')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium transition-colors"
                    >
                      Open for someone beside me
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQR('doctor')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-medium transition-colors"
                    >
                      QR code
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
                  <span>Waiting on their pick? We check automatically, or</span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="text-indigo-600 hover:text-indigo-800 font-semibold underline underline-offset-2 disabled:opacity-50"
                  >
                    {refreshing ? 'checking…' : 'check now'}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* STEP 2 & 3 CARD: Schedule, Reveal Mode & Guest Invite */}
        <section className="studio-card p-5 sm:p-7 mb-6 space-y-6">
          {/* Reveal Mode + Inline Scheduler */}
          <RevealModeSelector
            revealMode={revealState.revealMode}
            scheduledAt={revealState.scheduledAt}
            eventTitle={revealState.eventTitle}
            revealUrl={getLink('reveal')}
            loading={revealState.loading}
            loadError={revealState.loadError}
            saveStatus={revealState.saveStatus}
            saveError={revealState.saveError}
            onChangeMode={mode => {
              if (revealSettingsRef.current?.setRevealMode(mode)) {
                setRevealState(prev => ({
                  ...prev,
                  revealMode: mode,
                  syncedReveal: mode === 'synced',
                  saveStatus: 'pending',
                  saveError: '',
                }));
              }
            }}
            onChangeScheduledAt={iso => {
              if (revealSettingsRef.current?.setScheduledAt(iso)) {
                setRevealState(prev => ({ ...prev, scheduledAt: iso, saveStatus: 'pending', saveError: '' }));
              }
            }}
            onRetry={() => revealSettingsRef.current?.retrySave()}
            onReload={() => revealSettingsRef.current?.reload()}
          />

          <div className="border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-slate-900 font-bold text-base">Invite friends &amp; family</h3>
                <p className="text-slate-500 text-xs">
                  Guests never need an account — share your private reveal link or ready-made invite.
                </p>
              </div>
              {totalVotes > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-800 tabular-nums">
                  🗳️ {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'} ({status.votes.boy}B · {status.votes.girl}G
                  {status.votes.mixed ? ` · ${status.votes.mixed}M` : ''})
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyLink('reveal')}
                className="flex-1 min-w-[160px] min-h-11 px-4 py-2.5 rounded-full text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 flex items-center justify-center gap-2 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {copied === 'reveal' ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  )}
                </svg>
                <span>{copied === 'reveal' ? 'Link copied' : 'Copy guest link'}</span>
              </button>

              <button
                type="button"
                onClick={() => copyToClipboard(getGuestInviteText(), 'reveal-msg', 'Invite message copied! Ready to paste in WhatsApp or SMS.')}
                className="min-h-11 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition-colors"
              >
                {copied === 'reveal-msg' ? '✓ Invite copied' : 'Copy invite text'}
              </button>

              <a
                href={buildWhatsAppUrl(getGuestInviteText())}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-11 px-3.5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1.5 transition-colors"
              >
                WhatsApp
              </a>

              {canNativeShare() && (
                <button
                  type="button"
                  onClick={() => handleNativeShare('reveal')}
                  className="min-h-11 px-3.5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
                >
                  Share…
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowQR('reveal')}
                aria-label="Show guest QR code"
                title="Show QR Code"
                className="min-w-11 min-h-11 p-2.5 rounded-full bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 flex items-center justify-center transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => !passwordEnabled && setShowPasswordSection(!showPasswordSection)}
                title={passwordEnabled ? 'Password protected' : 'Password protect this reveal'}
                aria-label={passwordEnabled ? 'Password protected' : 'Password protect this reveal'}
                className={`min-w-11 min-h-11 p-2.5 rounded-full border flex items-center justify-center transition-colors ${
                  passwordEnabled
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : showPasswordSection
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </button>
            </div>

            {passwordError && <p role="alert" className="text-rose-600 text-sm mt-2">{passwordError}</p>}

            {showPasswordSection && !passwordEnabled && (
              <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 animate-fade-in">
                <p className="text-slate-600 text-xs mb-2">Optional: require a guest password to open the reveal link.</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    aria-label="Set reveal password"
                    placeholder="Set a password (4+ characters)"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && passwordInput.length >= 4 && handlePasswordSave()}
                    className="flex-1 min-w-0 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-slate-900 placeholder-slate-400 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={handlePasswordSave}
                    disabled={passwordSaving || passwordInput.length < 4}
                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 shrink-0"
                  >
                    {passwordSaving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordSection(false);
                      setPasswordInput('');
                    }}
                    className="px-2 text-slate-400 hover:text-slate-700 text-sm shrink-0"
                    title="Cancel"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {passwordEnabled && (
              <div className="mt-3 flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-emerald-800 text-xs sm:text-sm font-semibold">
                  🔒 Guest password protection is enabled
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordSaving(true);
                    setPasswordError('');
                    authService
                      .setRevealPassword(null, false)
                      .then(res => {
                        if (res.success) {
                          setPasswordEnabled(false);
                          setShowPasswordSection(false);
                          setPasswordInput('');
                        }
                      })
                      .catch(error => setPasswordError(error.message))
                      .finally(() => setPasswordSaving(false));
                  }}
                  disabled={passwordSaving}
                  className="text-emerald-800 hover:text-rose-700 text-xs font-semibold underline shrink-0"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Safe Sample Previews */}
        <section className="studio-card p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Try it before the big day</h2>
            <p className="text-slate-500 text-xs sm:text-sm">
              Test your theme, animation style, and music. Never shows or changes your real answer.
            </p>
          </div>
          <div className="flex gap-2.5 shrink-0">
            <a
              className="flex-1 sm:flex-none text-center rounded-full border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-semibold py-2.5 px-4 text-xs sm:text-sm transition-colors"
              href={`/reveal/${user.revealCode}?preview=true&gender=boy`}
              onClick={event => openPreview(event, 'boy')}
              target="_blank"
              rel="noreferrer"
            >
              Boy preview
            </a>
            <a
              className="flex-1 sm:flex-none text-center rounded-full border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-800 font-semibold py-2.5 px-4 text-xs sm:text-sm transition-colors"
              href={`/reveal/${user.revealCode}?preview=true&gender=girl`}
              onClick={event => openPreview(event, 'girl')}
              target="_blank"
              rel="noreferrer"
            >
              Girl preview
            </a>
          </div>
        </section>

        {/* Customize Accordion */}
        <div className="mb-8">
          <RevealSettings
            ref={revealSettingsRef}
            isGenderSet={status?.isSet}
            canEditBabyCount={status?.setBy === 'host' && !status?.isRevealed}
            defaultModeOnNew={searchParams.get('intent') === 'known' ? 'scheduled' : null}
            revealCode={user?.revealCode}
            onStateChange={setRevealState}
          />
        </div>
      </main>

      {/* QR Code Dialog */}
      {showQR && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
          onClick={() => setShowQR(null)}
        >
          <div
            ref={qrRef}
            role="dialog"
            aria-modal="true"
            aria-label="Share link with QR code"
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-sm w-full shadow-studio-lg max-h-[90svh] overflow-y-auto text-center"
            onClick={e => e.stopPropagation()}
          >
            <div className="text-3xl mb-2" aria-hidden="true">
              {showQR === 'doctor' ? '🤫' : '🎁'}
            </div>
            <h3 className="text-slate-900 font-bold text-xl mb-1">
              {showQR === 'doctor' ? 'The Secret Keeper' : 'The Big Reveal'}
            </h3>
            <p className="text-slate-500 text-sm mb-5">Scan to open on another device</p>

            <div className="bg-white rounded-2xl p-4 inline-block border border-slate-200 mb-5">
              <QRCodeSVG value={getLink(showQR)} size={184} level="H" includeMargin={false} />
            </div>

            <p className="text-slate-500 text-xs mb-5 font-mono break-all bg-slate-50 rounded-xl p-2.5 border border-slate-200">
              {getLink(showQR)}
            </p>

            <div className="flex gap-2.5">
              <button type="button" className="btn-secondary flex-1 py-2.5" onClick={() => setShowQR(null)}>
                Close
              </button>
              <button type="button" className="btn-primary flex-1 py-2.5" onClick={() => copyLink(showQR)}>
                {copied === showQR ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default Dashboard;
