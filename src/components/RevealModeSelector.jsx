import React, { useId } from 'react';
import { CalendarIcon, ClockIcon, DownloadIcon, UsersGroupIcon, SparklesIcon, CheckIcon } from './Icons';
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
    description: 'Unlocks automatically at your party time with a live countdown.',
    Icon: CalendarIcon,
  },
  {
    id: 'synced',
    title: 'Everyone together',
    description: 'Guests wait until you tap Reveal Now for everyone at once.',
    Icon: UsersGroupIcon,
  },
  {
    id: 'individual',
    title: 'At their own pace',
    description: 'Each guest opens and reveals whenever they tap your link.',
    Icon: SparklesIcon,
  },
];

export default function RevealModeSelector({
  revealMode = 'individual',
  scheduledAt = null,
  eventTitle = '',
  revealUrl = '',
  hideScheduleEditor = false,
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
    <fieldset className="min-w-0" aria-labelledby={`${name}-legend`}>
      <legend id={`${name}-legend`} className="sr-only">
        How should guests reveal?
      </legend>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <span aria-hidden="true" className="text-slate-900 dark:text-white text-sm font-semibold">
          How should guests reveal?
        </span>
        <span aria-live="polite" className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
          {loading
            ? 'Loading…'
            : loadError || saveStatus === 'error'
              ? ''
              : saveStatus === 'pending'
                ? 'Saving…'
                : saveStatus === 'saved'
                  ? 'Saved automatically'
                  : 'Saves automatically'}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {MODES.map(mode => {
          const selected = !unavailable && revealMode === mode.id;
          const ModeIcon = mode.Icon;
          return (
            <label
              key={mode.id}
              className={`group relative flex flex-col rounded-2xl border p-4 transition-all focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:ring-offset-1 dark:focus-within:ring-offset-[#131b2e] ${
                unavailable ? 'cursor-wait opacity-50' : 'cursor-pointer'
              } ${
                selected
                  ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/55 dark:bg-indigo-950/40 ring-1 ring-indigo-500/25 shadow-studio-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/60'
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
                className="absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-wait"
              />
              <span className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    selected
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-slate-200/70 dark:group-hover:bg-slate-700/80'
                  }`}
                >
                  <ModeIcon className="w-4 h-4" />
                </span>
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    selected
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white scale-100'
                      : 'border-2 border-slate-300 dark:border-slate-600 bg-transparent group-hover:border-slate-400 dark:group-hover:border-slate-500'
                  }`}
                >
                  {selected && <CheckIcon className="w-3 h-3" />}
                </span>
              </span>

              <span className="flex items-center gap-1.5 flex-wrap">
                <span
                  id={`${name}-${mode.id}-title`}
                  className={`text-sm font-semibold leading-snug ${
                    selected ? 'text-indigo-950 dark:text-white' : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {mode.title}
                </span>
                {mode.badge && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-100/90 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200">
                    {mode.badge}
                  </span>
                )}
              </span>

              <span
                id={`${name}-${mode.id}-description`}
                className="block mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400"
              >
                {mode.description}
              </span>
            </label>
          );
        })}
      </div>

      {/* Inline Party Scheduler when 'scheduled' is selected */}
      {!unavailable && revealMode === 'scheduled' && !hideScheduleEditor && (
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

      {(loadError || saveStatus === 'error') && (
        <div aria-live="polite" className="pt-2.5 text-xs">
          {loadError ? (
            <span className="text-slate-600 dark:text-slate-300">
              Your saved choice couldn’t load.{' '}
              <button
                type="button"
                onClick={onReload}
                className="text-indigo-600 dark:text-indigo-400 font-semibold underline underline-offset-2 py-1"
              >
                Load again
              </button>
            </span>
          ) : (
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
          )}
        </div>
      )}
    </fieldset>
  );
}
