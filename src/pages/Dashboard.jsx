import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import RevealSettings from '../components/RevealSettings';
import RevealModeSelector from '../components/RevealModeSelector';
import BrandLogo from '../components/BrandLogo';
import AccountMenu from '../components/AccountMenu';
import ThemeToggle from '../components/ThemeToggle';
import Footer from '../components/Footer';
import FeedbackDialog from '../components/FeedbackDialog';
import {
  CalendarIcon,
  ShieldLockIcon,
  LockIcon,
  GiftIcon,
  ClockIcon,
  PartyIcon,
  GenderEmblemIcon,
  BabyCountIcon,
  PollIcon,
  CheckIcon,
  CloseIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  ReplayIcon,
  RevealStyleIcon,
  FeedbackIcon,
} from '../components/Icons';
import authService from '../api/authService';
import genderService from '../api/genderService';
import useDialog from '../hooks/useDialog';
import { BABY_COUNT_OPTIONS, REVEAL_STYLES, THEME_COLORS, summarizeGenderOutcome } from '../constants/revealThemes';
import {
  formatScheduledDateTime,
  downloadIcsFile,
  toLocalDateTimeInputs,
  fromLocalDateTimeInputs,
  getPresetScheduleIso,
  getLocalTimezoneLabel,
} from '../utils/calendarUtils';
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

  // Setup mode tab: null (user must choose first!) unless explicitly routed with ?intent=known|surprise
  const urlIntent = searchParams.get('intent');
  const initialIntent = urlIntent === 'known' ? 'known' : urlIntent === 'surprise' ? 'surprise' : null;
  const [setupPath, setSetupPath] = useState(initialIntent);

  // Host direct gender selection state ("We already know")
  const [hostBabyCount, setHostBabyCount] = useState(1);
  const [hostChoices, setHostChoices] = useState([null]);
  const [hostEditing, setHostEditing] = useState(false);
  const [hostSaving, setHostSaving] = useState(false);
  const [hostError, setHostError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showInlineSchedule, setShowInlineSchedule] = useState(false);
  const [activeTab, setActiveTab] = useState(null);

  // Copy / QR / Feedback state
  const [copied, setCopied] = useState(null);
  const [copying, setCopying] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showQR, setShowQR] = useState(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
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
  const [showPasswordChars, setShowPasswordChars] = useState(false);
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
    hideMultiplesBeforeReveal: null,
    revealStyle: 'balloons',
    theme: 'classic',
    countdownDuration: 5,
    soundEnabled: true,
    boyEmoji: '👦',
    girlEmoji: '👧',
    loading: true,
  });
  const revealSettingsRef = useRef(null);
  const tabBarRef = useRef(null);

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
            setShowPasswordSection(false);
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
      await revealSettingsRef.current?.flush();
      const payload = hostBabyCount === 1 ? hostChoices[0] : hostChoices;
      await genderService.hostSetGender(payload);
      await Promise.all([refreshStatus(), revealSettingsRef.current?.reload?.()]);
      setHostEditing(false);
      setHostChoices(Array(hostBabyCount).fill(null));
      setActiveTab('share');
      setFeedback('Answer saved securely. Share your guest link below.');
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
      await Promise.all([refreshStatus(), revealSettingsRef.current?.reload?.()]);
      setConfirmReset(false);
      setHostEditing(false);
      setSetupPath(null);
      setActiveTab('setup');
      setHostBabyCount(1);
      setHostChoices([null]);
      setFeedback('Reveal reset. Choose how you want to set up your new reveal below.');
    } catch (err) {
      setHostError(err.message || 'Could not reset reveal');
    } finally {
      setHostSaving(false);
    }
  };

  const handlePasswordSave = async e => {
    e?.preventDefault?.();
    const trimmed = passwordInput.trim();
    if (trimmed.length < 4) {
      setPasswordError('Password must be at least 4 characters.');
      return;
    }
    setPasswordError('');
    setPasswordSaving(true);
    try {
      const result = await authService.setRevealPassword(trimmed, true);
      if (result.success) {
        setPasswordEnabled(true);
        setShowPasswordSection(false);
        setPasswordInput('');
        setShowPasswordChars(false);
        setFeedback('Guest password saved! Guests will need it to open your reveal link.');
      }
    } catch (err) {
      setPasswordError(err.message || 'Failed to save guest password.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const handlePasswordRemove = async () => {
    setPasswordSaving(true);
    setPasswordError('');
    try {
      const res = await authService.setRevealPassword(null, false);
      if (res.success) {
        setPasswordEnabled(false);
        setShowPasswordSection(false);
        setPasswordInput('');
        setShowPasswordChars(false);
        setFeedback('Guest password removed.');
      }
    } catch (err) {
      setPasswordError(err.message || 'Could not remove guest password.');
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
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-slate-200 dark:border-slate-700 border-t-slate-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] flex items-center justify-center p-5">
        <div className="studio-card p-8 max-w-sm w-full text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Let’s reconnect</h1>
          <p role="alert" className="text-slate-600 dark:text-slate-300 text-sm mb-6">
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
  const inlineDateParts = toLocalDateTimeInputs(revealState.scheduledAt);
  const localTzLabel = getLocalTimezoneLabel();

  // Google Forms-style tab resolution:
  // Before answer is set: Setup (default) | Share & Timing | Customize
  // After answer is set:  Share & Timing (default) | Customize | Votes
  const isReadyOrRevealed = Boolean(status?.isSet && !hostEditing);
  const canShowVotesTab = Boolean(isReadyOrRevealed && revealState.votingEnabled !== false);
  const resolvedTab = hostEditing
    ? 'setup'
    : activeTab === 'setup' && isReadyOrRevealed
      ? 'share'
      : activeTab === 'votes' && !canShowVotesTab
        ? 'share'
        : activeTab || (isReadyOrRevealed ? 'share' : 'setup');

  const dashboardTabs = isReadyOrRevealed
    ? [
        { id: 'share', label: 'Share & Timing' },
        { id: 'customize', label: 'Customize' },
        ...(canShowVotesTab ? [{ id: 'votes', label: 'Votes', badge: totalVotes > 0 ? totalVotes : null }] : []),
      ]
    : [
        { id: 'setup', label: 'Setup' },
        { id: 'share', label: 'Share & Timing' },
        { id: 'customize', label: 'Customize' },
      ];

  const applyInlineScheduleIso = iso => {
    if (!iso) return;
    if (revealState.revealMode !== 'scheduled') {
      revealSettingsRef.current?.setRevealMode('scheduled');
    }
    revealSettingsRef.current?.setScheduledAt(iso);
    setRevealState(prev => ({
      ...prev,
      revealMode: 'scheduled',
      syncedReveal: false,
      scheduledAt: iso,
      saveStatus: 'pending',
      saveError: '',
    }));
  };

  return (
    <div className="min-h-viewport bg-studio-bg dark:bg-[#0b1020] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Studio Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0b1020]/90 sm:backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:opacity-85 transition-opacity shrink-0"
            aria-label="Back to home"
          >
            <BrandLogo size="sm" />
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              title="Send feedback"
              className="hidden min-[360px]:inline-flex items-center justify-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-full text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              <FeedbackIcon className="w-4 h-4 shrink-0" />
              <span className="sr-only sm:not-sr-only">Feedback</span>
            </button>
            <ThemeToggle />
            <AccountMenu
              user={user}
              status={status}
              onOpenFeedback={() => setFeedbackOpen(true)}
              onOpenFeedbackInbox={user?.isAdmin ? () => navigate('/admin/feedback') : undefined}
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
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-7 sm:py-9">
        {/* Clean Editorial Header + Borderless Inline Party Title */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Your Gender Reveal
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${
                status?.isRevealed
                  ? 'bg-pink-50 dark:bg-pink-950/60 border-pink-200 dark:border-pink-800/80 text-pink-800 dark:text-pink-200'
                  : status?.isSet
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-800 dark:text-amber-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  status?.isRevealed ? 'bg-pink-500' : status?.isSet ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {status?.isRevealed ? 'Revealed' : status?.isSet ? (isScheduledMode ? 'Scheduled' : 'Ready') : 'Setup'}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2.5 max-w-md w-full rounded-xl bg-white dark:bg-[#131b2e] border border-slate-200/90 dark:border-slate-800 focus-within:border-indigo-500 dark:focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15 px-3 py-1.5 transition-all">
            <label
              htmlFor="event-title-input"
              className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 select-none"
            >
              Party title
            </label>
            <span aria-hidden="true" className="h-3.5 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />
            <input
              id="event-title-input"
              type="text"
              maxLength={80}
              disabled={revealState.loading}
              value={revealState.eventTitle || ''}
              onChange={e => revealSettingsRef.current?.setEventTitle(e.target.value)}
              placeholder="Add a title (optional)"
              className="flex-1 min-w-0 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm font-medium focus:outline-none py-0.5 disabled:opacity-50"
            />
            {revealState.eventTitle && (
              <button
                type="button"
                onClick={() => revealSettingsRef.current?.setEventTitle('')}
                aria-label="Clear party title"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
              >
                <CloseIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/90 dark:border-indigo-800/80 px-4 py-2.5 mb-5 flex items-center justify-between gap-3 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-medium"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <CheckIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="leading-snug">{feedback}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback('')}
              aria-label="Dismiss message"
              className="p-1 rounded-lg text-indigo-600/80 dark:text-indigo-300/80 hover:text-indigo-900 dark:hover:text-white shrink-0"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        )}
        {statusError && (
          <div role="alert" className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80 px-4 py-3 mb-5 text-sm text-amber-900 dark:text-amber-200">
            Status couldn’t refresh: {statusError}{' '}
            <button className="underline font-semibold ml-2 min-h-10" onClick={handleRefresh}>
              Try again
            </button>
          </div>
        )}

        {/* SURFACE 1: Status Hero & Primary Action (or Guided Setup) */}
        {status?.isRevealed ? (
          <section className="studio-card p-5 sm:p-6 mb-5 bg-gradient-to-b from-pink-50/45 to-white dark:from-pink-950/30 dark:to-[#131b2e] border-pink-200/80 dark:border-pink-900/70">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-pink-100 dark:bg-pink-900/60 text-pink-600 dark:text-pink-300 flex items-center justify-center shrink-0">
                  <PartyIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-slate-900 dark:text-white font-bold text-lg sm:text-xl leading-snug">
                    You&apos;ve revealed!
                  </h2>
                  <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm mt-0.5 leading-relaxed">
                    Your link stays active for 60 days for late guests and keepsake downloads.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/reveal/${user.revealCode}`)}
                  className="flex-1 sm:flex-none btn-primary text-sm py-2.5 px-5"
                >
                  Open Reveal Page
                </button>
                <button
                  type="button"
                  onClick={() => copyLink('reveal')}
                  className="flex-1 sm:flex-none btn-secondary text-sm py-2.5 px-4 inline-flex items-center justify-center gap-1.5"
                >
                  {copied === 'reveal' ? (
                    <>
                      <CheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <span>Share reveal link</span>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-pink-200/60 dark:border-pink-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Want to run another reveal?</span>
              {!confirmReset && (
                <button
                  type="button"
                  onClick={() => {
                    setHostError('');
                    setConfirmReset(true);
                  }}
                  className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                >
                  <ReplayIcon className="w-3.5 h-3.5" />
                  <span>Reset &amp; start fresh</span>
                </button>
              )}
            </div>

            {confirmReset && (
              <div className="mt-3.5 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-sm animate-fade-in">
                <p className="text-rose-900 dark:text-rose-200 font-semibold mb-1">Start a fresh reveal?</p>
                <p className="text-rose-800/80 dark:text-rose-200/80 text-xs mb-3.5 leading-relaxed">
                  Clears the current answer and guest votes. Your theme, music, and links stay saved.
                </p>
                {hostError && (
                  <p role="alert" className="text-rose-700 dark:text-rose-300 text-xs font-medium mb-3">
                    {hostError}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-secondary py-2 px-4 text-xs">
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={hostSaving}
                    onClick={handleHostReset}
                    className="py-2 px-4 rounded-full bg-rose-600 text-white font-semibold text-xs hover:bg-rose-700 disabled:opacity-60 transition-colors"
                  >
                    {hostSaving ? 'Resetting…' : 'Yes, reset reveal'}
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : status?.isSet && !hostEditing ? (
          <section className="studio-card p-5 sm:p-6 mb-5 bg-gradient-to-b from-emerald-50/40 to-white dark:from-emerald-950/25 dark:to-[#131b2e] border-emerald-200/80 dark:border-emerald-900/70">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  {isScheduledMode ? <ClockIcon className="w-5 h-5" /> : <GiftIcon className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <h2 className="text-slate-900 dark:text-white font-bold text-lg sm:text-xl leading-snug">
                    {isScheduledMode ? 'Your reveal party is scheduled' : 'Your reveal is ready'}
                  </h2>
                  <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm mt-0.5 leading-relaxed">
                    {isScheduledMode
                      ? `Unlocks automatically on ${formatScheduledDateTime(revealState.scheduledAt)}.`
                      : revealState.revealMode === 'synced'
                        ? 'Guests wait in the lobby until you tap Reveal Now for everyone.'
                        : 'Guests can open your link and start their countdown anytime.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  className="py-3 px-6 rounded-full font-semibold text-sm bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 shadow-sm transition-all whitespace-nowrap"
                  onClick={async () => {
                    if (await revealSettingsRef.current?.flush()) navigate(`/reveal/${user.revealCode}`);
                    else setFeedback('Your settings haven’t saved yet. Retry the save below before opening your reveal.');
                  }}
                >
                  {isScheduledMode ? 'Open Party Lobby' : 'Open Reveal Page'}
                </button>
              </div>
            </div>

            {isScheduledMode && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInlineSchedule(s => !s)}
                  aria-expanded={showInlineSchedule}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-400 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors"
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>{showInlineSchedule ? 'Hide date & time editor' : 'Change date & time'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadIcsFile({
                      title: revealState.eventTitle,
                      startIso: revealState.scheduledAt,
                      revealUrl: getLink('reveal'),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <CalendarIcon className="w-3.5 h-3.5" />
                  <span>Add to Calendar</span>
                </button>
              </div>
            )}

            {isScheduledMode && showInlineSchedule && (
              <div className="mt-3.5 text-left rounded-2xl border border-indigo-200/90 dark:border-indigo-800/80 bg-white/95 dark:bg-slate-900/85 p-4 space-y-3 shadow-studio-sm overflow-hidden animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-200">
                    Party Reveal Time {localTzLabel ? `(${localTzLabel})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await revealSettingsRef.current?.flush();
                      setShowInlineSchedule(false);
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
                  >
                    Done
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['1h', 'In 1 hour'],
                    ['tonight', 'Tonight 7 PM'],
                    ['tomorrow', 'Tomorrow 6 PM'],
                    ['weekend', 'Saturday 5 PM'],
                  ].map(([preset, label]) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyInlineScheduleIso(getPresetScheduleIso(preset))}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <label htmlFor="inline-schedule-date" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Date
                    </label>
                    <input
                      id="inline-schedule-date"
                      type="date"
                      value={inlineDateParts.date}
                      onChange={e => {
                        const iso = fromLocalDateTimeInputs(e.target.value, inlineDateParts.time || '18:00');
                        if (iso) applyInlineScheduleIso(iso);
                      }}
                      className="block w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="inline-schedule-time" className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Time
                    </label>
                    <input
                      id="inline-schedule-time"
                      type="time"
                      value={inlineDateParts.time}
                      onChange={e => {
                        const fallbackDate = inlineDateParts.date || toLocalDateTimeInputs(getPresetScheduleIso('tomorrow')).date;
                        const iso = fromLocalDateTimeInputs(fallbackDate, e.target.value);
                        if (iso) applyInlineScheduleIso(iso);
                      }}
                      className="block w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {revealState.saveStatus === 'pending'
                    ? 'Saving new party time…'
                    : 'Saves automatically and updates any guests already in the lobby.'}
                </p>
              </div>
            )}

            <div className="mt-4 pt-3.5 border-t border-emerald-200/60 dark:border-emerald-900/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              {status?.setBy === 'host' ? (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <LockIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Encrypted · hidden on screen
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setHostEditing(true)}
                      className="text-indigo-700 dark:text-indigo-300 font-semibold hover:underline"
                    >
                      Change answer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 font-medium"
                    >
                      Reset
                    </button>
                  </div>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <LockIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Locked privately by your Secret Keeper, hidden from you too.
                </span>
              )}
            </div>

            {confirmReset && (
              <div className="mt-3.5 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-sm animate-fade-in">
                <p className="text-rose-900 dark:text-rose-200 font-medium mb-3">Clear your saved answer and start fresh?</p>
                <div className="flex gap-2">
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
        ) : null}

        {/* Google Material 3 Underline Tab Bar */}
        {!hostEditing && (
          <div
            ref={tabBarRef}
            role="tablist"
            aria-label="Dashboard sections"
            className="flex items-center sm:gap-1 border-b border-slate-200 dark:border-slate-800 mb-5 scroll-mt-20"
          >
            {dashboardTabs.map(tab => {
              const selected = resolvedTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'votes') handleRefresh();
                  }}
                  className={`relative flex-1 sm:flex-none justify-center px-2 sm:px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap inline-flex items-center gap-1.5 sm:gap-2 transition-colors ${
                    selected
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.id === 'setup' && <GiftIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
                  {tab.id === 'share' && (
                    <svg
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                    </svg>
                  )}
                  {tab.id === 'customize' && (
                    <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.85} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                  )}
                  {tab.id === 'votes' && <PollIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />}
                  <span>{tab.label}</span>
                  {tab.badge != null && (
                    <span
                      className={`rounded-full px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-[11px] font-bold tabular-nums leading-none ${
                        selected
                          ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-700 dark:text-indigo-200'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-1.5 sm:inset-x-2 bottom-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* TAB PANEL: Focused Setup (or Editing Answer) */}
        {!isReadyOrRevealed && resolvedTab === 'setup' && (
          <section className="studio-card p-6 sm:p-8 mb-8">
            {/* Elite Google-style Step 1 Forced-Choice Selector (no pre-selected default!) */}
            {!hostEditing && (
              <div className={setupPath ? 'mb-7' : ''}>
                <div className="text-center mb-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/80 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-700 dark:text-indigo-300 mb-2.5">
                    Step 1 · Choose first
                  </span>
                  <h2 className="text-slate-900 dark:text-white font-bold text-xl sm:text-2xl mb-1">
                    Do you already know the baby&apos;s gender?
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm max-w-md mx-auto">
                    {setupPath
                      ? 'You can switch paths anytime before the reveal is locked in.'
                      : 'Select one option below to continue setting up your reveal.'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Choose how to set the gender"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupPath === 'known'}
                    onClick={() => setSetupPath('known')}
                    className={`relative text-left rounded-2xl border-2 p-4 transition-all ${
                      setupPath === 'known'
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/75 dark:bg-indigo-950/50 shadow-studio-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          setupPath === 'known'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <CalendarIcon className="w-4 h-4" />
                      </span>
                      {setupPath === 'known' ? (
                        <span className="w-5 h-5 rounded-full bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shrink-0">
                          <CheckIcon className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Select →</span>
                      )}
                    </div>
                    <span
                      className={`block font-display font-bold text-sm leading-snug ${
                        setupPath === 'known'
                          ? 'text-indigo-950 dark:text-white'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      I already know
                    </span>
                    <span className="block text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      Pick Boy, Girl, or Twins yourself and schedule a live reveal party for friends &amp; family.
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={setupPath === 'surprise'}
                    onClick={() => setSetupPath('surprise')}
                    className={`relative text-left rounded-2xl border-2 p-4 transition-all ${
                      setupPath === 'surprise'
                        ? 'border-pink-500 dark:border-pink-400 bg-pink-50/70 dark:bg-pink-950/45 shadow-studio-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-pink-300 dark:hover:border-pink-700 hover:bg-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          setupPath === 'surprise'
                            ? 'bg-pink-600 text-white shadow-sm'
                            : 'bg-white dark:bg-slate-800 text-pink-600 dark:text-pink-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <ShieldLockIcon className="w-4 h-4" />
                      </span>
                      {setupPath === 'surprise' ? (
                        <span className="w-5 h-5 rounded-full bg-pink-600 dark:bg-pink-500 text-white flex items-center justify-center shrink-0">
                          <CheckIcon className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-pink-600 dark:text-pink-300">Select →</span>
                      )}
                    </div>
                    <span
                      className={`block font-display font-bold text-sm leading-snug ${
                        setupPath === 'surprise'
                          ? 'text-pink-950 dark:text-white'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      Keep it a secret from me
                    </span>
                    <span className="block text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      Send a private link to your doctor, clinic, or friend so it stays a surprise for you too.
                    </span>
                  </button>
                </div>
              </div>
            )}

            {setupPath === 'known' || hostEditing ? (
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 animate-fade-in">
                <div className="text-center mb-6">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400 mb-1.5">
                    {hostEditing ? 'Update your answer' : 'Step 2 · Set the surprise'}
                  </span>
                  <h2 className="text-slate-900 dark:text-white font-bold text-xl sm:text-2xl mb-1.5">
                    {hostEditing ? 'Choose the updated gender' : 'Pick the gender to reveal to your guests'}
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto">
                    Encrypted immediately and hidden from guests until your scheduled time or live reveal.
                  </p>
                </div>

                {/* Single / Twins / Triplets quick picker */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                  {BABY_COUNT_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleHostBabyCountChange(opt.value)}
                      aria-pressed={hostBabyCount === opt.value}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                        hostBabyCount === opt.value
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                          : 'bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <BabyCountIcon count={opt.value} className="w-4 h-4" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>

                {hostBabyCount === 1 ? (
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-5">
                    <button
                      type="button"
                      aria-pressed={hostChoices[0] === 'boy'}
                      onClick={() => handleHostPick(0, 'boy')}
                      className={`p-6 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-center ${
                        hostChoices[0] === 'boy'
                          ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                          : 'bg-blue-50/60 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/80 text-blue-950 dark:text-blue-100 hover:border-blue-400'
                      }`}
                    >
                      <span
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                          hostChoices[0] === 'boy'
                            ? 'bg-white/20 text-white'
                            : 'bg-blue-100 dark:bg-blue-900/70 text-blue-600 dark:text-blue-300'
                        }`}
                      >
                        <GenderEmblemIcon gender="boy" className="w-7 h-7" />
                      </span>
                      <span className="font-bold text-lg">It&apos;s a Boy</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={hostChoices[0] === 'girl'}
                      onClick={() => handleHostPick(0, 'girl')}
                      className={`p-6 rounded-2xl border-2 text-center transition-all flex flex-col items-center justify-center ${
                        hostChoices[0] === 'girl'
                          ? 'bg-pink-600 border-pink-600 text-white shadow-md'
                          : 'bg-pink-50/60 dark:bg-pink-950/45 border-pink-200 dark:border-pink-800/80 text-pink-950 dark:text-pink-100 hover:border-pink-400'
                      }`}
                    >
                      <span
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                          hostChoices[0] === 'girl'
                            ? 'bg-white/20 text-white'
                            : 'bg-pink-100 dark:bg-pink-900/70 text-pink-600 dark:text-pink-300'
                        }`}
                      >
                        <GenderEmblemIcon gender="girl" className="w-7 h-7" />
                      </span>
                      <span className="font-bold text-lg">It&apos;s a Girl</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-w-md mx-auto mb-5">
                    {Array.from({ length: hostBabyCount }).map((_, idx) => (
                      <div key={idx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-3.5 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                          Baby {idx + 1}
                        </span>
                        <div className="grid grid-cols-2 gap-2 flex-1 max-w-[240px]">
                          <button
                            type="button"
                            aria-pressed={hostChoices[idx] === 'boy'}
                            onClick={() => handleHostPick(idx, 'boy')}
                            className={`py-2 px-3 rounded-xl border-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                              hostChoices[idx] === 'boy'
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                            }`}
                          >
                            <GenderEmblemIcon gender="boy" className="w-3.5 h-3.5" />
                            <span>Boy</span>
                          </button>
                          <button
                            type="button"
                            aria-pressed={hostChoices[idx] === 'girl'}
                            onClick={() => handleHostPick(idx, 'girl')}
                            className={`py-2 px-3 rounded-xl border-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                              hostChoices[idx] === 'girl'
                                ? 'bg-pink-600 text-white border-pink-600'
                                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-pink-400'
                            }`}
                          >
                            <GenderEmblemIcon gender="girl" className="w-3.5 h-3.5" />
                            <span>Girl</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {hostError && (
                  <p role="alert" className="text-rose-600 dark:text-rose-400 text-sm text-center mb-3">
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
            ) : setupPath === 'surprise' ? (
              /* Secret Keeper Flow */
              <div className="text-center pt-5 border-t border-slate-100 dark:border-slate-800 animate-fade-in">
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-pink-600 dark:text-pink-400 mb-1.5">
                  Step 2 · Secret Keeper
                </span>
                <h2 className="text-slate-900 dark:text-white font-bold text-xl sm:text-2xl mb-2">
                  Send this to your secret keeper
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 max-w-md mx-auto leading-relaxed">
                  Send this private link to your doctor, clinic, or a trusted friend. They can pick{' '}
                  <strong className="text-slate-900 dark:text-white">1 Baby, Twins, or Triplets</strong> and choose{' '}
                  <strong className="text-slate-900 dark:text-white">Boy</strong> or <strong className="text-slate-900 dark:text-white">Girl</strong>, keeping it hidden from you too.
                </p>

                <div className="flex flex-col items-stretch gap-3 max-w-md mx-auto">
                  <button
                    type="button"
                    disabled={copying === 'doctor'}
                    onClick={() => copyLink('doctor')}
                    className="w-full min-h-12 flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold hover:bg-slate-800 dark:hover:bg-slate-100 shadow-sm transition-colors disabled:cursor-wait"
                  >
                    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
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
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                    >
                      {copied === 'doctor-msg' && <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                      <span>{copied === 'doctor-msg' ? 'Message copied' : 'Copy message'}</span>
                    </button>
                    {canNativeShare() && (
                      <button
                        type="button"
                        onClick={() => handleNativeShare('doctor')}
                        className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                      >
                        Share…
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => window.open(getLink('doctor'), '_blank', 'noopener,noreferrer')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                    >
                      Open for someone beside me
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQR('doctor')}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                    >
                      QR code
                    </button>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>Waiting on their pick? We check automatically, or</span>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-semibold underline underline-offset-2 disabled:opacity-50"
                  >
                    {refreshing ? 'checking…' : 'check now'}
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        )}

        {/* TAB PANEL: Share & Timing */}
        {resolvedTab === 'share' && (
          <section className="studio-card p-5 sm:p-6 mb-8 space-y-6">
            {/* Part A: Clean Google-style Share Link Bar */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-slate-900 dark:text-white font-bold text-base">Share with guests</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                    Guests need no account. They can vote, react live, and save a keepsake card.
                  </p>
                </div>
                {totalVotes > 0 && canShowVotesTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('votes');
                      handleRefresh();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-950/90 border border-indigo-200 dark:border-indigo-800/80 px-3 py-1 text-xs font-semibold text-indigo-800 dark:text-indigo-200 tabular-nums transition-colors"
                  >
                    <PollIcon className="w-3.5 h-3.5" />
                    <span>
                      {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                    </span>
                  </button>
                )}
              </div>

            {/* Copyable Link Bar */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-700/80 p-1.5 pl-3.5 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1 py-1 sm:py-0">
                <svg
                  className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.85}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                </svg>
                <span className="text-xs sm:text-sm font-mono text-slate-700 dark:text-slate-200 truncate select-all">
                  {getLink('reveal').replace(/^https?:\/\//, '')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyLink('reveal')}
                className="min-h-10 px-4 py-2 rounded-xl sm:rounded-full text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  {copied === 'reveal' ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  )}
                </svg>
                <span>{copied === 'reveal' ? 'Link copied' : 'Copy guest link'}</span>
              </button>
            </div>

            {/* Quiet Quick-Share Actions */}
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => copyToClipboard(getGuestInviteText(), 'reveal-msg', 'Invite message copied. Ready to paste in WhatsApp or SMS.')}
                className="min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition-colors"
              >
                {copied === 'reveal-msg' && <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                <span>{copied === 'reveal-msg' ? 'Invite copied' : 'Copy invite text'}</span>
              </button>

              <a
                href={buildWhatsAppUrl(getGuestInviteText())}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 inline-flex items-center gap-1.5 transition-colors"
              >
                WhatsApp
              </a>

              {canNativeShare() && (
                <button
                  type="button"
                  onClick={() => handleNativeShare('reveal')}
                  className="min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Share…
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowQR('reveal')}
                aria-label="Show guest QR code"
                title="Show QR Code"
                className="min-h-9 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors"
              >
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span>QR code</span>
              </button>
            </div>

            {/* Dedicated Quiet Guest Password Row */}
            <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80">
              {passwordEnabled && !showPasswordSection ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70">
                  <span className="inline-flex items-center gap-2 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
                    <ShieldCheckIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    Guest password protection is enabled
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPasswordError('');
                        setShowPasswordSection(true);
                      }}
                      disabled={passwordSaving}
                      aria-label="Manage guest password"
                      className="text-emerald-800 dark:text-emerald-300 hover:text-indigo-700 dark:hover:text-indigo-300 text-xs font-semibold underline"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={handlePasswordRemove}
                      disabled={passwordSaving}
                      className="text-emerald-800 dark:text-emerald-300 hover:text-rose-700 dark:hover:text-rose-300 text-xs font-semibold underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <LockIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    <span>Optional guest password to lock your reveal link</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordError('');
                      setShowPasswordSection(open => !open);
                    }}
                    title={passwordEnabled ? 'Manage guest password' : 'Password protect this reveal'}
                    aria-label={passwordEnabled ? 'Manage guest password' : 'Password protect this reveal'}
                    aria-expanded={showPasswordSection}
                    className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0"
                  >
                    {showPasswordSection ? 'Hide' : passwordEnabled ? 'Manage password' : 'Add password'}
                  </button>
                </div>
              )}

              {passwordError && !showPasswordSection && (
                <p role="alert" className="text-rose-600 dark:text-rose-400 text-xs font-medium mt-2">
                  {passwordError}
                </p>
              )}

              {showPasswordSection && (
                <form
                  onSubmit={handlePasswordSave}
                  className="mt-3 p-4 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/90 dark:border-slate-700/80 animate-fade-in"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                        <ShieldLockIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                          {passwordEnabled ? 'Update guest password' : 'Guest password protection'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Guests enter this password before opening your reveal link.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordSection(false);
                        setPasswordInput('');
                        setPasswordError('');
                        setShowPasswordChars(false);
                      }}
                      aria-label="Cancel guest password"
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1 min-w-0">
                      <input
                        type={showPasswordChars ? 'text' : 'password'}
                        aria-label="Set reveal password"
                        placeholder={passwordEnabled ? 'Enter new password (4+ characters)' : 'Set a password (4+ characters)'}
                        value={passwordInput}
                        onChange={e => {
                          setPasswordInput(e.target.value);
                          if (passwordError) setPasswordError('');
                        }}
                        className="w-full bg-white dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl pl-3.5 pr-10 py-2.5 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordChars(s => !s)}
                        aria-label={showPasswordChars ? 'Hide guest password' : 'Show guest password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                      >
                        {showPasswordChars ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                      </button>
                    </div>
                    <button
                      type="submit"
                      disabled={passwordSaving || passwordInput.trim().length < 4}
                      className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-40 transition-colors shrink-0"
                    >
                      {passwordSaving ? 'Saving…' : 'Save password'}
                    </button>
                  </div>

                  {passwordError ? (
                    <p role="alert" className="text-rose-600 dark:text-rose-400 text-xs font-medium mt-2">
                      {passwordError}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                      {passwordInput.trim().length >= 4
                        ? 'Ready to save. Share this password separately with your guests.'
                        : 'Minimum 4 characters required.'}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>

          {/* Part B: Clean 3-Option Reveal Mode & Schedule Selector */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            <RevealModeSelector
              revealMode={revealState.revealMode}
              scheduledAt={revealState.scheduledAt}
              eventTitle={revealState.eventTitle}
              revealUrl={getLink('reveal')}
              hideScheduleEditor={isScheduledMode && showInlineSchedule}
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
          </div>

          {/* Part C: Live Reveal Style Summary Strip (Zero-clutter discoverability for Customize tab) */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
            {(() => {
              const styleObj = REVEAL_STYLES.find(s => s.id === (revealState.revealStyle || 'balloons')) || REVEAL_STYLES[0];
              const themeObj = THEME_COLORS[revealState.theme] || THEME_COLORS.classic;
              const openCustomize = () => {
                setActiveTab('customize');
                requestAnimationFrame(() => tabBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
              };
              return (
                <button
                  type="button"
                  onClick={openCustomize}
                  className="group w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/55 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 p-3.5 sm:px-4 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0 shadow-studio-sm">
                      <RevealStyleIcon styleId={styleObj.id} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                        Reveal style, music &amp; emojis
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        <span>{styleObj.label}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <span className="inline-flex -space-x-0.5" aria-hidden="true">
                            <span className="w-2.5 h-2.5 rounded-full ring-1 ring-white dark:ring-slate-900" style={{ backgroundColor: themeObj.boy[2] }} />
                            <span className="w-2.5 h-2.5 rounded-full ring-1 ring-white dark:ring-slate-900" style={{ backgroundColor: themeObj.girl[2] }} />
                          </span>
                          <span>{themeObj.label}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{revealState.countdownDuration || 5}s</span>
                        <span aria-hidden="true">·</span>
                        <span
                          aria-label="Selected reveal emojis"
                          style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                        >
                          {revealState.boyEmoji || '👦'} {revealState.girlEmoji || '👧'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center gap-1 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 group-hover:border-indigo-300 dark:group-hover:border-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shrink-0 self-start sm:self-center transition-colors">
                    <span>Customize</span>
                    <span className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true">→</span>
                  </span>
                </button>
              );
            })()}
          </div>
        </section>
        )}

        {/* TAB PANEL: Customize (Always mounted so preferences stay synced across tabs) */}
        <section className={resolvedTab === 'customize' ? 'studio-card overflow-hidden mb-8' : 'hidden'}>
          <RevealSettings
            ref={revealSettingsRef}
            embedded
            alwaysExpanded
            headerActions={
              <>
                <a
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-blue-200 dark:border-blue-800/80 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-950/80 text-blue-800 dark:text-blue-200 font-semibold py-1.5 px-3.5 text-xs transition-colors"
                  href={`/reveal/${user.revealCode}?preview=true&gender=boy`}
                  onClick={event => openPreview(event, 'boy')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <GenderEmblemIcon gender="boy" className="w-3.5 h-3.5" />
                  <span>Boy preview</span>
                </a>
                <a
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-pink-200 dark:border-pink-800/80 bg-pink-50 dark:bg-pink-950/50 hover:bg-pink-100 dark:hover:bg-pink-950/80 text-pink-800 dark:text-pink-200 font-semibold py-1.5 px-3.5 text-xs transition-colors"
                  href={`/reveal/${user.revealCode}?preview=true&gender=girl`}
                  onClick={event => openPreview(event, 'girl')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <GenderEmblemIcon gender="girl" className="w-3.5 h-3.5" />
                  <span>Girl preview</span>
                </a>
              </>
            }
            isGenderSet={status?.isSet}
            isRevealed={status?.isRevealed}
            canEditBabyCount={status?.setBy === 'host' && !status?.isRevealed}
            hideBabyCount={setupPath === 'surprise' || status?.setBy === 'keeper'}
            defaultModeOnNew={searchParams.get('intent') === 'known' ? 'scheduled' : null}
            revealCode={user?.revealCode}
            onStateChange={setRevealState}
          />
        </section>

        {/* TAB PANEL: Guest Voting Results */}
        {canShowVotesTab && resolvedTab === 'votes' && (() => {
          const votesData = status?.votes || { boy: 0, girl: 0, mixed: 0, total: 0 };
          const isHidingMultiples = Boolean(
            revealState.hideMultiplesBeforeReveal === true && (revealState.babyCount || 1) >= 2 && !status?.isRevealed
          );
          const babyCount = isHidingMultiples ? 1 : (revealState.babyCount || 1);
          const showMixed = babyCount >= 2 || (votesData.mixed || 0) > 0;
          const voteRows = showMixed
            ? [
                {
                  id: 'boy',
                  label: babyCount === 2 ? 'Twin Boys' : 'All Boys',
                  count: votesData.boy || 0,
                  bar: 'bg-sky-500',
                  card: 'bg-sky-50/75 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/70',
                  icon: 'bg-sky-100 dark:bg-sky-900/70 text-sky-700 dark:text-sky-300',
                  pctText: 'text-sky-800 dark:text-sky-200',
                },
                {
                  id: 'mixed',
                  label: 'Boy & Girl',
                  count: votesData.mixed || 0,
                  bar: 'bg-purple-500',
                  card: 'bg-purple-50/75 dark:bg-purple-950/40 border-purple-200/80 dark:border-purple-800/70',
                  icon: 'bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300',
                  pctText: 'text-purple-800 dark:text-purple-200',
                },
                {
                  id: 'girl',
                  label: babyCount === 2 ? 'Twin Girls' : 'All Girls',
                  count: votesData.girl || 0,
                  bar: 'bg-pink-500',
                  card: 'bg-pink-50/75 dark:bg-pink-950/40 border-pink-200/80 dark:border-pink-800/70',
                  icon: 'bg-pink-100 dark:bg-pink-900/70 text-pink-700 dark:text-pink-300',
                  pctText: 'text-pink-800 dark:text-pink-200',
                },
              ]
            : [
                {
                  id: 'boy',
                  label: 'Team Boy',
                  count: votesData.boy || 0,
                  bar: 'bg-sky-500',
                  card: 'bg-sky-50/75 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/70',
                  icon: 'bg-sky-100 dark:bg-sky-900/70 text-sky-700 dark:text-sky-300',
                  pctText: 'text-sky-800 dark:text-sky-200',
                },
                {
                  id: 'girl',
                  label: 'Team Girl',
                  count: votesData.girl || 0,
                  bar: 'bg-pink-500',
                  card: 'bg-pink-50/75 dark:bg-pink-950/40 border-pink-200/80 dark:border-pink-800/70',
                  icon: 'bg-pink-100 dark:bg-pink-900/70 text-pink-700 dark:text-pink-300',
                  pctText: 'text-pink-800 dark:text-pink-200',
                },
              ];

          return (
            <section id="guest-voting-results" className="studio-card p-5 sm:p-6 mb-8 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-slate-900 dark:text-white font-bold text-base">Guest Voting Results</h2>
                    {isHidingMultiples && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/70 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-200">
                        <ShieldLockIcon className="w-3 h-3" />
                        {(revealState.babyCount || 2) === 2 ? 'Twins' : 'Triplets'} hidden from guests
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                    One vote per device · Guests can switch until the reveal starts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                >
                  <ReplayIcon className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
                </button>
              </div>

              {totalVotes === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/50 p-7 text-center">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">No guest votes yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                    Share your guest link so friends and family can cast their guess before the big moment.
                  </p>
                  <button
                    type="button"
                    onClick={() => copyLink('reveal')}
                    className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
                  >
                    {copied === 'reveal' ? (
                      <>
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Link copied</span>
                      </>
                    ) : (
                      <span>Copy guest link</span>
                    )}
                  </button>
                </div>
              ) : (
                <>
                  <div className={`grid gap-3 ${voteRows.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
                    {voteRows.map(row => {
                      const pct = Math.round((row.count / totalVotes) * 100);
                      return (
                        <div key={row.id} className={`rounded-2xl border p-4 ${row.card}`}>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${row.icon}`}>
                              <GenderEmblemIcon gender={row.id} className="w-4 h-4" />
                            </span>
                            <span className={`font-display font-extrabold text-xl tabular-nums ${row.pctText}`}>
                              {pct}%
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                            {row.label}
                          </p>
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {row.count} {row.count === 1 ? 'vote' : 'votes'}
                          </p>
                          {row.count > 0 && (() => {
                            const namedVoters = Array.isArray(votesData.voters?.[row.id]) ? votesData.voters[row.id] : [];
                            const anonCount = Math.max(0, row.count - namedVoters.length);
                            return (
                              <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-black/5 dark:border-white/10">
                                {namedVoters.slice(0, 6).map((name, idx) => (
                                  <span
                                    key={`${name}-${idx}`}
                                    className="rounded-full bg-white/80 dark:bg-slate-900/70 border border-black/10 dark:border-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-200 truncate max-w-[110px]"
                                  >
                                    {name}
                                  </span>
                                ))}
                                {namedVoters.length > 6 && (
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
                                    +{namedVoters.length - 6} more
                                  </span>
                                )}
                                {anonCount > 0 && (
                                  <span className="rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                                    {anonCount} anonymous
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2.5 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden flex gap-0.5 p-0.5">
                      {voteRows.map(row => {
                        if (!row.count) return null;
                        return (
                          <div
                            key={row.id}
                            className={`${row.bar} rounded-full transition-all duration-500`}
                            style={{ width: `${(row.count / totalVotes) * 100}%` }}
                          />
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 text-right tabular-nums">
                      Total: {totalVotes} {totalVotes === 1 ? 'guest vote' : 'guest votes'}
                    </p>
                  </div>
                </>
              )}
            </section>
          );
        })()}

        {/* Quiet Google-style Feedback Strip (non-intrusive, always easy to find) */}
        <section
          aria-label="Share feedback"
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/70 dark:bg-[#131b2e]/60 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
              <FeedbackIcon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                Have an idea or feedback to share?
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                Tell us what worked well or what would make your reveal even better.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="self-start sm:self-center shrink-0 px-4 py-2 rounded-full text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500/70 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
          >
            Share feedback
          </button>
        </section>
      </main>

      <FeedbackDialog
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        userEmail={user?.email}
        context={{
          page: 'dashboard',
          activeTab: resolvedTab,
          revealStatus: status?.isRevealed ? 'revealed' : status?.isSet ? 'ready' : 'setup',
        }}
      />

      {/* Portaled QR Code Dialog */}
      {showQR &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-sm overflow-y-auto"
            onClick={() => setShowQR(null)}
          >
            <div
              ref={qrRef}
              role="dialog"
              aria-modal="true"
              aria-label="Share link with QR code"
              className="my-auto bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200 dark:border-slate-700/80 p-6 sm:p-8 max-w-sm w-full shadow-2xl text-center animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                {showQR === 'doctor' ? <ShieldLockIcon className="w-6 h-6" /> : <GiftIcon className="w-6 h-6" />}
              </div>
              <h3 className="text-slate-900 dark:text-white font-bold text-xl mb-1">
                {showQR === 'doctor' ? 'The Secret Keeper' : 'The Big Reveal'}
              </h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">Scan to open on another device</p>

              <div className="bg-white rounded-2xl p-4 inline-block border border-slate-200 dark:border-slate-700 mb-5">
                <QRCodeSVG value={getLink(showQR)} size={184} level="H" includeMargin={false} />
              </div>

              <p className="text-slate-500 dark:text-slate-300 text-xs mb-5 font-mono break-all bg-slate-50 dark:bg-slate-900/80 rounded-xl p-2.5 border border-slate-200 dark:border-slate-800">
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
          </div>,
          document.body
        )}

      <Footer />
    </div>
  );
}

export default Dashboard;
