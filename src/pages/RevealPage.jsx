import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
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
import GuestNameChip from '../components/GuestNameChip';
import CelebrationStage from '../components/CelebrationStage';
import {
  GiftBoxIllustration,
  AlertTriangleIcon,
  CalendarIcon,
  DownloadIcon,
  VolumeOnIcon,
  VolumeOffIcon,
  SparklesIcon,
  PartyIcon,
  ShieldCheckIcon,
} from '../components/Icons';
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
    <div
      style={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
      className="absolute left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-purple-500/35 to-pink-500/35 backdrop-blur-md text-white text-xs font-medium px-4 py-2 rounded-full border border-white/20 shadow-lg"
    >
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
  const key = 'br_voter_id';
  try {
    let id = localStorage.getItem(key) || sessionStorage.getItem(key);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `v_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`
          : `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    }
    localStorage.setItem(key, id);
    sessionStorage.setItem(key, id);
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

const clearVoteLocally = code => {
  try {
    localStorage.removeItem(`br_vote_${String(code || '').toUpperCase()}`);
  } catch {
    // Ignore storage errors
  }
};

const getSavedGuestName = () => {
  try {
    return (localStorage.getItem('br_guest_name') || '').trim().slice(0, 24);
  } catch {
    return '';
  }
};

const saveGuestNameLocally = name => {
  try {
    if (name) localStorage.setItem('br_guest_name', name);
    else localStorage.removeItem('br_guest_name');
  } catch {
    // Ignore storage errors
  }
};

const COSMIC_AURORA_STYLE = {
  background:
    'radial-gradient(circle at 18% 20%, rgba(236, 72, 153, 0.22), transparent 44%), radial-gradient(circle at 84% 82%, rgba(59, 130, 246, 0.22), transparent 46%)',
};

const RoomGuestsPills = ({ names, totalViewers = 0 }) => {
  if (!Array.isArray(names) || names.length === 0) return null;
  const shown = names.slice(0, 5);
  const extraNamed = Math.max(0, names.length - shown.length);
  const anonymousCount = Math.max(0, totalViewers - names.length);

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1" aria-label="Guests in room">
      {shown.map((name, idx) => (
        <span
          key={`${name}-${idx}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.1] border border-white/20 px-2.5 py-0.5 text-xs font-medium text-white/90 sm:backdrop-blur-sm max-w-[140px] truncate"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{name}</span>
        </span>
      ))}
      {extraNamed > 0 && (
        <span className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/15 px-2.5 py-0.5 text-xs font-medium text-white/75">
          +{extraNamed} more
        </span>
      )}
      {anonymousCount > 0 && (
        <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] border border-white/15 px-2.5 py-0.5 text-xs font-medium text-white/65 tabular-nums">
          <span className="w-1.5 h-1.5 rounded-full bg-white/40 shrink-0" aria-hidden="true" />
          <span>{anonymousCount} anonymous</span>
        </span>
      )}
    </div>
  );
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
  const [wasSurpriseMultiples, setWasSurpriseMultiples] = useState(false);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [scheduleUnlockedBanner, setScheduleUnlockedBanner] = useState(false);

  // Voting state
  const [votes, setVotes] = useState({ boy: 0, girl: 0, mixed: 0, total: 0 });
  const [myVote, setMyVote] = useState(() => getSavedVote(code));
  const [votingBusy, setVotingBusy] = useState(false);
  const [votingClosed, setVotingClosed] = useState(false);
  const [voteError, setVoteError] = useState('');

  // Keepsake download feedback
  const [savingCard, setSavingCard] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);
  const [cardNotice, setCardNotice] = useState('');
  const savingCardRef = useRef(false);
  const cardSavedTimerRef = useRef(null);

  // Sound preference state (track whether host enabled sound so guests can toggle mute/unmute without blocking modals)
  const [hostHasSound, setHostHasSound] = useState(false);
  const startingRef = useRef(false);
  const realtimeProtocolRef = useRef(1);

  // Password protection state
  const [passwordRequired, setPasswordRequired] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [verifyingPassword, setVerifyingPassword] = useState(false);

  // Synced & Scheduled reveal state
  const [viewerCount, setViewerCount] = useState(1);
  const [roomGuests, setRoomGuests] = useState([]);
  const [guestName, setGuestName] = useState(getSavedGuestName);
  const guestNameRef = useRef(guestName);
  guestNameRef.current = guestName;
  const [isHost, setIsHost] = useState(false);
  const [remainingMs, setRemainingMs] = useState(null);
  const [showCalMenu, setShowCalMenu] = useState(false);
  const serverOffsetRef = useRef(0);
  const autoTriggerRef = useRef(false);
  const socketRef = useRef(null);
  const roomJoinedRef = useRef(false);
  const joinRetryTimerRef = useRef(null);
  const pendingHeartPayloadRef = useRef(null);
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

  // Keep iPhone Safari notch, dynamic toolbar, and overscroll dark #0b1020 across waiting/lobby/reveal screens
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const meta = document.querySelector('meta[name="theme-color"]');
    root.classList.add('reveal-dark-surface');
    body.classList.add('reveal-dark-surface');
    if (meta) meta.setAttribute('content', '#0b1020');

    return () => {
      root.classList.remove('reveal-dark-surface');
      body.classList.remove('reveal-dark-surface');
      const isDark = root.classList.contains('dark');
      root.style.backgroundColor = isDark ? '#0b1020' : '#f8fafc';
      if (meta) meta.setAttribute('content', isDark ? '#0b1020' : '#ffffff');
    };
  }, []);

  const ensureLiveConnectionRef = useRef(null);

  const { hearts, reactors, sendHeart, spawnHeart } = useHeartReactions({
    socketRef,
    roomCode: code,
    guestNameRef,
    onNeedsRejoin: pendingPayload => {
      if (pendingPayload) pendingHeartPayloadRef.current = pendingPayload;
      ensureLiveConnectionRef.current?.();
    },
    cooldownMs: 220,
    heartDuration: 2200,
    reactorDuration: 3600,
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

  // Opportunistically unlock & prime audio on the user's first trusted click/key activation
  // (WebKit requires click/keydown rather than pointerdown to unlock unmuted media playback)
  useEffect(() => {
    if (!preferences.soundEnabled || isAudioUnlocked) return;
    const unlockOnFirstGesture = e => {
      if (e.target?.closest?.('[data-sound-toggle="true"], [data-reveal-trigger="true"]')) return;
      unlockAudio();
      primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
    };
    window.addEventListener('click', unlockOnFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', unlockOnFirstGesture, { capture: true, passive: true });
    return () => {
      window.removeEventListener('click', unlockOnFirstGesture, { capture: true });
      window.removeEventListener('keydown', unlockOnFirstGesture, { capture: true });
    };
  }, [preferences.soundEnabled, isAudioUnlocked, unlockAudio, primeAudioPlayback, countdownAudioUrl, celebrationAudioUrl]);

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
      setVotingClosed(true);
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
      if (data.wasSurpriseMultiples) setWasSurpriseMultiples(true);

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
    roomJoinedRef.current = false;
    clearTimeout(joinRetryTimerRef.current);
    joinRetryTimerRef.current = null;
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
        const data = await genderService.getStatusByCode(code, getOrCreateVoterId());
        if (data.viewerCount) setViewerCount(data.viewerCount);
        if (data.votes) setVotes(data.votes);
        if (data.isRevealed || data.revealStartedAt) setVotingClosed(true);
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

  const emitJoinReveal = useCallback(
    (socket, attempt = 0) => {
      if (!socket || !socket.connected) return;
      clearTimeout(joinRetryTimerRef.current);
      const joinPayload =
        realtimeProtocolRef.current >= 2
          ? {
              code,
              token: apiClient.getToken(),
              accessToken: getRevealAccess(code),
              name: guestNameRef.current || undefined,
            }
          : code;

      socket.emit('join-reveal', joinPayload, result => {
        if (result?.error) {
          roomJoinedRef.current = false;
          if (result.code === 'REVEAL_PASSWORD_REQUIRED') {
            setStep('password');
          } else {
            startFallbackPolling();
            if (attempt < 5 && socket.connected) {
              joinRetryTimerRef.current = setTimeout(() => emitJoinReveal(socket, attempt + 1), 1000 * (attempt + 1));
            }
          }
          return;
        }
        roomJoinedRef.current = true;
        if (pendingHeartPayloadRef.current && socket.connected) {
          const queued = pendingHeartPayloadRef.current;
          pendingHeartPayloadRef.current = null;
          socket.emit('send-heart', queued);
        }
        genderService
          .getStatusByCode(code, getOrCreateVoterId())
          .then(data => {
            if (data.votes) setVotes(data.votes);
            if (data.isRevealed || data.revealStartedAt) setVotingClosed(true);
            if (data.revealStartedAt && data.gender) {
              const mode = data.preferences?.revealMode || (data.preferences?.syncedReveal ? 'synced' : 'individual');
              if (mode === 'synced' || stepRef.current === 'scheduled-lobby') {
                handleRevealStartedRef.current?.(data);
              }
            }
          })
          .catch(() => startFallbackPolling());
      });
    },
    [code, startFallbackPolling]
  );

  const connectWebSocket = useCallback(() => {
    if (socketRef.current) {
      if (!socketRef.current.connected) {
        socketRef.current.connect();
      } else if (!roomJoinedRef.current) {
        emitJoinReveal(socketRef.current);
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      emitJoinReveal(socket);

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

    socket.on('room-guests', names => {
      if (Array.isArray(names)) setRoomGuests(names);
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
        babyCount: update.babyCount !== undefined ? update.babyCount : prev.babyCount,
      }));
      autoTriggerRef.current = false;
    });

    socket.on('secret-locked', () => {
      if (stepRef.current === 'not-ready') {
        checkStatusRef.current?.();
      }
    });

    socket.on('heart-received', payload => {
      spawnHeartRef.current?.(payload?.name || '');
    });

    socket.on('disconnect', () => {
      roomJoinedRef.current = false;
      startFallbackPolling();
    });
    socket.on('connect_error', () => {
      roomJoinedRef.current = false;
      startFallbackPolling();
    });
  }, [code, emitJoinReveal, startFallbackPolling]);

  ensureLiveConnectionRef.current = () => {
    if (isPreviewMode) return;
    if (!socketRef.current) {
      connectWebSocket();
      return;
    }
    const socket = socketRef.current;
    if (!socket.connected) {
      socket.connect();
      return;
    }
    // Verify live socket is not a zombie iOS Safari background connection
    let acked = false;
    const zombieTimer = setTimeout(() => {
      if (!acked && socketRef.current === socket) {
        roomJoinedRef.current = false;
        socket.disconnect();
        socket.connect();
      }
    }, 2500);
    socket.emit('ping-room', res => {
      acked = true;
      clearTimeout(zombieTimer);
      if (!res?.inRoom) {
        roomJoinedRef.current = false;
        emitJoinReveal(socket);
      } else if (pendingHeartPayloadRef.current) {
        const queued = pendingHeartPayloadRef.current;
        pendingHeartPayloadRef.current = null;
        socket.emit('send-heart', queued);
      }
    });
  };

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
      setHostHasSound(Boolean(userPrefs.soundEnabled));
      setGender(previewGender);
      setIsHost(statusData.isHost || false);
      setStep('ready');
    } catch (err) {
      setError(err.message || 'Invalid or expired link');
      setStep('error');
    }
  }, [previewGender, code]);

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
      if (cardSavedTimerRef.current) clearTimeout(cardSavedTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, stopAudio, disconnectWebSocket, isPreviewMode]);

  // Wake lock & tab resume sync
  useEffect(() => {
    const WAITING_STEPS = ['ready', 'scheduled-lobby', 'password', 'countdown'];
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
      if (!isPreviewMode && socketRef.current) {
        ensureLiveConnectionRef.current?.();
      }
      if (!isPreviewMode && ['ready', 'scheduled-lobby'].includes(stepRef.current)) {
        genderService
          .getStatusByCode(code, getOrCreateVoterId())
          .then(data => {
            if (data.serverTime) {
              serverOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
            }
            if (data.votes) setVotes(data.votes);
            if (data.isRevealed || data.revealStartedAt) setVotingClosed(true);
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

    const onOnlineOrShow = () => {
      if (!isPreviewMode && socketRef.current) {
        ensureLiveConnectionRef.current?.();
      }
    };

    requestWakeLock();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnlineOrShow);
    window.addEventListener('pageshow', onOnlineOrShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnlineOrShow);
      window.removeEventListener('pageshow', onOnlineOrShow);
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
    setHostHasSound(Boolean(userPrefs.soundEnabled));
    setIsHost(!!data.isHost);
    setVotingClosed(Boolean(data.isRevealed || data.revealStartedAt));
    if (data.wasSurpriseMultiples) setWasSurpriseMultiples(true);
    if (data.votes) setVotes(data.votes);
    if (data.myVote) {
      setMyVote(data.myVote);
      saveVoteLocally(code, data.myVote);
    } else if (data.myVote === null || data.votes?.total === 0) {
      setMyVote(null);
      clearVoteLocally(code);
    }
    setError('');

    // Connect live WebSocket for all real reveals so live hearts, viewer presence, votes & sync always work across devices
    if (!isPreviewMode) connectWebSocket();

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

      // If joining mid-live-countdown (within active countdown/opening window), sync live immediately (zero popup!)
      if (data.revealStartedAt && data.gender && elapsedSec < countdownDur + 1.2) {
        stepRef.current = 'ready';
        setStep('ready');
        openingTimeoutRef.current = setTimeout(() => handleRevealStartedRef.current?.(data), 0);
        return;
      }

      // Latecomer arriving after scheduled time: let them enjoy the full countdown!
      setScheduleUnlockedBanner(true);
      stepRef.current = 'ready';
      setStep('ready');
      return;
    }

    // Individual or Synced mode: land immediately on Ready / Get ready with zero blocking sound popup
    stepRef.current = 'ready';
    setStep('ready');
    if (data.revealStartedAt && data.gender) {
      openingTimeoutRef.current = setTimeout(() => handleRevealStartedRef.current?.(data), 0);
    }
  };

  const checkStatus = async () => {
    if (checkingStatusRef.current) return;
    checkingStatusRef.current = true;
    try {
      const data = await genderService.getStatusByCode(code, getOrCreateVoterId());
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
      const data = await genderService.getStatusByCode(code, getOrCreateVoterId());
      showStatus(data);
      setPasswordInput('');
    } catch (err) {
      setPasswordError(err.message || 'Unable to verify. Please try again.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  const handleSaveGuestName = async nextName => {
    setGuestName(nextName);
    guestNameRef.current = nextName;
    saveGuestNameLocally(nextName);
    if (socketRef.current?.connected) {
      socketRef.current.emit('set-guest-name', { name: nextName });
    }
    if (myVote && !votingClosed && !isPreviewMode) {
      try {
        const res = await genderService.castVote(code, getOrCreateVoterId(), myVote, nextName);
        if (res?.votes) setVotes(res.votes);
      } catch (err) {
        if (err?.data?.code === 'VOTING_CLOSED') {
          if (err.data.votes) setVotes(err.data.votes);
          setVotingClosed(true);
        }
      }
    }
  };

  const handleCastVote = async choice => {
    if (votingBusy || votingClosed || isPreviewMode || choice === myVote) return;
    setVoteError('');
    setVotingBusy(true);
    // Unlock audio opportunistically on this tap while in scheduled lobby
    if (stepRef.current === 'scheduled-lobby' && preferences.soundEnabled && !isAudioUnlocked) {
      unlockAudio();
      primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
    }
    try {
      const voterId = getOrCreateVoterId();
      const res = await genderService.castVote(code, voterId, choice, guestNameRef.current);
      const savedChoice = res.myVote || choice;
      setMyVote(savedChoice);
      saveVoteLocally(code, savedChoice);
      if (res.votes) setVotes(res.votes);
    } catch (err) {
      if (err?.data?.code === 'VOTING_CLOSED') {
        if (err.data.votes) setVotes(err.data.votes);
        setVotingClosed(true);
        setVoteError('');
      } else {
        setVoteError(err.message || 'Could not save vote');
      }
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
        setVotingClosed(true);
        setGender(data.gender);
        if (Array.isArray(data.genders)) setGenders(data.genders);
        if (data.wasSurpriseMultiples) setWasSurpriseMultiples(true);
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
    if (savingCardRef.current) return;
    savingCardRef.current = true;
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
      if (result === 'downloaded' || result === 'shared') {
        setCardSaved(true);
        setCardNotice(result === 'shared' ? 'Keepsake card shared!' : 'Keepsake PNG downloaded to your device.');
        clearTimeout(cardSavedTimerRef.current);
        cardSavedTimerRef.current = setTimeout(() => setCardSaved(false), 3000);
      }
    } catch {
      setCardNotice('Could not generate card on this device.');
    } finally {
      savingCardRef.current = false;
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
            <div className="flex justify-center mb-4 animate-float">
              <GiftBoxIllustration className="w-28 h-28" />
            </div>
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
            <div className="space-y-3">
              {!votingClosed && <GuestNameChip name={guestName} onSave={handleSaveGuestName} />}
              <TeamVoteWidget
                votes={votes}
                myVote={myVote}
                babyCount={preferences.babyCount || 1}
                onVote={handleCastVote}
                submitting={votingBusy}
                closed={votingClosed}
                error={voteError}
              />
            </div>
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
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center">
              <AlertTriangleIcon className="w-7 h-7" />
            </div>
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

  // Non-blocking top-right Google/YouTube style Sound Toggle Pill (never blocks page load!)
  const renderSoundPill = (isPassiveScreen = false) => {
    if (!hostHasSound) return null;
    const isMuted = !preferences.soundEnabled;
    const needsTapToEnable = !isMuted && isPassiveScreen && !isAudioUnlocked;

    const handleToggle = () => {
      if (isMuted) {
        setPreferences(prev => ({ ...prev, soundEnabled: true }));
        unlockAudio();
        primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
        if (stepRef.current === 'reveal') playCelebration(celebrationAudioUrl);
      } else if (needsTapToEnable) {
        unlockAudio();
        primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
        if (stepRef.current === 'reveal') playCelebration(celebrationAudioUrl);
      } else {
        setPreferences(prev => ({ ...prev, soundEnabled: false }));
        stopAudio();
      }
    };

    return (
      <button
        type="button"
        data-sound-toggle="true"
        onClick={handleToggle}
        aria-label={isMuted ? 'Unmute sound' : needsTapToEnable ? 'Enable sound' : 'Mute sound'}
        aria-pressed={!isMuted}
        style={{ top: 'max(1rem, calc(env(safe-area-inset-top) + 0.5rem))' }}
        className={`fixed right-4 sm:right-6 z-40 h-9 px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg transition-colors select-none ${
          needsTapToEnable
            ? 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
            : isMuted
              ? 'bg-slate-950/75 text-white/70 border-white/15 hover:text-white hover:bg-slate-950/90'
              : 'bg-slate-950/70 text-white/90 border-white/20 hover:bg-slate-950/85'
        }`}
      >
        {isMuted ? (
          <>
            <VolumeOffIcon className="w-3.5 h-3.5 text-white/60 shrink-0" />
            <span>Muted</span>
          </>
        ) : needsTapToEnable ? (
          <>
            <VolumeOnIcon className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span>Enable sound</span>
          </>
        ) : (
          <>
            <VolumeOnIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Sound on</span>
          </>
        )}
      </button>
    );
  };

  // Scheduled Countdown Waiting Lobby (Google/Apple minimalist mobile-first hierarchy)
  if (step === 'scheduled-lobby') {
    const parts = formatRemainingParts(remainingMs ?? 0);
    const revealUrl = window.location.href;
    const isImminent = (remainingMs ?? Infinity) <= 5 * 60 * 1000;

    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-8 sm:py-12">
        <HeartReactions hearts={hearts} reactors={reactors} onSendHeart={sendHeart} enabled={!isPreviewMode} />

        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={COSMIC_AURORA_STYLE} />
        <div className="stars" />

        <div className="relative z-10 w-full max-w-md text-center space-y-5 pb-20 sm:pb-8">
          {/* Layer 1: Calm Hero Header */}
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/15 px-3 py-1 text-[11px] font-medium text-indigo-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Scheduled Reveal
              {viewerCount > 1 && <span className="text-white/55">· {viewerCount} here</span>}
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white pt-1">
              {preferences.eventTitle || 'The Big Reveal'}
            </h1>
            <p className="text-white/60 text-xs sm:text-sm">
              Unlocks <span className="text-white/90 font-medium">{formatScheduledDateTime(preferences.scheduledAt)}</span>
            </p>
            <RoomGuestsPills names={roomGuests} totalViewers={viewerCount} />
          </div>

          {/* Layer 2: Sculpted 4-Tile Countdown */}
          <div
            aria-label="Countdown to reveal"
            className="grid grid-cols-4 gap-2 sm:gap-3"
          >
            {[
              [parts.days, 'DAYS'],
              [parts.hours, 'HRS'],
              [parts.minutes, 'MIN'],
              [parts.seconds, 'SEC'],
            ].map(([value, label], idx) => (
              <div
                key={label}
                className={`rounded-2xl border py-3.5 sm:py-5 px-1.5 sm:backdrop-blur-md shadow-lg ${
                  idx === 3
                    ? 'bg-indigo-500/20 border-indigo-400/35'
                    : 'bg-white/[0.07] border-white/15'
                }`}
              >
                <div className="font-display font-extrabold text-2xl sm:text-5xl text-white tabular-nums leading-none">
                  {value}
                </div>
                <div className="text-[9px] sm:text-xs font-semibold tracking-[0.14em] text-white/45 mt-1.5">
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* Layer 3: Compact Single-Row Utility Bar (Progressive Disclosure) */}
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowCalMenu(open => !open)}
                aria-expanded={showCalMenu}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-medium transition-colors ${
                  showCalMenu
                    ? 'bg-white/15 border-white/30 text-white'
                    : 'bg-white/[0.07] hover:bg-white/15 border-white/15 text-white/85'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5 text-indigo-200" />
                <span>Add to calendar</span>
              </button>

              {preferences.soundEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    primeAudioPlayback(countdownAudioUrl, celebrationAudioUrl);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-medium transition-colors ${
                    isAudioUnlocked
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                      : isImminent
                        ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold hover:bg-amber-300'
                        : 'bg-white/[0.07] hover:bg-white/15 border-white/15 text-white/85'
                  }`}
                >
                  <VolumeOnIcon className={`w-3.5 h-3.5 ${isAudioUnlocked ? 'text-emerald-300' : isImminent ? 'text-slate-950' : 'text-amber-300'}`} />
                  <span>{isAudioUnlocked ? 'Sound ready' : 'Enable sound'}</span>
                </button>
              )}
            </div>

            {showCalMenu && (
              <div className="inline-flex items-center justify-center gap-2 rounded-full bg-white/[0.1] border border-white/15 px-3 py-1.5 sm:backdrop-blur-md animate-fade-in">
                <a
                  href={buildGoogleCalendarUrl({
                    title: preferences.eventTitle,
                    startIso: preferences.scheduledAt,
                    revealUrl,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/10 text-xs font-medium text-white transition-colors"
                >
                  <CalendarIcon className="w-3 h-3 text-indigo-200" />
                  <span>Google</span>
                </a>
                <span className="w-px h-3.5 bg-white/15" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() =>
                    downloadIcsFile({
                      title: preferences.eventTitle,
                      startIso: preferences.scheduledAt,
                      revealUrl,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-white/10 text-xs font-medium text-white transition-colors"
                >
                  <DownloadIcon className="w-3 h-3 text-indigo-200" />
                  <span>Apple / .ics</span>
                </button>
              </div>
            )}
          </div>

          {/* Layer 4: Optional Guest Name + Live Team Boy vs Team Girl Poll */}
          {!isPreviewMode && (
            <div className="space-y-3">
              {!votingClosed && <GuestNameChip name={guestName} onSave={handleSaveGuestName} />}
              {preferences.votingEnabled !== false && (
                <TeamVoteWidget
                  votes={votes}
                  myVote={myVote}
                  babyCount={preferences.babyCount || 1}
                  onVote={handleCastVote}
                  submitting={votingBusy}
                  closed={votingClosed}
                  error={voteError}
                />
              )}
            </div>
          )}

          {/* Layer 5: Minimal Private Host Strip */}
          {isHost ? (
            <div className="rounded-2xl bg-amber-400/[0.08] border border-amber-300/20 px-4 py-3 sm:backdrop-blur-md space-y-2.5">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-amber-200/95">
                <ShieldCheckIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Host Controls · Only visible to you</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-reveal-trigger="true"
                  disabled={loading}
                  onClick={() => startReveal({ forceStart: true })}
                  className="py-2.5 px-3 rounded-full bg-white text-slate-900 font-semibold text-xs hover:bg-slate-100 shadow-sm transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  {loading ? 'Starting…' : 'Start Reveal Early'}
                </button>
                <button
                  type="button"
                  aria-label="Reschedule in Dashboard"
                  onClick={() => navigate('/dashboard')}
                  className="py-2.5 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  Reschedule
                </button>
              </div>
            </div>
          ) : (
            <p className="text-white/45 text-[11px]">
              Starts automatically at zero. Stay on this page!
            </p>
          )}
        </div>
      </div>
    );
  }

  // Ready (Own Pace, Synced Host/Guest, Scheduled Latecomer, Preview)
  if (step === 'ready') {
    const isSynced = preferences.revealMode === 'synced' && !isPreviewMode;
    const isSharedLive = (preferences.revealMode === 'synced' || preferences.revealMode === 'scheduled') && !isPreviewMode;
    const showHostView = !isSynced || isHost;

    return (
      <div className="min-h-viewport reveal-stage relative overflow-hidden flex items-center justify-center px-4 py-12">
        <PreviewBadge isPreviewMode={isPreviewMode} />
        {renderSoundPill(!showHostView)}
        <HeartReactions hearts={hearts} reactors={reactors} onSendHeart={sendHeart} enabled={isSharedLive} />

        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={COSMIC_AURORA_STYLE} />
        <div className="stars" />

        {showHostView ? (
          <div className="relative z-10 text-center animate-fade-in max-w-md w-full space-y-6 pb-20 sm:pb-0">
            <div>
              {preferences.eventTitle && (
                <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-200 mb-3">
                  <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
                  {preferences.eventTitle}
                </p>
              )}
              {isSynced && isHost && !isPreviewMode && (
                <div className="mb-3">
                  <span className="inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-400/35 rounded-full px-3.5 py-1.5 text-amber-200 text-xs font-semibold">
                    <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
                    You are the host
                  </span>
                </div>
              )}
              {scheduleUnlockedBanner && !isPreviewMode && (
                <div className="mb-3">
                  <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-400/35 rounded-full px-3.5 py-1.5 text-emerald-200 text-xs font-semibold">
                    <PartyIcon className="w-3.5 h-3.5 text-emerald-300" />
                    The reveal is unlocked!
                  </span>
                </div>
              )}

              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white mb-2.5 text-shadow-lg">
                Ready?
              </h1>
              <p className="text-white/70 text-base sm:text-lg">
                The moment you&apos;ve been waiting for…
              </p>
            </div>

            {isSynced && (viewerCount > 1 || roomGuests.length > 0 || isHost) && (
              <div className="space-y-2.5">
                {viewerCount > 1 && (
                  <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 sm:backdrop-blur-md rounded-full px-4 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-white/85 text-sm font-medium tabular-nums">
                      {viewerCount} watching live
                    </span>
                  </div>
                )}
                <RoomGuestsPills names={roomGuests} totalViewers={viewerCount} />
                {isHost && !isPreviewMode && (
                  <GuestNameChip name={guestName} onSave={handleSaveGuestName} />
                )}
              </div>
            )}

            {/* Luminous Illustrated Gift Box Stage */}
            <div className="relative py-1 flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute w-52 h-52 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle, rgba(251,191,36,0.22) 0%, rgba(129,140,248,0.16) 45%, transparent 72%)',
                }}
              />
              <div className="relative rounded-full p-4 bg-white/[0.05] border border-white/10 shadow-[0_0_40px_-10px_rgba(129,140,248,0.4)] animate-float">
                <GiftBoxIllustration className="w-28 h-28 sm:w-32 sm:h-32" />
              </div>
            </div>

            <div>
              <button
                data-reveal-trigger="true"
                className="group relative overflow-hidden bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-slate-950 font-extrabold py-4 px-10 text-lg sm:py-4.5 sm:px-12 sm:text-xl rounded-full shadow-[0_14px_40px_-8px_rgba(251,191,36,0.55)] ring-1 ring-white/40 hover:shadow-[0_18px_50px_-6px_rgba(251,191,36,0.7)] transition-all hover:scale-[1.03] active:scale-[0.98] disabled:opacity-50"
                onClick={() => startReveal()}
                disabled={loading}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"
                />
                <span className="relative flex items-center justify-center gap-2.5 whitespace-nowrap">
                  {loading ? (
                    <span className="inline-block w-6 h-6 border-[3px] border-slate-900/25 border-t-slate-900 rounded-full animate-spin" />
                  ) : (
                    <>
                      <SparklesIcon className="w-5 h-5" />
                      <span>Reveal Now</span>
                    </>
                  )}
                </span>
              </button>

              {preferences.soundEnabled && audioStatus !== 'idle' && (
                <div className="flex items-center justify-center mt-3.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] border border-white/10 px-3 py-1 text-[11px] font-medium text-white/65">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        audioStatus === 'loading' ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                      }`}
                    />
                    <VolumeOnIcon className="w-3.5 h-3.5 text-white/55" />
                    <span>
                      {audioStatus === 'loading'
                        ? 'Loading sounds'
                        : audioStatus === 'error'
                          ? 'Sound unavailable (reveal still works)'
                          : audioStatus === 'fallback'
                            ? 'Using default sounds'
                            : 'Sounds ready'}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Optional Pre-Reveal Guess (or clean read-only summary if reveal already happened) */}
            {!isPreviewMode && preferences.votingEnabled !== false && (!isSynced || !isHost) && (
              <div className="space-y-3">
                {!votingClosed && <GuestNameChip name={guestName} onSave={handleSaveGuestName} />}
                <TeamVoteWidget
                  votes={votes}
                  myVote={myVote}
                  babyCount={preferences.babyCount || 1}
                  onVote={handleCastVote}
                  submitting={votingBusy}
                  closed={votingClosed}
                  error={voteError}
                />
              </div>
            )}

            <p className="text-white/50 text-xs sm:text-sm">
              {isSynced
                ? 'Everyone watching will see the reveal at the exact same time.'
                : 'Gather everyone close, then tap the button when you are ready.'}
            </p>
          </div>
        ) : (
          <div className="relative z-10 text-center animate-fade-in max-w-md w-full space-y-5 pb-24 sm:pb-6">
            <div>
              {preferences.eventTitle && (
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300 mb-3">
                  {preferences.eventTitle}
                </p>
              )}
              <div className="flex justify-center mb-4 animate-float">
                <GiftBoxIllustration className="w-24 h-24 sm:w-28 sm:h-28" />
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-2">Get ready...</h1>
              <p className="text-white/65 text-sm sm:text-base">
                The big moment is coming! Stay on this page and the reveal will start automatically.
              </p>
            </div>

            {(viewerCount > 1 || roomGuests.length > 0) && (
              <div className="space-y-2">
                {viewerCount > 1 && (
                  <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-white/85 text-sm font-medium tabular-nums">
                      {viewerCount} watching live
                    </span>
                  </div>
                )}
                <RoomGuestsPills names={roomGuests} totalViewers={viewerCount} />
              </div>
            )}

            <div className="space-y-3">
              <GuestNameChip name={guestName} onSave={handleSaveGuestName} />
              {preferences.votingEnabled !== false && (
                <TeamVoteWidget
                  votes={votes}
                  myVote={myVote}
                  babyCount={preferences.babyCount || 1}
                  onVote={handleCastVote}
                  submitting={votingBusy}
                  closed={votingClosed}
                  error={voteError}
                />
              )}
            </div>

            <div className="pt-4 border-t border-white/10">
              <p className="text-white/45 text-xs mb-1.5">Are you the host?</p>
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
        {renderSoundPill(true)}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-950 via-[#0b1020] to-[#0b1020]" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true" style={COSMIC_AURORA_STYLE} />
        <div className="relative z-10 text-center">
          <div className="text-[11rem] md:text-[15rem] font-display font-extrabold text-white animate-pulse tabular-nums">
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
        badge={
          <>
            <PreviewBadge isPreviewMode={isPreviewMode} />
            {renderSoundPill(true)}
          </>
        }
      />
    );
  }

  // Final Reveal Celebration
  if (step === 'reveal') {
    const { outcome, backgrounds, displayValues } = revealTheme;
    const isLiveRoom = !isPreviewMode;
    const isSurpriseMixedTwist = Boolean(
      outcome === 'mixed' &&
      votes?.total > 0 &&
      (wasSurpriseMultiples || ((preferences.babyCount || 1) < 2 && (votes.mixed || 0) === 0))
    );
    const winningVotes = votes?.[outcome] || 0;
    const winningPct = votes?.total > 0 ? Math.round((winningVotes / votes.total) * 100) : null;
    const guessedRight = myVote && myVote === outcome;

    const liveViewerPill =
      isLiveRoom && viewerCount > 1 ? (
        <div
          className="fixed left-4 sm:left-8 z-50"
          style={{ bottom: 'max(1rem, calc(env(safe-area-inset-bottom) + 0.5rem))' }}
        >
          <div className="h-11 px-3.5 rounded-full bg-slate-950/75 sm:bg-slate-950/60 sm:backdrop-blur-xl border border-white/25 inline-flex items-center gap-2 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.55)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-white font-bold text-sm leading-none tabular-nums">{viewerCount}</span>
            <span className="text-emerald-300 text-[10px] font-semibold tracking-wider uppercase">Live</span>
          </div>
        </div>
      ) : null;

    return (
      <CelebrationStage
        outcome={outcome}
        genderList={displayValues.genderList}
        eyebrow={displayValues.eyebrow}
        headline={displayValues.headline}
        customMessage={displayValues.customMessage}
        eventTitle={displayValues.eventTitle}
        boyIconKey={preferences.boyEmoji || '👦'}
        girlIconKey={preferences.girlEmoji || '👧'}
        bgClass={backgrounds.main}
        glowClass={backgrounds.glow}
        badge={
          <>
            <PreviewBadge isPreviewMode={isPreviewMode} />
            {renderSoundPill(true)}
          </>
        }
        reactions={<HeartReactions hearts={hearts} reactors={reactors} onSendHeart={sendHeart} enabled={isLiveRoom} />}
        liveBadge={liveViewerPill}
        pollResult={
          isSurpriseMixedTwist
            ? { surpriseTwist: true, totalVotes: votes.total }
            : winningPct !== null
              ? { winningPct, totalVotes: votes.total, guessedRight }
              : null
        }
        onMoreConfetti={() => triggerConfetti(outcome, false)}
        onSaveKeepsake={handleSaveKeepsake}
        savingCard={savingCard}
        cardSaved={cardSaved}
        cardNotice={cardNotice}
        onReplay={replayReveal}
        showViralFooter={!isPreviewMode}
      />
    );
  }

  return null;
}

export default RevealPage;
