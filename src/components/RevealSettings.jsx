import React, { useState, useEffect, useCallback, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  THEME_COLORS,
  REVEAL_STYLES,
  INTENSITY_SETTINGS,
  COUNTDOWN_OPTIONS,
  BABY_COUNT_OPTIONS,
  EMOJI_OPTIONS,
  SKIN_TONES,
  applySkintone,
  DEFAULT_PREFERENCES,
} from '../constants/revealThemes';
import { getPresetScheduleIso } from '../utils/calendarUtils';
import { getDefaultCountdownAudioUrl } from '../hooks/useAudio';
import { authService } from '../api';
import {
  RevealStyleIcon,
  BabyCountIcon,
  PlayIcon,
  StopIcon,
  CloseIcon,
  GenderEmblemIcon,
} from './Icons';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const INTENSITY_ICONS = {
  low: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />,
  medium: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />,
  high: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />,
};

const RevealSettings = forwardRef(function RevealSettings(
  {
    isGenderSet = false,
    isRevealed = false,
    canEditBabyCount = false,
    hideBabyCount = false,
    defaultModeOnNew = null,
    revealCode,
    embedded = false,
    alwaysExpanded = false,
    headerActions = null,
    onStateChange,
  },
  ref
) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [isExpanded, setIsExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [audioUploading, setAudioUploading] = useState({ countdown: false, celebration: false });
  const [audioError, setAudioError] = useState({ countdown: null, celebration: null });
  const [auditioning, setAuditioning] = useState(false);
  const auditionAudioRef = useRef(null);
  const countdownInputRef = useRef(null);
  const celebrationInputRef = useRef(null);

  useEffect(() => () => {
    if (auditionAudioRef.current) {
      auditionAudioRef.current.pause();
      auditionAudioRef.current = null;
    }
  }, []);

  const toggleAuditionCountdown = () => {
    if (auditionAudioRef.current) {
      auditionAudioRef.current.pause();
      auditionAudioRef.current = null;
      setAuditioning(false);
      return;
    }
    const src = getDefaultCountdownAudioUrl(preferences.countdownDuration);
    const audio = new Audio(src);
    audio.volume = 0.85;
    auditionAudioRef.current = audio;
    setAuditioning(true);
    audio.addEventListener('ended', () => {
      if (auditionAudioRef.current === audio) {
        auditionAudioRef.current = null;
        setAuditioning(false);
      }
    });
    audio.play().catch(() => {
      auditionAudioRef.current = null;
      setAuditioning(false);
    });
  };

  const prefsRef = useRef(preferences);
  prefsRef.current = preferences;
  const saveTimer = useRef(null);
  const saveQueue = useRef(Promise.resolve(true));
  const revision = useRef(0);
  const pending = useRef(null);
  const onChangeRef = useRef(onStateChange);
  onChangeRef.current = onStateChange;
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    onChangeRef.current?.({
      syncedReveal: preferences.syncedReveal,
      revealMode: preferences.revealMode || (preferences.syncedReveal ? 'synced' : 'individual'),
      scheduledAt: preferences.scheduledAt || null,
      eventTitle: preferences.eventTitle || '',
      votingEnabled: preferences.votingEnabled !== undefined ? preferences.votingEnabled : true,
      babyCount: preferences.babyCount || 1,
      hideMultiplesBeforeReveal: preferences.hideMultiplesBeforeReveal ?? null,
      revealStyle: preferences.revealStyle || 'balloons',
      theme: preferences.theme || 'classic',
      countdownDuration: preferences.countdownDuration || 5,
      soundEnabled: preferences.soundEnabled !== false,
      boyEmoji: preferences.boyEmoji || '👦',
      girlEmoji: preferences.girlEmoji || '👧',
      loading,
      loadError,
      saveStatus,
      saveError,
    });
  }, [
    preferences.syncedReveal,
    preferences.revealMode,
    preferences.scheduledAt,
    preferences.eventTitle,
    preferences.votingEnabled,
    preferences.babyCount,
    preferences.hideMultiplesBeforeReveal,
    preferences.revealStyle,
    preferences.theme,
    preferences.countdownDuration,
    preferences.soundEnabled,
    preferences.boyEmoji,
    preferences.girlEmoji,
    loading,
    loadError,
    saveStatus,
    saveError,
  ]);

  const savePreferences = useCallback(newPrefs => {
    const currentRevision = revision.current;
    setSaving(true);
    setSaveStatus('pending');
    setSaveError('');
    const { customAudio, ...settings } = newPrefs;
    saveQueue.current = saveQueue.current
      .catch(() => false)
      .then(async () => {
        try {
          await authService.updatePreferences(settings);
          if (currentRevision === revision.current) setSaveStatus('saved');
          return true;
        } catch (err) {
          if (currentRevision === revision.current) {
            setSaveStatus('error');
            setSaveError(err.message);
          }
          return false;
        } finally {
          if (currentRevision === revision.current) setSaving(false);
        }
      });
    return saveQueue.current;
  }, []);

  const userPickedMode = useRef(false);
  const fetchSeq = useRef(0);
  const fetchPreferences = useCallback(async () => {
    const seq = ++fetchSeq.current;
    const startRevision = revision.current;
    setLoading(true);
    setLoadError('');
    try {
      const data = await authService.getPreferences();
      if (seq !== fetchSeq.current || revision.current !== startRevision) return;
      const fetched = data.preferences || {};
      let resolvedMode = fetched.revealMode || (fetched.syncedReveal ? 'synced' : 'individual');
      let scheduledAt = fetched.scheduledAt || null;
      let shouldPersistDefault = false;

      if (
        !userPickedMode.current &&
        defaultModeOnNew === 'scheduled' &&
        resolvedMode === 'individual' &&
        !scheduledAt &&
        !isGenderSet
      ) {
        resolvedMode = 'scheduled';
        scheduledAt = getPresetScheduleIso('tomorrow');
        shouldPersistDefault = true;
      }

      const next = {
        ...DEFAULT_PREFERENCES,
        ...fetched,
        revealMode: resolvedMode,
        syncedReveal: resolvedMode === 'synced',
        scheduledAt,
      };
      prefsRef.current = next;
      setPreferences(next);
      if (shouldPersistDefault) {
        revision.current += 1;
        savePreferences(next);
      }
    } catch (err) {
      if (seq !== fetchSeq.current) return;
      setLoadError(err.message);
    } finally {
      if (seq === fetchSeq.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultModeOnNew, savePreferences]);

  useEffect(() => {
    fetchPreferences();
    return () => {
      fetchSeq.current += 1;
    };
  }, [fetchPreferences]);

  const flush = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (pending.current) {
      const next = pending.current;
      pending.current = null;
      return savePreferences(next);
    }
    return saveQueue.current;
  }, [savePreferences]);

  const updatePreferences = useCallback(
    next => {
      prefsRef.current = next;
      setPreferences(next);
      pending.current = next;
      revision.current += 1;
      setSaveStatus('pending');
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, 350);
    },
    [flush]
  );

  const handleChange = useCallback(
    (key, value) => {
      if (loadError || loading) return false;
      updatePreferences({ ...prefsRef.current, [key]: value });
      return true;
    },
    [updatePreferences, loadError, loading]
  );

  const handleRevealModeChange = useCallback(
    mode => {
      if (loadError || loading) return false;
      userPickedMode.current = true;
      const prev = prefsRef.current;
      const next = {
        ...prev,
        revealMode: mode,
        syncedReveal: mode === 'synced',
        scheduledAt: mode === 'scheduled' && !prev.scheduledAt ? getPresetScheduleIso('tomorrow') : prev.scheduledAt,
      };
      updatePreferences(next);
      return true;
    },
    [updatePreferences, loadError, loading]
  );

  useEffect(() => {
    const beforeUnload = event => {
      if (saveTimer.current || pending.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      flush();
    };
  }, [flush]);

  useImperativeHandle(
    ref,
    () => ({
      setSyncedReveal: value => handleRevealModeChange(value ? 'synced' : 'individual'),
      setRevealMode: handleRevealModeChange,
      setScheduledAt: iso => handleChange('scheduledAt', iso),
      setEventTitle: title => handleChange('eventTitle', title),
      setVotingEnabled: enabled => handleChange('votingEnabled', enabled),
      setBabyCount: count => handleChange('babyCount', count),
      setHideMultiplesBeforeReveal: hidden => handleChange('hideMultiplesBeforeReveal', hidden),
      retrySave: () => savePreferences(prefsRef.current),
      reload: fetchPreferences,
      flush,
    }),
    [handleRevealModeChange, handleChange, savePreferences, fetchPreferences, flush]
  );

  const openPreview = useCallback(
    async gender => {
      if (!revealCode) return;
      const tab = window.open('about:blank', '_blank');
      if (!tab) {
        setSaveError('Allow pop-ups to open your preview.');
        return;
      }
      tab.opener = null;
      if (await flush()) tab.location.href = `/reveal/${revealCode}?preview=true&gender=${gender}`;
      else tab.close();
    },
    [revealCode, flush]
  );

  const handleSkinToneChange = useCallback(
    skinTone => {
      const prev = prefsRef.current;
      const next = { ...prev, skinTone };
      for (const kind of ['boy', 'girl']) {
        const base = prev[`${kind}Emoji`].replace(/\uD83C[\uDFFB-\uDFFF]/g, '');
        next[`${kind}Emoji`] = EMOJI_OPTIONS[kind].find(item => item.base === base)?.supportsSkinTone
          ? applySkintone(base, skinTone)
          : base;
      }
      updatePreferences(next);
    },
    [updatePreferences]
  );

  const handleAudioUpload = useCallback(async (type, file) => {
    setAudioError(prev => ({ ...prev, [type]: null }));
    if (file.type !== 'audio/mpeg' && !file.name.toLowerCase().endsWith('.mp3')) {
      setAudioError(prev => ({ ...prev, [type]: 'Only MP3 files are allowed' }));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setAudioError(prev => ({ ...prev, [type]: 'File must be less than 5MB' }));
      return;
    }
    setAudioUploading(prev => ({ ...prev, [type]: true }));

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = String(reader.result).replace(/^data:[^;]*;base64,/, 'data:audio/mpeg;base64,');
          await authService.uploadAudio(type, base64Data, file.name);
          setPreferences(prev => ({
            ...prev,
            customAudio: {
              ...prev.customAudio,
              [type]: { fileName: file.name, size: file.size },
            },
          }));
          setSaveStatus('saved');
          setTimeout(() => setSaveStatus(null), 2000);
        } catch (err) {
          setAudioError(prev => ({ ...prev, [type]: err.message || 'Upload failed' }));
        } finally {
          setAudioUploading(prev => ({ ...prev, [type]: false }));
        }
      };
      reader.onerror = () => {
        setAudioError(prev => ({ ...prev, [type]: 'Failed to read file' }));
        setAudioUploading(prev => ({ ...prev, [type]: false }));
      };
      reader.readAsDataURL(file);
    } catch {
      setAudioError(prev => ({ ...prev, [type]: 'Failed to process file' }));
      setAudioUploading(prev => ({ ...prev, [type]: false }));
    }
  }, []);

  const handleAudioDelete = useCallback(async type => {
    setAudioUploading(prev => ({ ...prev, [type]: true }));
    setAudioError(prev => ({ ...prev, [type]: null }));
    try {
      await authService.deleteAudio(type);
      setPreferences(prev => ({
        ...prev,
        customAudio: {
          ...prev.customAudio,
          [type]: null,
        },
      }));
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err) {
      setAudioError(prev => ({ ...prev, [type]: err.message || 'Delete failed' }));
    } finally {
      setAudioUploading(prev => ({ ...prev, [type]: false }));
    }
  }, []);

  const formatFileSize = bytes => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const truncateFileName = (name, maxLength = 22) => {
    if (!name || name.length <= maxLength) return name;
    const ext = name.split('.').pop();
    const nameWithoutExt = name.slice(0, name.lastIndexOf('.'));
    return `${nameWithoutExt.slice(0, maxLength - ext.length - 4)}...${ext}`;
  };

  if (loadError) {
    return (
      <div role="alert" className="studio-card p-5 border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/60 text-sm text-amber-900 dark:text-amber-200">
        <p className="mb-2">Your saved settings couldn’t load. {loadError}</p>
        <button onClick={fetchPreferences} className="text-indigo-700 dark:text-indigo-300 font-semibold underline min-h-10">
          Try loading settings again
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="studio-card p-6 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-200 dark:border-slate-700 border-t-slate-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  const babyCountDisabled = isGenderSet && !canEditBabyCount;
  const expanded = alwaysExpanded || isExpanded;

  return (
    <div id="reveal-settings" className={embedded ? '' : 'studio-card overflow-hidden'}>
      {alwaysExpanded ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-slate-900 dark:text-white font-bold text-base">Customize The Big Reveal</h2>
                {saving && <div className="w-3.5 h-3.5 border-2 border-slate-200 dark:border-slate-700 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />}
                {saveStatus === 'saved' && (
                  <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                    Saved
                  </span>
                )}
                {saveStatus === 'error' && (
                  <span className="text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                    Error
                  </span>
                )}
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                {hideBabyCount
                  ? 'Animation style, theme, voting, music, and emojis. Saves automatically.'
                  : 'Animation style, theme, twins/triplets, voting, music, and emojis. Saves automatically.'}
              </p>
            </div>
          </div>
          {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          aria-controls="reveal-settings-content"
          className="w-full flex items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors text-left"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
            </div>
            <div className="min-w-0">
              <h3 className="text-slate-900 dark:text-white font-bold text-base">Customize The Big Reveal</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
                {hideBabyCount
                  ? 'Animation style, theme, voting, music, and emojis.'
                  : 'Animation style, theme, twins/triplets, voting, music, and emojis.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {saving && <div className="w-4 h-4 border-2 border-slate-200 dark:border-slate-700 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />}
            {saveStatus === 'saved' && (
              <span className="text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/80 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                Saved
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 px-2.5 py-0.5 rounded-full text-xs font-semibold">
                Error
              </span>
            )}
            <svg
              className={`w-5 h-5 text-slate-400 dark:text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>
      )}

      {saveError && (
        <div role="alert" className="px-6 pb-4 text-sm text-rose-700 dark:text-rose-200 bg-rose-50/60 dark:bg-rose-950/50 border-t border-rose-100 dark:border-rose-900 pt-3">
          {saveError}{' '}
          <button onClick={() => savePreferences(prefsRef.current)} className="underline font-semibold ml-2 min-h-10">
            Retry save
          </button>
        </div>
      )}
      {saveStatus === 'pending' && (
        <p role="status" className="px-6 pb-3 text-xs text-slate-500 dark:text-slate-400">
          Saving your changes…
        </p>
      )}

      {expanded && (
        <div id="reveal-settings-content" className="px-5 sm:px-6 pb-6 space-y-6 border-t border-slate-100 dark:border-slate-800 pt-5">
          {/* Reveal Animation Style */}
          <div>
            <label className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2.5">Reveal animation</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {REVEAL_STYLES.map(style => {
                const active = (preferences.revealStyle || 'balloons') === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleChange('revealStyle', style.id)}
                    aria-pressed={active}
                    className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                      active
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50 shadow-studio-sm'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${
                        active
                          ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-600 dark:text-indigo-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <RevealStyleIcon styleId={style.id} className="w-5 h-5" />
                    </span>
                    <span className="block text-slate-900 dark:text-white font-semibold text-xs sm:text-sm">{style.label}</span>
                    <span className="block text-slate-500 dark:text-slate-400 text-[11px] leading-snug mt-0.5">{style.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Theme */}
          <div>
            <label className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2.5">Color theme</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {Object.entries(THEME_COLORS).map(([key, theme]) => {
                const active = preferences.theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleChange('theme', key)}
                    aria-pressed={active}
                    className={`p-3 rounded-2xl border-2 transition-all ${
                      active
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex gap-1 mb-2 justify-center">
                      {theme.boy.slice(0, 2).map((color, i) => (
                        <div key={`boy-${i}`} className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                      ))}
                      {theme.girl.slice(0, 2).map((color, i) => (
                        <div key={`girl-${i}`} className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                      ))}
                    </div>
                    <span className="text-slate-800 dark:text-slate-200 font-medium text-xs">{theme.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Number of Babies (hidden in Secret Keeper mode since the Secret Keeper selects 1 Baby / Twins / Triplets on their private link) */}
          {!hideBabyCount && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <label className="text-slate-800 dark:text-slate-200 text-sm font-semibold">How many babies?</label>
                {babyCountDisabled && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Locked once gender is set</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {BABY_COUNT_OPTIONS.map(opt => {
                  const active = (preferences.babyCount || 1) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={babyCountDisabled}
                      onClick={() => handleChange('babyCount', opt.value)}
                      aria-pressed={active}
                      className={`py-3 px-3 rounded-2xl border-2 text-center transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                        active
                          ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <BabyCountIcon
                        count={opt.value}
                        className={`w-6 h-6 mx-auto mb-1.5 ${active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}
                      />
                      <span className="text-xs sm:text-sm">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5">
                Twins and triplets support mixed Boy &amp; Girl combinations too.
              </p>
            </div>
          )}

          {/* Guest Voting Toggle */}
          <div>
            <label className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2.5">Guest voting</label>
            <button
              type="button"
              onClick={() => handleChange('votingEnabled', !preferences.votingEnabled)}
              role="switch"
              aria-label="Guest prediction voting"
              aria-checked={preferences.votingEnabled}
              className={`w-full flex items-center justify-between py-3 px-4 rounded-2xl border-2 transition-all ${
                preferences.votingEnabled
                  ? 'border-indigo-500/60 dark:border-indigo-500/70 bg-indigo-50/60 dark:bg-indigo-950/45'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
              }`}
            >
              <span className="text-left text-sm text-slate-800 dark:text-slate-200 font-medium">
                {preferences.votingEnabled
                  ? 'Team Boy vs. Team Girl live voting enabled'
                  : 'Guest voting disabled'}
              </span>
              <div
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  preferences.votingEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                    preferences.votingEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </div>
            </button>

            {/* Optional multiples voting override tucked neatly in Settings (smart default works out of the box) */}
            {preferences.votingEnabled && (hideBabyCount || (preferences.babyCount || 1) >= 2) && (() => {
              const keepHidden =
                preferences.hideMultiplesBeforeReveal === null || preferences.hideMultiplesBeforeReveal === undefined
                  ? hideBabyCount
                  : Boolean(preferences.hideMultiplesBeforeReveal);
              return (
                <div className="mt-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 mb-2">
                    {hideBabyCount ? 'Twins & triplets in voting (optional)' : 'Twins & triplets in voting'}
                  </p>
                  <div
                    role="group"
                    aria-label="Twins and triplets in voting"
                    className="grid grid-cols-2 gap-2"
                  >
                    <button
                      type="button"
                      disabled={isRevealed}
                      aria-pressed={keepHidden}
                      onClick={() => handleChange('hideMultiplesBeforeReveal', true)}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                        keepHidden
                          ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/55 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        Team Boy · Girl only
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        Keep multiples a surprise
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isRevealed}
                      aria-pressed={!keepHidden}
                      onClick={() => handleChange('hideMultiplesBeforeReveal', false)}
                      className={`rounded-xl border-2 p-2.5 text-left transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                        !keepHidden
                          ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/55 shadow-sm'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">
                        Show Twin / Triplet poll
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        Guests already know
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Countdown Duration */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label className="text-slate-800 dark:text-slate-200 text-sm font-semibold">Countdown length</label>
              {preferences.soundEnabled && !preferences.customAudio?.countdown?.fileName && (
                <button
                  type="button"
                  onClick={toggleAuditionCountdown}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 inline-flex items-center gap-1.5"
                >
                  {auditioning ? (
                    <>
                      <StopIcon className="w-3.5 h-3.5" />
                      <span>Stop preview</span>
                    </>
                  ) : (
                    <>
                      <PlayIcon className="w-3.5 h-3.5" />
                      <span>Hear {preferences.countdownDuration}s track</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {COUNTDOWN_OPTIONS.map(option => {
                const active = preferences.countdownDuration === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleChange('countdownDuration', option.value)}
                    aria-pressed={active}
                    className={`py-2.5 px-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      active
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5">
              Each duration has its own custom-timed musical countdown crescendo.
            </p>
          </div>

          {/* Animation Intensity */}
          <div>
            <label className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2.5">Confetti amount</label>
            <div className="grid grid-cols-3 gap-2.5">
              {Object.entries(INTENSITY_SETTINGS).map(([key, setting]) => {
                const active = preferences.animationIntensity === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleChange('animationIntensity', key)}
                    aria-pressed={active}
                    className={`py-3 px-2 sm:px-3 rounded-2xl border-2 transition-all ${
                      active
                        ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <svg
                      className={`w-5 h-5 mx-auto mb-1 ${active ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      {INTENSITY_ICONS[key]}
                    </svg>
                    <div className="text-slate-900 dark:text-white text-sm font-semibold">{setting.label}</div>
                    <div className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{setting.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound Effects + Custom Audio */}
          <div>
            <label className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2.5">Sound &amp; music</label>
            <button
              type="button"
              onClick={() => handleChange('soundEnabled', !preferences.soundEnabled)}
              role="switch"
              aria-label="Sound effects"
              aria-checked={preferences.soundEnabled}
              className={`w-full flex items-center justify-between py-3 px-4 rounded-2xl border-2 transition-all ${
                preferences.soundEnabled
                  ? 'border-emerald-500/50 dark:border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
              }`}
            >
              <span className="text-left text-sm font-medium text-slate-800 dark:text-slate-200">
                {preferences.soundEnabled ? 'Drumroll & celebration sounds enabled' : 'Sound effects disabled'}
              </span>
              <div
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  preferences.soundEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                    preferences.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </div>
            </button>
          </div>

          {preferences.soundEnabled && (
            <div id="custom-audio-section" className="grid sm:grid-cols-2 gap-3">
              {[
                { type: 'countdown', label: 'Countdown Sound', fallback: 'Using default drumroll', ref: countdownInputRef },
                { type: 'celebration', label: 'Celebration Sound', fallback: 'Using default celebration', ref: celebrationInputRef },
              ].map(({ type, label, fallback, ref: inputRef }) => {
                const fileMeta = preferences.customAudio?.[type];
                return (
                  <div key={type} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-4">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-slate-900 dark:text-slate-100 font-semibold text-xs">{label}</span>
                      {fileMeta?.fileName ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-slate-600 dark:text-slate-300 text-[11px] truncate max-w-[120px]" title={fileMeta.fileName}>
                            {truncateFileName(fileMeta.fileName)} ({formatFileSize(fileMeta.size || 0)})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAudioDelete(type)}
                            aria-label={`Remove ${type} audio`}
                            disabled={audioUploading[type]}
                            className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-600 dark:text-rose-400 transition-colors"
                          >
                            <CloseIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500 text-[11px]">{fallback}</span>
                      )}
                    </div>
                    <input
                      ref={inputRef}
                      type="file"
                      accept="audio/mpeg,.mp3"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleAudioUpload(type, file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      disabled={audioUploading[type]}
                      className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-indigo-400 dark:hover:border-indigo-400 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                    >
                      {audioUploading[type] ? 'Uploading…' : fileMeta?.fileName ? `Replace ${type} MP3` : `Upload ${type} MP3 (max 5MB)`}
                    </button>
                    {audioError[type] && <p className="text-rose-600 dark:text-rose-400 text-xs mt-1.5">{audioError[type]}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Celebration Message */}
          <div>
            <label htmlFor="custom-message-input" className="block text-slate-800 dark:text-slate-200 text-sm font-semibold mb-2">
              Celebration message <span className="text-slate-400 dark:text-slate-500 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <input
                id="custom-message-input"
                aria-label="Custom message"
                type="text"
                value={preferences.customMessage}
                onChange={e => handleChange('customMessage', e.target.value)}
                placeholder="Congratulations!"
                maxLength={100}
                className="w-full bg-white dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700 rounded-xl py-2.5 px-4 pr-14 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs tabular-nums">
                {preferences.customMessage.length}/100
              </span>
            </div>
          </div>

          {/* Reveal Emoji & Skin Tone */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <label className="text-slate-800 dark:text-slate-200 text-sm font-semibold">Reveal emoji &amp; skin tone</label>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Tone:{' '}
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  {(SKIN_TONES.find(t => t.modifier === (preferences.skinTone || '')) || SKIN_TONES[0]).label}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-3.5">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Skin tone:</span>
              {SKIN_TONES.map(tone => {
                const active = (preferences.skinTone || '') === tone.modifier;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => handleSkinToneChange(tone.modifier)}
                    title={tone.label}
                    aria-label={`Skin tone ${tone.label}`}
                    aria-pressed={active}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                      active
                        ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#131b2e]'
                        : 'hover:scale-110'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-black/15"
                      style={{ backgroundColor: tone.swatch }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              {['boy', 'girl'].map(kind => {
                const currentVal = preferences[`${kind}Emoji`];
                const selectedObj =
                  EMOJI_OPTIONS[kind].find(
                    e =>
                      currentVal === (e.supportsSkinTone ? applySkintone(e.base, preferences.skinTone || '') : e.base) ||
                      (currentVal?.startsWith(e.base) && e.supportsSkinTone)
                  ) || EMOJI_OPTIONS[kind][0];

                return (
                  <div
                    key={kind}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-4"
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                            kind === 'boy'
                              ? 'bg-blue-100 dark:bg-blue-950/90 text-blue-600 dark:text-blue-300'
                              : 'bg-pink-100 dark:bg-pink-950/90 text-pink-600 dark:text-pink-300'
                          }`}
                        >
                          <GenderEmblemIcon gender={kind} className="w-3.5 h-3.5" />
                        </span>
                        <span
                          className={`text-xs font-bold tracking-tight ${
                            kind === 'boy' ? 'text-blue-800 dark:text-blue-200' : 'text-pink-800 dark:text-pink-200'
                          }`}
                        >
                          {kind === 'boy' ? 'Boy Emoji' : 'Girl Emoji'}
                        </span>
                      </span>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {selectedObj?.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {EMOJI_OPTIONS[kind].map(emojiObj => {
                        const displayEmoji = emojiObj.supportsSkinTone
                          ? applySkintone(emojiObj.base, preferences.skinTone || '')
                          : emojiObj.base;
                        const isSelected =
                          currentVal === displayEmoji ||
                          (currentVal?.startsWith(emojiObj.base) && emojiObj.supportsSkinTone);
                        return (
                          <button
                            key={emojiObj.base}
                            type="button"
                            onClick={() => handleChange(`${kind}Emoji`, displayEmoji)}
                            title={emojiObj.label}
                            aria-label={`${kind === 'boy' ? 'Boy' : 'Girl'} emoji ${displayEmoji}`}
                            aria-pressed={isSelected}
                            className={`flex flex-col items-center justify-center gap-1 py-2.5 px-0.5 rounded-xl transition-all min-w-0 ${
                              isSelected
                                ? kind === 'boy'
                                  ? 'bg-blue-100 dark:bg-blue-950/80 border-2 border-blue-500 dark:border-blue-400 text-blue-700 dark:text-blue-200 shadow-studio-sm'
                                  : 'bg-pink-100 dark:bg-pink-950/80 border-2 border-pink-500 dark:border-pink-400 text-pink-700 dark:text-pink-200 shadow-studio-sm'
                                : 'bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="text-2xl leading-none select-none"
                              style={{ fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif' }}
                            >
                              {displayEmoji}
                            </span>
                            <span className="text-[10px] font-medium tracking-tight leading-none truncate max-w-full">
                              {emojiObj.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preview buttons */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-slate-800 dark:text-slate-200 text-sm font-semibold mb-1">Preview with your current settings</p>
            <p className="text-slate-500 dark:text-slate-400 text-xs mb-3">Opens in a new tab. Never shows or changes your real answer.</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openPreview('boy')}
                disabled={!revealCode}
                className="py-2.5 px-4 rounded-xl border border-blue-200 dark:border-blue-800/80 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-950/80 text-blue-900 dark:text-blue-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <GenderEmblemIcon gender="boy" className="w-4 h-4" />
                <span>Preview Boy</span>
              </button>
              <button
                type="button"
                onClick={() => openPreview('girl')}
                disabled={!revealCode}
                className="py-2.5 px-4 rounded-xl border border-pink-200 dark:border-pink-800/80 bg-pink-50 dark:bg-pink-950/50 hover:bg-pink-100 dark:hover:bg-pink-950/80 text-pink-900 dark:text-pink-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <GenderEmblemIcon gender="girl" className="w-4 h-4" />
                <span>Preview Girl</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default RevealSettings;
