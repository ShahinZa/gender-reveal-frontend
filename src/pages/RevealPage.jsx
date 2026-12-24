import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { genderService, authService } from '../api';
import apiClient from '../api/apiClient';
import { getRevealAccess } from '../api/revealAccess';
import { useCountdown, useAudio, useHeartReactions, useRevealTheme } from '../hooks';
import { getDefaultCountdownAudioUrl } from '../hooks/useAudio';
import { Button, Card, Spinner, Alert } from '../components/common';
import HeartReactions from '../components/HeartReactions';
import RevealOpeningStage from '../components/RevealOpeningStage';
import TeamVoteWidget from '../components/TeamVoteWidget';
import {
  THEME_COLORS,
  INTENSITY_SETTINGS,
  DEFAULT_PREFERENCES,
  getEffectiveIntensityKey,
} from '../constants/revealThemes';
import {
  formatScheduledDateTime,
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from '../utils/calendarUtils';
import { saveOrShareKeepsakeCard } from '../utils/keepsakeUtils';

const PreviewBadge = ({ isPreviewMode }) => {
  if (!isPreviewMode) return null;
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-purple-500/35 to-pink-500/35 backdrop-blur-md text-white text-xs font-medium px-4 py-2 rounded-full border border-white/20 shadow-lg">
      <span className="flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        Preview Mode
      </span>
    </div>
  );
};

const SOCKET_URL = import.meta.env.VITE_API_URL || 'https://backend.babyreveal.party';
const API_URL = import.meta.env.VITE_API_URL || 'https://backend.babyreveal.party';

const buildAudioUrl = relativePath => {
  if (!relativePath) return null;
  return `${API_URL}${relativePath}`;
};

const getOrCreateVoterId = () => {
  try {
    const key = 'br_voter_id';
    let id = localStorage.getItem(key);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `v_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
          : `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
};

const getSavedVote = code => {
  try {
    return localStorage.getItem(`br_vote_${String(code || '').toUpperCase()}`) || null;
  } catch {
    return null;
  }
};

const saveVoteLocally = (code, choice) => {
  try {
    localStorage.setItem(`br_vote_${String(code || '').toUpperCase()}`, choice);
  } catch {
    // Ignore storage errors
  }
};

const formatRemainingParts = ms => {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = n => String(n).padStart(2, '0');
  return { days: pad(days), hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) };
};

function RevealPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isPreviewMode = searchParams.get('preview') === 'true';
  const previewGender = searchParams.get('gender');

  const [step, setStep] = useState('loading');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [gender, setGender] = useState(null);
  const [genders, setGenders] = useState(null);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [scheduleUnlockedBanner, setScheduleUnlockedBanner] = useState(false);

  // Voting state
  const [votes, setVotes] = useState({ boy: 0, girl: 0, mixed: 0, total: 0 });
  const [myVote, setMyVote] = useState(() => getSavedVote(code));
  const [votingBusy, setVotingBusy] = useState(false);
  const [voteError, setVoteError] = useState('');

  // Keepsake download feedback
  const [savingCard, setSavingCard] = useState(false);
  const [cardNotice, setCardNotice] = useState('');

  // Sound gate state
  const [enablingSound, setEnablingSound] = useState(false);
  const [pendingReveal, setPendingReveal] = useState(false);
  const pendingEventRef = useRef(null);
  const startingRef = useRef(false);
  const realtimeProtocolRef = useRef(1);

  // Password protection state
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  // Synced & Scheduled reveal state
  const [viewerCount, setViewerCount] = useState(1);
  const [isHost, setIsHost] = useState(false);
  const [remainingMs, setRemainingMs] = useState(null);
  const serverOffsetRef = useRef(0);
  const autoTriggerRef = useRef(false);
  const socketRef = useRef(null);
  const pollingRef = useRef(null);
  const spawnHeartRef = useRef(null);
  const handleRevealStartedRef = useRef(null);
  const checkStatusRef = useRef(null);
  const stepRef = useRef('loading');
  const cannonsRef = useRef(null);
  const openingTimeoutRef = useRef(null);
  const checkingStatusRef = useRef(false);
  const wakeLockRef = useRef(null);

  const {
    unlockAudio,
    isAudioUnlocked,
    primeAudioPlayback,
    preloadDrumroll,
    preloadCelebration,
    playDrumroll,
    playCelebration,
    stopAudio,
    audioStatus,
  } = useAudio();

  const { hearts, sendHeart, spawnHeart } = useHeartReactions({
    socketRef,
    roomCode: code,
    cooldownMs: 250,
    heartDuration: 2000,
  });

  const revealTheme = useRevealTheme({ preferences, gender: gender || 'boy', genders });
  spawnHeartRef.current = spawnHeart;

  const countdownAudioUrl = useMemo(
    () =>
      buildAudioUrl(preferences.customAudio?.countdown?.url) ||
      getDefaultCountdownAudioUrl(preferences.countdownDuration),
    [preferences.customAudio?.countdown?.url, preferences.countdownDuration]
  );
  const celebrationAudioUrl = useMemo(
    () => buildAudioUrl(preferences.customAudio?.celebration?.url) || '/celebration.mp3',
    [preferences.customAudio?.celebration?.url]
  );

  useEffect(() => {
    if (preferences.soundEnabled) {
      preloadDrumroll(countdownAudioUrl);
      preloadCelebration(celebrationAudioUrl);
    }
  }, [preferences.soundEnabled, countdownAudioUrl, celebrationAudioUrl, preloadDrumroll, preloadCelebration]);

  const triggerConfetti = useCallback(
    (revealedOutcome, withSound = true) => {
      const theme = THEME_COLORS[preferences.theme] || THEME_COLORS.classic;
      const intensity = INTENSITY_SETTINGS[getEffectiveIntensityKey(preferences.animationIntensity)];
      const colors =
        revealedOutcome === 'boy'
          ? theme.boy
          : revealedOutcome === 'girl'
            ? theme.girl
            : theme.mixed;

      if (withSound && preferences.soundEnabled) {
        playCelebration(celebrationAudioUrl);
      }

      confetti({
        particleCount: intensity.particleCount,
        spread: 100,
        origin: { y: 0.6 },
        ticks: intensity.confettiTicks,
        disableForReducedMotion: true,
        colors,
      });

      if (cannonsRef.current) {
        clearInterval(cannonsRef.current);
        cannonsRef.current = null;
      }
      const end = Date.now() + intensity.sideCannonDuration;
      const cannons = setInterval(() => {
        if (Date.now() >= end) {
          clearInterval(cannons);
          if (cannonsRef.current === cannons) cannonsRef.current = null;
          return;
        }
        confetti({
          particleCount: intensity.sideCannonParticles,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.8 },
          ticks: intensity.confettiTicks,
          disableForReducedMotion: true,
          colors,
        });
        confetti({
          particleCount: intensity.sideCannonParticles,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.8 },
          ticks: intensity.confettiTicks,
          disableForReducedMotion: true,
          colors,
        });
      }, intensity.sideCannonInterval);
      cannonsRef.current = cannons;
    },
    [preferences.theme, preferences.animationIntensity, preferences.soundEnabled, celebrationAudioUrl, playCelebration]
  );

  const onCountdownComplete = useCallback(() => {
    setStep('opening');
    if (preferences.soundEnabled) {
      playCelebration(celebrationAudioUrl);
    }
    openingTimeoutRef.current = setTimeout(() => {
      setStep('reveal');
      triggerConfetti(gender || 'boy', false);
    }, 1200);
  }, [gender, preferences.soundEnabled, celebrationAudioUrl, playCelebration, triggerConfetti]);

  const { count, start: startCountdown, reset: resetCountdown } = useCountdown(5, onCountdownComplete);

  const handleRevealStarted = useCallback(
    data => {
      if (!['boy', 'girl', 'mixed'].includes(data.gender)) return;
      if (stepRef.current === 'sound-gate') {
        pendingEventRef.current = { ...data, receivedAt: Date.now() };
        setPendingReveal(true);
        return;
      }
      if (['countdown', 'opening', 'reveal'].includes(stepRef.current)) {
        return;
      }

      const { gender: revealedGender, genders: revealedGenders, revealStartedAt, serverTime } = data;
      const countdownDuration = preferences?.countdownDuration || 5;

      const serverTimestamp = serverTime
        ? new Date(serverTime).getTime() + (data.receivedAt ? Date.now() - data.receivedAt : 0)
        : Date.now();
      const startTime = revealStartedAt ? new Date(revealStartedAt).getTime() : serverTimestamp;
      const elapsed = Math.max(0, (serverTimestamp - startTime) / 1000);

      setGender(revealedGender);
      if (Array.isArray(revealedGenders)) setGenders(revealedGenders);

      if (elapsed < countdownDuration) {
        stepRef.current = 'countdown';
        setStep('countdown');
        if (preferences.soundEnabled) {
          playDrumroll(countdownAudioUrl, countdownDuration - elapsed, countdownDuration);
        }
        startCountdown(countdownDuration - elapsed);
      } else if (elapsed < countdownDuration + 2) {
        stepRef.current = 'opening';
        setStep('opening');
        if (preferences.soundEnabled) {
          playCelebration(celebrationAudioUrl);
        }
        openingTimeoutRef.current = setTimeout(() => {
          setStep('reveal');
          triggerConfetti(revealedGender, false);
        }, Math.max(0, (countdownDuration + 1.2 - elapsed) * 1000));
      } else {
        stepRef.current = 'reveal';
        setStep('reveal');
        triggerConfetti(revealedGender);
      }
    },
    [preferences, countdownAudioUrl, celebrationAudioUrl, playDrumroll, playCelebration, startCountdown, triggerConfetti]
  );

  handleRevealStartedRef.current = handleRevealStarted;
  stepRef.current = step;

  const disconnectWebSocket = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('leave-reveal', code);
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, [code]);

  const startFallbackPolling = useCallback(() => {
    if (pollingRef.current) return;
    pollingRef.current = setInterval(async () => {
      try {
        const data = await genderService.getStatusByCode(code);
        if (data.viewerCount) setViewerCount(data.viewerCount);
        if (data.votes) setVotes(data.votes);
        if (data.revealStartedAt && data.gender) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
          handleRevealStartedRef.current?.({
            gender: data.gender,
            genders: data.genders,
            revealStartedAt: data.revealStartedAt,
            serverTime: data.serverTime,
          });
        }
      } catch (err) {
        if (err.data?.code === 'REVEAL_PASSWORD_REQUIRED') {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
          socketRef.current?.removeAllListeners();
          socketRef.current?.disconnect();
          socketRef.current = null;
          setPasswordRequired(true);
          setStep('password');
        }
      }
    }, 1500);
  }, [code]);

  const connectWebSocket = useCallback(() => {
    if (socketRef.current) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      const joinPayload =
        realtimeProtocolRef.current >= 2
          ? { code, token: apiClient.getToken(), accessToken: getRevealAccess(code) }
          : code;
      socket.emit('join-reveal', joinPayload, result => {
        if (result?.error) {
          if (result.code === 'REVEAL_PASSWORD_REQUIRED') setStep('password');
          else startFallbackPolling();
          return;
        }
        genderService
          .getStatusByCode(code)
          .then(data => {
            if (data.votes) setVotes(data.votes);
            if (data.revealStartedAt && data.gender) {
              const mode = data.preferences?.revealMode || (data.preferences?.syncedReveal ? 'synced' : 'individual');
              if (mode === 'synced' || stepRef.current === 'scheduled-lobby') {
                handleRevealStartedRef.current?.(data);
              }
            }
          })
          .catch(() => startFallbackPolling());
      });

      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }

      if (realtimeProtocolRef.current < 2) {
        genderService
          .getStatusByCode(code)
          .then(data => {
            if (data.revealStartedAt && data.gender) handleRevealStartedRef.current?.(data);
          })
          .catch(() => startFallbackPolling());
      }
    });

    socket.on('viewer-count', countVal => {
      setViewerCount(countVal);
    });

    socket.on('reveal-started', data => {
      handleRevealStartedRef.current?.(data);
    });

    socket.on('votes-updated', nextVotes => {
      if (nextVotes) setVotes(nextVotes);
    });

    socket.on('schedule-updated', update => {
      if (update?.serverTime) {
        serverOffsetRef.current = new Date(update.serverTime).getTime() - Date.now();
      }
      setPreferences(prev => ({
        ...prev,
        revealMode: update.revealMode ?? prev.revealMode,
        syncedReveal: (update.revealMode ?? prev.revealMode) === 'synced',
        scheduledAt: update.scheduledAt !== undefined ? update.scheduledAt : prev.scheduledAt,
        eventTitle: update.eventTitle !== undefined ? update.eventTitle : prev.eventTitle,
        votingEnabled: update.votingEnabled !== undefined ? update.votingEnabled : prev.votingEnabled,
      }));
      autoTriggerRef.current = false;
    });

    socket.on('secret-locked', () => {
      if (stepRef.current === 'not-ready') {
        checkStatusRef.current?.();
      }
    });

    socket.on('heart-received', () => {
      spawnHeartRef.current?.();
    });

    socket.on('disconnect', () => startFallbackPolling());
    socket.on('connect_error', () => startFallbackPolling());
  }, [code, startFallbackPolling]);

  const initPreviewMode = useCallback(async () => {
    if (!previewGender || !['boy', 'girl', 'mixed'].includes(previewGender)) {
      setError('Invalid preview gender. Use ?preview=true&gender=boy or ?preview=true&gender=girl');
      setStep('error');
      return;
    }

    try {
      const statusData = await genderService.getStatusByCode(code);
      if (statusData.isDoctor) {
        setError('Cannot preview a doctor link');
        setStep('error');
        return;
      }

      let userPrefs = { ...DEFAULT_PREFERENCES, ...(statusData.preferences || {}) };
      try {
        const authPrefs = await authService.getPreferences();
        if (statusData.isHost && authPrefs.preferences) {
          userPrefs = { ...DEFAULT_PREFERENCES, ...authPrefs.preferences };
        }
      } catch {
        // Use public preferences
      }

      setPreferences(userPrefs);
      setGender(previewGender);
      setIsHost(statusData.isHost || false);
      const needsSoundGate = userPrefs.soundEnabled && !isAudioUnlocked;
      setStep(needsSoundGate ? 'sound-gate' : 'ready');
    } catch (err) {
      setError(err.message || 'Invalid or expired link');
      setStep('error');
    }
  }, [previewGender, code, isAudioUnlocked]);

  const initPreviewModeRef = useRef(initPreviewMode);
  initPreviewModeRef.current = initPreviewMode;

  useEffect(() => {
    if (isPreviewMode) {
      initPreviewModeRef.current();
    } else {
      checkStatus();
    }

    const handleBeforeUnload = () => {
      if (socketRef.current) {
        socketRef.current.emit('leave-reveal', code);
        socketRef.current.disconnect();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      stopAudio();
      disconnectWebSocket();
      if (cannonsRef.current) clearInterval(cannonsRef.current);
      if (openingTimeoutRef.current) clearTimeout(openingTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, stopAudio, disconnectWebSocket, isPreviewMode]);

  // Wake lock & tab resume sync
  useEffect(() => {
    const WAITING_STEPS = ['ready', 'scheduled-lobby', 'sound-gate', 'password', 'countdown'];
    const requestWakeLock = async () => {
      try {
        if (navigator.wakeLock && WAITING_STEPS.includes(stepRef.current)) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Unsupported or denied
      }
    };

    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      requestWakeLock();
      if (!isPreviewMode && ['ready', 'scheduled-lobby', 'sound-gate'].includes(stepRef.current)) {
        genderService
          .getStatusByCode(code)
          .then(data => {
            if (data.serverTime) {
              serverOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
            }
            if (data.votes) setVotes(data.votes);
            if (data.revealStartedAt && data.gender) {
              handleRevealStartedRef.current?.({
                gender: data.gender,
                genders: data.genders,
                revealStartedAt: data.revealStartedAt,
                serverTime: data.serverTime,
              });
            }
          })
          .catch(() => {});
      }
    };

    requestWakeLock();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      wakeLockRef.current?.release?.().catch?.(() => {});
      wakeLockRef.current = null;
    };
  }, [step, code, isPreviewMode]);

  // Scheduled lobby countdown ticker + auto-trigger at T-0
  useEffect(() => {
    if (step !== 'scheduled-lobby' || !preferences.scheduledAt) return;

    const triggerAtZero = async () => {
      if (autoTriggerRef.current) return;
      autoTriggerRef.current = true;
      try {
        const data = await genderService.revealGender(code);
        handleRevealStartedRef.current?.({
          gender: data.gender,
          genders: data.genders,
          revealStartedAt: data.revealStartedAt || data.serverTime,
          serverTime: data.serverTime,
        });
      } catch (err) {
        if (err.data?.code === 'REVEAL_SCHEDULED') {
          if (err.data?.serverTime) {
            serverOffsetRef.current = new Date(err.data.serverTime).getTime() - Date.now();
          }
          setTimeout(() => {
            autoTriggerRef.current = false;
          }, 700);
        } else {
          setError(err.message || 'Could not start scheduled reveal');
          setStep('error');
        }
      }
    };

    const tick = () => {
      const targetMs = new Date(preferences.scheduledAt).getTime();
      const syncedNow = Date.now() + serverOffsetRef.current;
      const diff = Math.max(0, targetMs - syncedNow);
      setRemainingMs(diff);
      if (diff <= 0) {
        triggerAtZero();
      }
    };

    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [step, preferences.scheduledAt, code]);

  const showStatus = data => {
    realtimeProtocolRef.current = data.realtimeProtocol || 1;
    if (data.serverTime) {
      serverOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
    }
    if (data.isDoctor) {
      throw new Error('This is the Secret Keeper link. Ask the parents for their Reveal link.');
    }

    const fetchedPrefs = data.preferences || {};
    const resolvedMode = fetchedPrefs.revealMode || (fetchedPrefs.syncedReveal ? 'synced' : 'individual');
    const userPrefs = {
      ...DEFAULT_PREFERENCES,
      ...fetchedPrefs,
      revealMode: resolvedMode,
      syncedReveal: resolvedMode === 'synced',
    };
    setPreferences(userPrefs);
    setIsHost(!!data.isHost);
    if (data.votes) setVotes(data.votes);
    setError('');

    const needsLiveRoom = resolvedMode === 'synced' || resolvedMode === 'scheduled' || userPrefs.votingEnabled !== false;
    if (needsLiveRoom) connectWebSocket();

    if (!data.isSet) {
      stepRef.current = 'not-ready';
      setStep('not-ready');
      return;
    }

    // Scheduled mode BEFORE scheduled time (and not early-started)
    if (resolvedMode === 'scheduled' && userPrefs.scheduledAt && !data.isScheduleReached && !data.revealStartedAt) {
      const targetMs = new Date(userPrefs.scheduledAt).getTime();
      const diff = Math.max(0, targetMs - (Date.now() + serverOffsetRef.current));
      setRemainingMs(diff);
      stepRef.current = 'scheduled-lobby';
      setStep('scheduled-lobby');
      return;
    }

    // Scheduled mode AFTER scheduled time
    if (resolvedMode === 'scheduled') {
      const countdownDur = userPrefs.countdownDuration || 5;
      const startedMs = data.revealStartedAt ? new Date(data.revealStartedAt).getTime() : null;
      const serverMs = data.serverTime ? new Date(data.serverTime).getTime() : Date.now();
      const elapsedSec = startedMs ? (serverMs - startedMs) / 1000 : Infinity;

      // If joining mid-live-countdown (within active countdown/opening window), sync live
      if (data.revealStartedAt && data.gender && elapsedSec <= countdownDur + 2) {
        const needsSound = userPrefs.soundEnabled && !isAudioUnlocked;
        if (needsSound) {
          stepRef.current = 'sound-gate';
          setStep('sound-gate');
          pendingEventRef.current = { ...data, receivedAt: Date.now() };
          setPendingReveal(true);
        } else {
          stepRef.current = 'ready';
          setStep('ready');
          openingTimeoutRef.current = setTimeout(() => handleRevealStartedRef.current?.(data), 0);
        }
        return;
      }

      // Latecomer arriving after scheduled time — let them enjoy the full countdown!
      setScheduleUnlockedBanner(true);
      const needsSound = userPrefs.soundEnabled && !isAudioUnlocked;
      stepRef.current = needsSound ? 'sound-gate' : 'ready';
      setStep(stepRef.current);
      return;
    }

    // Individual or Synced mode
    const needsSound = userPrefs.soundEnabled && !isAudioUnlocked;
    if (needsSound) {
      stepRef.current = 'sound-gate';
      setStep('sound-gate');
      if (data.revealStartedAt && data.gender) {
        pendingEventRef.current = { ...data, receivedAt: Date.now() };
        setPendingReveal(true);
      }
    } else {
      stepRef.current = 'ready';
      setStep('ready');
      if (data.revealStartedAt && data.gender) {
        openingTimeoutRef.current = setTimeout(() => handleRevealStartedRef.current?.(data), 0);
      }
    }
  };

  const checkStatus = async () => {
    if (checkingStatusRef.current) return;
    checkingStatusRef.current = true;
    try {
      const data = await genderService.getStatusByCode(code);
      if (!data.isHost && !getRevealAccess(code) && !passwordRequired) {
        const check = await authService.checkRevealPassword(code);
        if (check.passwordRequired) {
          setPasswordRequired(true);
          setStep('password');
          return;
        }
      }
      showStatus(data);
    } catch (err) {
      if (err.data?.code === 'REVEAL_PASSWORD_REQUIRED') {
        setPasswordRequired(true);
        setStep('password');
      } else {
        setError(err.message || 'Unable to open this reveal. Please try again.');
        setStep('error');
      }
    } finally {
      checkingStatusRef.current = false;
    }
  };

  checkStatusRef.current = checkStatus;

  const verifyPassword = async () => {
    if (verifyingPassword) return;
    if (!passwordInput) {
      setPasswordError('Please enter the password');
      return;
    }
    setPasswordError('');
    setVerifyingPassword(true);
    try {
      await authService.verifyRevealPassword(code, passwordInput);
      const data = await genderService.getStatusByCode(code);
      showStatus(data);
      setPasswordInput('');
    } catch (err) {
      setPasswordError(err.message || 'Unable to verify. Please try again.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleCastVote = async choice => {
    if (votingBusy || isPreviewMode) return;
    setVoteError('');
    setVotingBusy(true);
    // Unlock audio opportunistically on this tap while in scheduled lobby
    if (stepRef.current === 'scheduled-lobby' && preferences.soundEnabled && !isAudioUnlocked) {
      unlockAudio();
      primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
    }
    try {
      const voterId = getOrCreateVoterId();
      const res = await genderService.castVote(code, voterId, choice);
      setMyVote(choice);
      saveVoteLocally(code, choice);
      if (res.votes) setVotes(res.votes);
    } catch (err) {
      setVoteError(err.message || 'Could not save vote');
    } finally {
      setVotingBusy(false);
    }
  };

  const startReveal = async (options = {}) => {
    if (startingRef.current) return;
    startingRef.current = true;
    setLoading(true);

    if (preferences.soundEnabled) {
      unlockAudio();
      primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
    }

    try {
      if (!isPreviewMode) {
        const data = await genderService.revealGender(code, options);
        setGender(data.gender);
        if (Array.isArray(data.genders)) setGenders(data.genders);
        // Only follow shared revealStartedAt sync if live-synced or early host trigger
        if (data.revealStartedAt && (preferences.revealMode === 'synced' || options.forceStart)) {
          handleRevealStartedRef.current?.(data);
          return;
        }
      }

      stepRef.current = 'countdown';
      setStep('countdown');
      if (preferences.soundEnabled) {
        playDrumroll(countdownAudioUrl, preferences.countdownDuration);
      }
      startCountdown(preferences.countdownDuration);
    } catch (err) {
      setError(err.message || 'Failed to reveal');
      setStep(err.data?.code === 'REVEAL_PASSWORD_REQUIRED' ? 'password' : 'error');
    } finally {
      startingRef.current = false;
      setLoading(false);
    }
  };

  const replayReveal = () => {
    clearTimeout(openingTimeoutRef.current);
    if (cannonsRef.current) clearInterval(cannonsRef.current);
    confetti.reset();
    resetCountdown();
    stepRef.current = 'countdown';
    setStep('countdown');
    if (preferences.soundEnabled) {
      unlockAudio();
      playDrumroll(countdownAudioUrl, preferences.countdownDuration);
    }
    startCountdown(preferences.countdownDuration);
  };

  const handleSaveKeepsake = async () => {
    if (savingCard) return;
    setSavingCard(true);
    setCardNotice('');
    try {
      const result = await saveOrShareKeepsakeCard({
        gender: gender || 'boy',
        genders,
        babyCount: preferences.babyCount || 1,
        eventTitle: preferences.eventTitle || '',
        customMessage: preferences.customMessage || '',
        themeKey: preferences.theme || 'classic',
        boyEmoji: preferences.boyEmoji || '👦',
        girlEmoji: preferences.girlEmoji || '👧',
        votes: votes.total > 0 ? votes : null,
      });
      if (result === 'downloaded') setCardNotice('Keepsake card saved!');
      else if (result === 'shared') setCardNotice('Keepsake card shared!');
    } catch {
      setCardNotice('Could not generate card on this device.');
    } finally {
      setSavingCard(false);
    }
  };

  // Loading
  if (step === 'loading') {
    return (
      <div className="min-h-viewport reveal-stage flex items-center justify-center">
        <Spinner size="large" color="white" />
      </div>
    );
  }

  // Password required
  if (step === 'password') {
    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/15 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-pink-500/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          <Card surface="dark" className="text-center">
            <div className="mb-4 flex justify-center">
              <svg className="w-14 h-14 text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Password Protected</h1>
            <p className="text-white/60 text-sm mb-6">Enter the password to view the reveal</p>

            <div className="space-y-4">
              <input
                type="password"
                placeholder="Enter password"
                aria-label="Reveal password"
                autoComplete="current-password"
                value={passwordInput}
                onChange={e => {
                  setPasswordInput(e.target.value);
                  setPasswordError('');
                }}
                onKeyDown={e => e.key === 'Enter' && verifyPassword()}
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 text-center text-lg focus:outline-none focus:border-white/45"
                autoFocus
              />

              {passwordError && <Alert variant="error" surface="dark">{passwordError}</Alert>}

              <Button
                variant="accent"
                fullWidth
                onClick={verifyPassword}
                disabled={verifyingPassword}
              >
                {verifyingPassword ? 'Verifying...' : 'Continue'}
              </Button>
            </div>

            <p className="text-white/40 text-xs mt-6">Ask the parents for the password</p>
          </Card>
        </div>
      </div>
    );
  }

  // Not ready (waiting for secret keeper / host to pick)
  if (step === 'not-ready') {
    const isScheduled = preferences.revealMode === 'scheduled' && preferences.scheduledAt;
    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/15 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-pink-500/15 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md space-y-5">
          <div className="bg-white/[0.08] backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-8 text-center">
            {preferences.eventTitle && (
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300 mb-3">
                {preferences.eventTitle}
              </p>
            )}
            <div className="text-6xl mb-5 animate-float">🎁</div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Not Yet!</h1>
            <p className="text-white/65 text-sm mb-2">
              {isScheduled
                ? `Planned for ${formatScheduledDateTime(preferences.scheduledAt)}. Waiting for the secret to be locked in.`
                : 'The big secret is still being kept.'}
            </p>
            <p className="text-white/45 text-xs mb-6">
              Ask your secret keeper to confirm their selection, then check again.
            </p>

            <button
              onClick={checkStatus}
              className="w-full py-3 px-6 rounded-full font-semibold text-sm text-slate-900 bg-white hover:bg-slate-100 transition-all"
            >
              Check Now
            </button>
          </div>

          {preferences.votingEnabled !== false && !isPreviewMode && (
            <TeamVoteWidget
              votes={votes}
              myVote={myVote}
              babyCount={preferences.babyCount || 1}
              onVote={handleCastVote}
              submitting={votingBusy}
              error={voteError}
            />
          )}
        </div>
      </div>
    );
  }

  // Error
  if (step === 'error') {
    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <div className="relative z-10 w-full max-w-md">
          <Card surface="dark" className="text-center">
            <div className="text-5xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-white mb-3">Let’s try that again</h1>
            <Alert variant="error" surface="dark">{error}</Alert>
            <Button variant="darkSecondary" fullWidth onClick={checkStatus} className="mt-4">
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  // Sound Gate
  if (step === 'sound-gate') {
    const handleEnableSound = () => {
      if (enablingSound) return;
      setEnablingSound(true);
      unlockAudio();
      primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
      setTimeout(() => {
        setEnablingSound(false);
        if (pendingReveal) {
          setPendingReveal(false);
          stepRef.current = 'ready';
          setStep('ready');
          handleRevealStartedRef.current?.(pendingEventRef.current);
        } else {
          setStep('ready');
        }
      }, 50);
    };

    const handleContinueSilent = () => {
      setPreferences(prev => ({ ...prev, soundEnabled: false }));
      if (pendingReveal) {
        setPendingReveal(false);
        stepRef.current = 'ready';
        setStep('ready');
        openingTimeoutRef.current = setTimeout(() => handleRevealStartedRef.current?.(pendingEventRef.current), 0);
      } else {
        setStep('ready');
      }
    };

    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4">
        <PreviewBadge isPreviewMode={isPreviewMode} />
        <motion.div
          className="relative z-10 w-full max-w-xs"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
        >
          <div className="bg-white/10 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-6 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-2xl bg-amber-400/20 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-white mb-1">Enable Sound?</h2>
            <p className="text-white/55 text-sm mb-5">For the drumroll &amp; celebration music</p>
            <div className="flex gap-2">
              <button
                className="flex-1 py-2.5 px-4 rounded-full font-medium text-sm text-white/70 hover:text-white hover:bg-white/10 transition-all disabled:opacity-40"
                onClick={handleContinueSilent}
                disabled={enablingSound}
              >
                Stay muted
              </button>
              <button
                className="flex-1 py-2.5 px-4 rounded-full font-semibold text-sm text-slate-900 bg-white hover:bg-slate-100 transition-all disabled:opacity-70"
                onClick={handleEnableSound}
                disabled={enablingSound}
              >
                {enablingSound ? 'Enabling…' : 'Enable sound'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // NEW: Scheduled Countdown Waiting Lobby
  if (step === 'scheduled-lobby') {
    const parts = formatRemainingParts(remainingMs ?? 0);
    const revealUrl = window.location.href;

    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <HeartReactions hearts={hearts} onSendHeart={sendHeart} enabled={!isPreviewMode} />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-16 left-10 w-80 h-80 bg-pink-500/18 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-16 right-10 w-96 h-96 bg-blue-500/18 rounded-full blur-3xl animate-pulse" />
        </div>
        <div className="stars" />

        <div className="relative z-10 w-full max-w-lg text-center space-y-6 pb-20 sm:pb-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Scheduled Gender Reveal
              {viewerCount > 1 && <span className="text-white/60">· {viewerCount} here</span>}
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-2">
              {preferences.eventTitle || 'The Big Reveal'}
            </h1>
            <p className="text-white/65 text-sm sm:text-base">
              Unlocks automatically on <span className="text-white font-semibold">{formatScheduledDateTime(preferences.scheduledAt)}</span>
            </p>
          </div>

          {/* 4-Tile Live Countdown Clock */}
          <div
            aria-label="Countdown to reveal"
            className="grid grid-cols-4 gap-2.5 sm:gap-3.5 max-w-md mx-auto"
          >
            {[
              [parts.days, 'DAYS'],
              [parts.hours, 'HOURS'],
              [parts.minutes, 'MIN'],
              [parts.seconds, 'SEC'],
            ].map(([value, label]) => (
              <div
                key={label}
                className="rounded-2xl bg-white/[0.08] border border-white/15 py-4 sm:py-5 px-2 backdrop-blur-md shadow-lg"
              >
                <div className="font-display font-extrabold text-3xl sm:text-5xl text-white tabular-nums leading-none">
                  {value}
                </div>
                <div className="text-[10px] sm:text-xs font-semibold tracking-[0.16em] text-white/50 mt-2">
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* Add to Calendar + Sound Check row */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildGoogleCalendarUrl({
                title: preferences.eventTitle,
                startIso: preferences.scheduledAt,
                revealUrl,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              📅 Google Calendar
            </a>
            <button
              type="button"
              onClick={() =>
                downloadIcsFile({
                  title: preferences.eventTitle,
                  startIso: preferences.scheduledAt,
                  revealUrl,
                })
              }
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors"
            >
              ⬇ Download .ics
            </button>
            {preferences.soundEnabled && (
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
                }}
                className={`px-4 py-2 rounded-full border text-xs font-semibold transition-colors ${
                  isAudioUnlocked
                    ? 'bg-emerald-500/20 border-emerald-400/35 text-emerald-200'
                    : 'bg-amber-400 text-slate-900 border-amber-300 hover:bg-amber-300'
                }`}
              >
                {isAudioUnlocked ? '🔊 Party sound ready' : '🔊 Tap to enable sound'}
              </button>
            )}
          </div>

          {/* Live Team Boy vs Team Girl Guest Poll */}
          {preferences.votingEnabled !== false && (
            <TeamVoteWidget
              votes={votes}
              myVote={myVote}
              babyCount={preferences.babyCount || 1}
              onVote={handleCastVote}
              submitting={votingBusy}
              error={voteError}
            />
          )}

          {/* Host Controls */}
          {isHost ? (
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => startReveal({ forceStart: true })}
                className="px-5 py-2.5 rounded-full bg-white text-slate-900 font-semibold text-xs sm:text-sm hover:bg-slate-100 transition-colors"
              >
                {loading ? 'Starting…' : 'Start Reveal Early'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white/85 text-xs sm:text-sm font-medium transition-colors"
              >
                Reschedule in Dashboard
              </button>
            </div>
          ) : (
            <p className="text-white/45 text-xs">
              Keep this page open — the countdown and reveal start automatically at zero!
            </p>
          )}
        </div>
      </div>
    );
  }

  // Ready (Own Pace, Synced Host/Guest, Scheduled Latecomer, Preview)
  if (step === 'ready') {
    const isSynced = preferences.revealMode === 'synced' && !isPreviewMode;
    const showHostView = !isSynced || isHost;

    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <PreviewBadge isPreviewMode={isPreviewMode} />
        <HeartReactions hearts={hearts} onSendHeart={sendHeart} enabled={isSynced} />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-10 w-72 h-72 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        <div className="stars" />

        {showHostView ? (
          <div className="relative z-10 text-center animate-fade-in max-w-md w-full space-y-6 pb-16 sm:pb-0">
            <div>
              {preferences.eventTitle && (
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300 mb-3">
                  {preferences.eventTitle}
                </p>
              )}
              {isSynced && isHost && !isPreviewMode && (
                <div className="inline-flex items-center gap-2 bg-amber-500/20 border border-amber-400/30 rounded-full px-3.5 py-1.5 mb-4">
                  <span className="text-amber-300 text-xs font-semibold">✨ You are the host</span>
                </div>
              )}
              {scheduleUnlockedBanner && !isPreviewMode && (
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 rounded-full px-3.5 py-1.5 mb-4">
                  <span className="text-emerald-200 text-xs font-semibold">🎉 The reveal is unlocked!</span>
                </div>
              )}

              <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-3 text-shadow-lg">Ready?</h1>
              <p className="text-white/70 text-base sm:text-lg">
                The moment you&apos;ve been waiting for…
              </p>
            </div>

            {isSynced && viewerCount > 1 && (
              <div className="inline-flex items-center gap-2 bg-purple-500/20 border border-purple-400/30 rounded-full px-4 py-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-purple-200 text-sm font-medium">
                  {viewerCount - 1} {viewerCount - 1 === 1 ? 'guest is' : 'guests are'} watching
                </span>
              </div>
            )}

            <div className="relative py-2 flex items-center justify-center">
              <div className="absolute w-36 h-36 rounded-full bg-amber-400/20 blur-3xl animate-pulse" />
              <div className="relative text-7xl sm:text-8xl animate-float">🎁</div>
            </div>

            <div>
              <button
                className="group relative overflow-hidden bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-amber-950 font-bold py-4 px-10 text-xl sm:py-5 sm:px-14 sm:text-2xl rounded-full shadow-xl shadow-amber-400/30 hover:shadow-2xl hover:shadow-amber-400/50 transition-all hover:scale-105 disabled:opacity-50"
                onClick={() => startReveal()}
                disabled={loading}
              >
                <span className="relative flex items-center justify-center gap-2.5 whitespace-nowrap">
                  {loading ? (
                    <span className="inline-block w-7 h-7 border-4 border-amber-950/30 border-t-amber-950 rounded-full animate-spin" />
                  ) : (
                    'Reveal Now'
                  )}
                </span>
              </button>

              {preferences.soundEnabled && audioStatus !== 'idle' && (
                <div className="flex items-center justify-center gap-1.5 mt-3">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      audioStatus === 'loading' ? 'bg-amber-400/80 animate-pulse' : 'bg-emerald-400/80'
                    }`}
                  />
                  <span className="text-[11px] text-white/45">
                    {audioStatus === 'loading'
                      ? 'Loading sounds'
                      : audioStatus === 'error'
                        ? 'Sound unavailable — reveal still works'
                        : audioStatus === 'fallback'
                          ? 'Using default sounds'
                          : 'Sounds ready'}
                  </span>
                </div>
              )}
            </div>

            {/* Optional Pre-Reveal Guess for guests */}
            {!isPreviewMode && preferences.votingEnabled !== false && (!isSynced || !isHost) && (
              <TeamVoteWidget
                votes={votes}
                myVote={myVote}
                babyCount={preferences.babyCount || 1}
                onVote={handleCastVote}
                submitting={votingBusy}
                error={voteError}
              />
            )}

            <p className="text-white/50 text-xs sm:text-sm">
              {isSynced
                ? 'Everyone watching will see the reveal at the exact same time.'
                : 'Gather everyone close, then tap the button when you are ready.'}
            </p>
          </div>
        ) : (
          <div className="relative z-10 text-center animate-fade-in max-w-md w-full space-y-6 pb-24 sm:pb-6">
            <div>
              {preferences.eventTitle && (
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300 mb-3">
                  {preferences.eventTitle}
                </p>
              )}
              <div className="text-6xl mb-4 animate-float">🎁</div>
              <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-3">Get ready...</h1>
              <p className="text-white/65 text-base">
                The big moment is coming! Stay on this page — the reveal will start automatically.
              </p>
            </div>

            {viewerCount > 1 && (
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-white/80 text-sm">
                  Watching with {viewerCount - 1} {viewerCount - 1 === 1 ? 'other' : 'others'}
                </span>
              </div>
            )}

            {preferences.votingEnabled !== false && (
              <TeamVoteWidget
                votes={votes}
                myVote={myVote}
                babyCount={preferences.babyCount || 1}
                onVote={handleCastVote}
                submitting={votingBusy}
                error={voteError}
              />
            )}

            <div className="pt-5 border-t border-white/10">
              <p className="text-white/45 text-xs mb-2">Are you the host?</p>
              <button
                onClick={() => navigate(`/auth?mode=login&redirect=/reveal/${code}`)}
                className="inline-flex items-center gap-2 text-indigo-300 hover:text-indigo-200 text-sm font-semibold transition-colors"
              >
                Login to control the reveal
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Countdown
  if (step === 'countdown') {
    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center">
        <PreviewBadge isPreviewMode={isPreviewMode} />
        <div className="absolute inset-0 bg-gradient-to-br from-purple-950 via-[#0b1020] to-[#0b1020]" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" />
        </div>
        <div className="relative z-10 text-center">
          <div className="text-[11rem] md:text-[15rem] font-display font-extrabold text-white animate-pulse drop-shadow-2xl tabular-nums">
            {count}
          </div>
        </div>
      </div>
    );
  }

  // Opening Animation (4 selectable styles!)
  if (step === 'opening') {
    const { outcome, colors, backgrounds, balloonPositions, particlePositions, revealStyle } = revealTheme;
    return (
      <RevealOpeningStage
        style={revealStyle}
        outcome={outcome}
        colors={colors}
        openingBg={backgrounds.opening}
        balloonPositions={balloonPositions}
        particlePositions={particlePositions}
        badge={<PreviewBadge isPreviewMode={isPreviewMode} />}
      />
    );
  }

  // Final Reveal Celebration
  if (step === 'reveal') {
    const { isBoy, outcome, backgrounds, displayValues } = revealTheme;
    const isLiveRoom = (preferences.revealMode === 'synced' || preferences.revealMode === 'scheduled') && !isPreviewMode;
    const winningVotes = votes?.[outcome] || 0;
    const winningPct = votes?.total > 0 ? Math.round((winningVotes / votes.total) * 100) : null;
    const guessedRight = myVote && myVote === outcome;

    return (
      <div
        className={`min-h-viewport reveal-stage relative overflow-hidden flex flex-col items-center justify-center px-4 py-16 bg-gradient-to-br ${backgrounds.main}`}
      >
        <PreviewBadge isPreviewMode={isPreviewMode} />
        <HeartReactions hearts={hearts} onSendHeart={sendHeart} enabled={isLiveRoom} />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className={`absolute top-20 left-10 w-72 h-72 ${backgrounds.glow} rounded-full blur-3xl animate-pulse`} />
          <div className={`absolute bottom-20 right-10 w-96 h-96 ${backgrounds.glow} rounded-full blur-3xl animate-pulse`} />
        </div>

        <div className="relative z-10 text-center max-w-2xl w-full">
          {displayValues.eventTitle && (
            <p className="inline-block rounded-full bg-white/15 border border-white/20 px-4 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/90 mb-5">
              {displayValues.eventTitle}
            </p>
          )}

          <p className="text-2xl md:text-3xl font-semibold mb-6 animate-float-up text-white/85">
            {displayValues.eyebrow}
          </p>

          {/* Sequential Baby Emojis (supports single, twins, mixed twins/triplets!) */}
          <div className={`flex justify-center flex-wrap mb-6 ${displayValues.babyCount > 1 ? 'gap-3 md:gap-5' : ''}`}>
            {displayValues.emojis.map((em, i) => (
              <span
                key={i}
                className={`animate-burst-in inline-block ${
                  displayValues.babyCount === 1
                    ? 'text-9xl md:text-[12rem]'
                    : displayValues.babyCount === 2
                      ? 'text-8xl md:text-[10rem]'
                      : 'text-7xl md:text-9xl'
                }`}
                style={{ animationDelay: `${i * 0.14}s`, animationFillMode: 'both' }}
              >
                {em}
              </span>
            ))}
          </div>

          <h1
            className={`${
              displayValues.headline.length > 10 ? 'text-4xl sm:text-6xl md:text-7xl' : 'text-6xl md:text-8xl'
            } font-extrabold mb-6 text-shadow-lg animate-float-up text-white`}
            style={{ animationDelay: '0.2s' }}
          >
            {displayValues.headline}
          </h1>

          {/* Heart trio */}
          <div className="flex items-center justify-center gap-3 mb-6">
            {displayValues.celebrationEmojis.map((emoji, i) => (
              <span key={i} className="text-3xl">
                {emoji}
              </span>
            ))}
          </div>

          <p
            className="text-3xl md:text-4xl font-script mb-8 animate-float-up text-white/95"
            style={{ animationDelay: '0.35s' }}
          >
            {displayValues.customMessage}
          </p>

          {/* Poll Winner Celebration Banner */}
          {winningPct !== null && (
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-black/25 border border-white/15 px-4 py-2.5 mb-8 text-xs sm:text-sm text-white/90">
              {guessedRight && <span className="font-bold text-amber-300">🏆 You called it!</span>}
              <span>
                <strong>{winningPct}%</strong> of guests guessed right ({votes.total}{' '}
                {votes.total === 1 ? 'vote' : 'votes'})
              </span>
            </div>
          )}

          {/* Action Buttons: More Confetti · Save Keepsake Card · Replay */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              className={`py-3 px-6 rounded-full font-semibold text-sm sm:text-base text-white transition-all hover:scale-105 ${
                isBoy
                  ? 'bg-blue-500/35 hover:bg-blue-500/50 border border-blue-200/40'
                  : 'bg-pink-500/35 hover:bg-pink-500/50 border border-pink-200/40'
              }`}
              onClick={() => triggerConfetti(outcome, false)}
            >
              ✨ More Confetti!
            </button>

            <button
              type="button"
              disabled={savingCard}
              onClick={handleSaveKeepsake}
              className="py-3 px-6 rounded-full font-semibold text-sm sm:text-base bg-white text-slate-900 hover:bg-slate-100 shadow-lg transition-all hover:scale-105 disabled:opacity-60"
            >
              {savingCard ? 'Creating card…' : '🖼️ Save Keepsake Card'}
            </button>

            <button
              type="button"
              onClick={replayReveal}
              className="py-3 px-5 rounded-full font-semibold text-sm sm:text-base bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-all"
            >
              ↺ Replay
            </button>
          </div>

          {cardNotice && (
            <p role="status" className="text-xs text-white/80 mt-3">
              {cardNotice}
            </p>
          )}

          {/* Organic Viral Footer CTA for Guests */}
          {!isPreviewMode && (
            <div className="mt-12">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-black/25 hover:bg-black/35 border border-white/15 px-4 py-2 text-xs text-white/75 hover:text-white transition-colors"
              >
                Hosted free on <strong className="text-white">babyreveal.party</strong> · Create your own reveal →
              </Link>
            </div>
          )}
        </div>

        {/* Live Viewer Badge */}
        {isLiveRoom && viewerCount > 1 && (
          <div className="fixed left-6 z-40" style={{ bottom: 'max(2rem, calc(env(safe-area-inset-bottom) + 0.75rem))' }}>
            <div className="relative w-14 h-14 bg-white/15 backdrop-blur-md border border-white/20 rounded-full flex flex-col items-center justify-center shadow-lg">
              <span className="text-white font-bold text-lg leading-none tabular-nums">{viewerCount}</span>
              <div className="flex items-center gap-1 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-emerald-300 text-[8px] font-semibold tracking-wide">LIVE</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

export default RevealPage;
