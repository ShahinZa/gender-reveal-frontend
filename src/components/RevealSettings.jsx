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

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const INTENSITY_ICONS = {
  low: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />,
  medium: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />,
  high: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />,
};

const RevealSettings = forwardRef(function RevealSettings(
  { isGenderSet = false, canEditBabyCount = false, defaultModeOnNew = null, revealCode, onStateChange },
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
      revealStyle: preferences.revealStyle || 'balloons',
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
    preferences.revealStyle,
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
  const fetchPreferences = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await authService.getPreferences();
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
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultModeOnNew, savePreferences]);

  useEffect(() => {
    fetchPreferences();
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
        const base = prev[`${kind}Emoji`].replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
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
      <div role="alert" className="studio-card p-5 border-amber-200 bg-amber-50 text-sm text-amber-900">
        <p className="mb-2">Your saved settings couldn’t load. {loadError}</p>
        <button onClick={fetchPreferences} className="text-indigo-700 font-semibold underline min-h-10">
          Try loading settings again
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="studio-card p-6 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  const babyCountDisabled = isGenderSet && !canEditBabyCount;

  return (
    <div id="reveal-settings" className="studio-card overflow-hidden">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-controls="reveal-settings-content"
        className="w-full flex items-center justify-between p-5 sm:p-6 hover:bg-slate-50/80 transition-colors text-left"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </div>
          <div className="min-w-0">
            <h3 className="text-slate-900 font-bold text-base">Customize The Big Reveal</h3>
            <p className="text-slate-500 text-xs sm:text-sm">
              Animation style, theme, twins/triplets, voting, music, and emojis.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {saving && <div className="w-4 h-4 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />}
          {saveStatus === 'saved' && (
            <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">
              Saved
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">
              Error
            </span>
          )}
          <svg
            className={`w-5 h-5 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {saveError && (
        <div role="alert" className="px-6 pb-4 text-sm text-rose-700 bg-rose-50/60 border-t border-rose-100 pt-3">
          {saveError}{' '}
          <button onClick={() => savePreferences(prefsRef.current)} className="underline font-semibold ml-2 min-h-10">
            Retry save
          </button>
        </div>
      )}
      {saveStatus === 'pending' && (
        <p role="status" className="px-6 pb-3 text-xs text-slate-500">
          Saving your changes…
        </p>
      )}

      {isExpanded && (
        <div id="reveal-settings-content" className="px-5 sm:px-6 pb-6 space-y-6 border-t border-slate-100 pt-5">
          {/* Reveal Animation Style */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Reveal Animation Style</label>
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
                        ? 'border-indigo-500 bg-indigo-50/70 shadow-studio-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-2xl mb-1.5" aria-hidden="true">{style.emoji}</span>
                    <span className="block text-slate-900 font-semibold text-xs sm:text-sm">{style.label}</span>
                    <span className="block text-slate-500 text-[11px] leading-snug mt-0.5">{style.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Theme */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Color Theme</label>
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
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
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
                    <span className="text-slate-800 font-medium text-xs">{theme.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Number of Babies (Single / Twins / Triplets) */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-slate-800 text-sm font-semibold">How many babies?</label>
              {babyCountDisabled && (
                <span className="text-[11px] text-slate-500">Locked once Secret Keeper submits</span>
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
                        ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-xl mb-1" aria-hidden="true">{opt.icon}</span>
                    <span className="text-xs sm:text-sm">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-slate-500 text-xs mt-1.5">
              Twins and triplets support mixed Boy &amp; Girl combinations too.
            </p>
          </div>

          {/* Guest Voting Toggle */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Guest Voting Poll</label>
            <button
              type="button"
              onClick={() => handleChange('votingEnabled', !preferences.votingEnabled)}
              role="switch"
              aria-label="Guest prediction voting"
              aria-checked={preferences.votingEnabled}
              className={`w-full flex items-center justify-between py-3 px-4 rounded-2xl border-2 transition-all ${
                preferences.votingEnabled
                  ? 'border-indigo-500/60 bg-indigo-50/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="text-left text-sm text-slate-800 font-medium">
                {preferences.votingEnabled
                  ? 'Team Boy vs. Team Girl live voting enabled'
                  : 'Guest voting disabled'}
              </span>
              <div
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  preferences.votingEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${
                    preferences.votingEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </div>
            </button>
          </div>

          {/* Countdown Duration */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <label className="text-slate-800 text-sm font-semibold">Countdown Duration</label>
              {preferences.soundEnabled && !preferences.customAudio?.countdown?.fileName && (
                <button
                  type="button"
                  onClick={toggleAuditionCountdown}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                >
                  {auditioning ? '⏹ Stop preview' : `▶ Hear ${preferences.countdownDuration}s track`}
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
                        ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-slate-500 text-xs mt-1.5">
              Each duration has its own custom-timed musical countdown crescendo.
            </p>
          </div>

          {/* Animation Intensity */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Animation Intensity</label>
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
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <svg
                      className={`w-5 h-5 mx-auto mb-1 ${active ? 'text-indigo-600' : 'text-slate-400'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      {INTENSITY_ICONS[key]}
                    </svg>
                    <div className="text-slate-900 text-sm font-semibold">{setting.label}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{setting.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound Effects + Custom Audio */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Sound Effects</label>
            <button
              type="button"
              onClick={() => handleChange('soundEnabled', !preferences.soundEnabled)}
              role="switch"
              aria-label="Sound effects"
              aria-checked={preferences.soundEnabled}
              className={`w-full flex items-center justify-between py-3 px-4 rounded-2xl border-2 transition-all ${
                preferences.soundEnabled
                  ? 'border-emerald-500/50 bg-emerald-50/60'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <span className="text-left text-sm font-medium text-slate-800">
                {preferences.soundEnabled ? 'Drumroll & celebration sounds enabled' : 'Sound effects disabled'}
              </span>
              <div
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  preferences.soundEnabled ? 'bg-emerald-600' : 'bg-slate-300'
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
                  <div key={type} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-slate-900 font-semibold text-xs">{label}</span>
                      {fileMeta?.fileName ? (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-slate-600 text-[11px] truncate max-w-[120px]" title={fileMeta.fileName}>
                            {truncateFileName(fileMeta.fileName)} ({formatFileSize(fileMeta.size || 0)})
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAudioDelete(type)}
                            aria-label={`Remove ${type} audio`}
                            disabled={audioUploading[type]}
                            className="p-1 rounded-lg hover:bg-rose-100 text-rose-600 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">{fallback}</span>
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
                      className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 bg-white hover:border-indigo-400 text-slate-700 text-xs font-medium transition-colors"
                    >
                      {audioUploading[type] ? 'Uploading…' : fileMeta?.fileName ? `Replace ${type} MP3` : `Upload ${type} MP3 (max 5MB)`}
                    </button>
                    {audioError[type] && <p className="text-rose-600 text-xs mt-1.5">{audioError[type]}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Celebration Message */}
          <div>
            <label htmlFor="custom-message-input" className="block text-slate-800 text-sm font-semibold mb-2">
              Custom Celebration Message <span className="text-slate-400 font-normal">(optional)</span>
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
                className="w-full bg-white border border-slate-300 rounded-xl py-2.5 px-4 pr-14 text-slate-900 placeholder-slate-400 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs tabular-nums">
                {preferences.customMessage.length}/100
              </span>
            </div>
          </div>

          {/* Emoji & Skin Tone */}
          <div>
            <label className="block text-slate-800 text-sm font-semibold mb-2.5">Reveal Emoji</label>
            <div className="flex flex-wrap items-center gap-1.5 mb-3">
              <span className="text-xs text-slate-500 mr-1">Skin tone:</span>
              {SKIN_TONES.map(tone => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => handleSkinToneChange(tone.modifier)}
                  title={tone.label}
                  aria-label={`Skin tone ${tone.label}`}
                  aria-pressed={(preferences.skinTone || '') === tone.modifier}
                  className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition-all ${
                    (preferences.skinTone || '') === tone.modifier
                      ? 'bg-indigo-100 border-2 border-indigo-500'
                      : 'bg-slate-100 border border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {tone.modifier ? `👋${tone.modifier}` : '👋'}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {['boy', 'girl'].map(kind => (
                <div key={kind} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className={`text-xs font-bold mb-2 ${kind === 'boy' ? 'text-blue-700' : 'text-pink-700'}`}>
                    {kind === 'boy' ? 'Boy' : 'Girl'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJI_OPTIONS[kind].map(emojiObj => {
                      const displayEmoji = emojiObj.supportsSkinTone
                        ? applySkintone(emojiObj.base, preferences.skinTone || '')
                        : emojiObj.base;
                      const currentVal = preferences[`${kind}Emoji`];
                      const isSelected =
                        currentVal === displayEmoji ||
                        (currentVal?.startsWith(emojiObj.base) && emojiObj.supportsSkinTone);
                      return (
                        <button
                          key={emojiObj.base}
                          type="button"
                          onClick={() => handleChange(`${kind}Emoji`, displayEmoji)}
                          aria-label={`${kind === 'boy' ? 'Boy' : 'Girl'} emoji ${displayEmoji}`}
                          aria-pressed={isSelected}
                          className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                            isSelected
                              ? kind === 'boy'
                                ? 'bg-blue-100 border-2 border-blue-500'
                                : 'bg-pink-100 border-2 border-pink-500'
                              : 'bg-white border border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {displayEmoji}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Preview buttons */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-slate-800 text-sm font-semibold mb-1">Preview with your current settings</p>
            <p className="text-slate-500 text-xs mb-3">Opens in a new tab. Never shows or changes your real answer.</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openPreview('boy')}
                disabled={!revealCode}
                className="py-2.5 px-4 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{preferences.boyEmoji || '👦'}</span> Preview Boy
              </button>
              <button
                type="button"
                onClick={() => openPreview('girl')}
                disabled={!revealCode}
                className="py-2.5 px-4 rounded-xl border border-pink-200 bg-pink-50 hover:bg-pink-100 text-pink-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{preferences.girlEmoji || '👧'}</span> Preview Girl
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default RevealSettings;
