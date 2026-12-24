import React, { useId } from 'react';
import { CalendarIcon, ClockIcon, DownloadIcon, UsersGroupIcon, SparklesIcon } from './Icons';
import {
  toLocalDateTimeInputs,
  fromLocalDateTimeInputs,
  getPresetScheduleIso,
  formatScheduledDateTime,
  getLocalTimezoneLabel,
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from '../utils/calendarUtils';

const MODES = [
  {
    id: 'scheduled',
    badge: 'Popular',
    title: 'Scheduled date & time',
    scenario: 'Auto-unlocks on schedule',
    description:
      'Pick a party date & time. Guests watch a live countdown, vote, and the reveal unlocks automatically at zero.',
    Icon: CalendarIcon,
  },
  {
    id: 'synced',
    title: 'Everyone together',
    scenario: 'You tap "Reveal Now"',
    description:
      'Best for Zoom, FaceTime, or living rooms. Guests wait on "Get ready..." until you start everyone at once.',
    Icon: UsersGroupIcon,
  },
  {
    id: 'individual',
    title: 'At their own pace',
    scenario: 'Open anytime, no waiting',
    description:
      'Best for texting family across time zones. Each guest taps Reveal Now whenever they open your link.',
    Icon: SparklesIcon,
  },
];

export default function RevealModeSelector({
  revealMode = 'individual',
  scheduledAt = null,
  eventTitle = '',
  revealUrl = '',
  loading,
  loadError,
  saveStatus,
  saveError,
  onChangeMode,
  onChangeScheduledAt,
  onRetry,
  onReload,
}) {
  const name = useId();
  const unavailable = loading || !!loadError;
  const { date: dateVal, time: timeVal } = toLocalDateTimeInputs(scheduledAt);
  const tzLabel = getLocalTimezoneLabel();
  const isPastSchedule = scheduledAt ? new Date(scheduledAt).getTime() <= Date.now() : false;

  const handleDateChange = nextDate => {
    const iso = fromLocalDateTimeInputs(nextDate, timeVal || '18:00');
    if (iso) onChangeScheduledAt?.(iso);
  };

  const handleTimeChange = nextTime => {
    const fallbackDate = dateVal || toLocalDateTimeInputs(getPresetScheduleIso('tomorrow')).date;
    const iso = fromLocalDateTimeInputs(fallbackDate, nextTime);
    if (iso) onChangeScheduledAt?.(iso);
  };

  return (
    <fieldset className="min-w-0">
      <legend className="text-slate-900 dark:text-white text-sm font-semibold mb-1">
        How should guests reveal?
      </legend>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
        Choose the experience that matches how you&apos;re celebrating.
      </p>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {MODES.map(mode => {
          const selected = !unavailable && revealMode === mode.id;
          const ModeIcon = mode.Icon;
          return (
            <label
              key={mode.id}
              className={`relative flex items-start gap-2.5 rounded-2xl border p-3.5 transition-all focus-within:ring-2 focus-within:ring-indigo-500/40 ${
                unavailable ? 'cursor-wait opacity-50' : 'cursor-pointer'
              } ${
                selected
                  ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50 shadow-studio-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800/80'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={mode.id}
                checked={selected}
                disabled={unavailable}
                onChange={() => onChangeMode?.(mode.id)}
                aria-labelledby={`${name}-${mode.id}-title`}
                aria-describedby={`${name}-${mode.id}-description`}
                className="mt-1 h-4 w-4 shrink-0 accent-indigo-600 dark:accent-indigo-400"
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-start gap-1.5">
                  <ModeIcon
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      selected ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span className="min-w-0 flex items-center gap-1.5 flex-wrap">
                    <span
                      id={`${name}-${mode.id}-title`}
                      className={`text-sm font-semibold leading-tight ${
                        selected ? 'text-indigo-950 dark:text-indigo-100' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {mode.title}
                    </span>
                    {mode.badge && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200">
                        {mode.badge}
                      </span>
                    )}
                  </span>
                </span>
                <span
                  className={`inline-block mt-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-tight ${
                    selected
                      ? 'bg-indigo-100/90 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode.scenario}
                </span>
                <span
                  id={`${name}-${mode.id}-description`}
                  className="block mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                >
                  {mode.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      {/* Inline Party Scheduler when 'scheduled' is selected */}
      {!unavailable && revealMode === 'scheduled' && (
        <div className="mt-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/35 p-4 space-y-3.5 overflow-hidden animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
              Party Reveal Time {tzLabel ? `(${tzLabel})` : ''}
            </p>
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
                  onClick={() => onChangeScheduledAt?.(getPresetScheduleIso(preset))}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white dark:bg-slate-800/90 border border-indigo-200 dark:border-indigo-700/70 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0">
            <div className="min-w-0">
              <label htmlFor={`${name}-date`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                id={`${name}-date`}
                type="date"
                value={dateVal}
                onChange={e => handleDateChange(e.target.value)}
                className="block w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="min-w-0">
              <label htmlFor={`${name}-time`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Time
              </label>
              <input
                id={`${name}-time`}
                type="time"
                value={timeVal}
                onChange={e => handleTimeChange(e.target.value)}
                className="block w-full min-w-0 max-w-full appearance-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/90 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {scheduledAt && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className={`inline-flex items-center gap-1.5 ${isPastSchedule ? 'text-amber-700 dark:text-amber-300 font-medium' : 'text-indigo-900 dark:text-indigo-200 font-medium'}`}>
                <ClockIcon className="w-3.5 h-3.5 shrink-0" />
                {isPastSchedule
                  ? `Scheduled time (${formatScheduledDateTime(scheduledAt)}) has passed, so guests can unlock right away.`
                  : `Unlocks automatically: ${formatScheduledDateTime(scheduledAt)}`}
              </span>
              {revealUrl && !isPastSchedule && (
                <div className="flex items-center gap-3">
                  <a
                    href={buildGoogleCalendarUrl({ title: eventTitle, startIso: scheduledAt, revealUrl })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 font-semibold underline underline-offset-2"
                  >
                    <CalendarIcon className="w-3.5 h-3.5" />
                    Google Calendar
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadIcsFile({ title: eventTitle, startIso: scheduledAt, revealUrl })}
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100 font-semibold underline underline-offset-2"
                  >
                    <DownloadIcon className="w-3.5 h-3.5" />
                    Download .ics
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div aria-live="polite" className="min-h-6 pt-2.5 text-xs text-slate-500 dark:text-slate-400">
        {loading ? (
          'Loading your choice…'
        ) : loadError ? (
          <span>
            Your saved choice couldn’t load.{' '}
            <button
              type="button"
              onClick={onReload}
              className="text-indigo-600 dark:text-indigo-400 font-semibold underline underline-offset-2 py-1"
            >
              Load again
            </button>
          </span>
        ) : saveStatus === 'error' ? (
          <span className="text-rose-600 dark:text-rose-400 font-medium">
            Your changes haven’t saved.{' '}
            <button
              type="button"
              onClick={onRetry}
              title={saveError || undefined}
              className="underline underline-offset-2 py-1"
            >
              Try saving again
            </button>
          </span>
        ) : saveStatus === 'pending' ? (
          'Saving…'
        ) : saveStatus === 'saved' ? (
          'Saved automatically'
        ) : (
          'Your choice saves automatically.'
        )}
      </div>
    </fieldset>
  );
}
