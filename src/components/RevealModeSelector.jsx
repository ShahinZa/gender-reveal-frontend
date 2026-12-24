import React, { useId } from 'react';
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
    description: 'Set a party time. Guests watch a live countdown, vote, and it unlocks automatically.',
  },
  {
    id: 'synced',
    title: 'Everyone together',
    description: 'You start while signed in. Guests join the same countdown.',
  },
  {
    id: 'individual',
    title: 'At their own pace',
    description: 'Each guest starts their own countdown whenever they’re ready.',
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
      <legend className="text-slate-900 text-sm font-semibold mb-3">
        How should guests reveal?
      </legend>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {MODES.map(mode => {
          const selected = !unavailable && revealMode === mode.id;
          return (
            <label
              key={mode.id}
              className={`relative flex items-start gap-2.5 rounded-2xl border p-3.5 transition-all focus-within:ring-2 focus-within:ring-indigo-500/40 ${
                unavailable ? 'cursor-wait opacity-50' : 'cursor-pointer'
              } ${
                selected
                  ? 'border-indigo-500 bg-indigo-50/70 shadow-studio-sm'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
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
                className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span
                    id={`${name}-${mode.id}-title`}
                    className={`text-sm font-semibold leading-tight ${
                      selected ? 'text-indigo-950' : 'text-slate-900'
                    }`}
                  >
                    {mode.title}
                  </span>
                  {mode.badge && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                      {mode.badge}
                    </span>
                  )}
                </span>
                <span
                  id={`${name}-${mode.id}-description`}
                  className="block mt-1 text-xs leading-relaxed text-slate-600"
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
        <div className="mt-3.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 space-y-3.5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-900">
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
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${name}-date`} className="block text-xs font-medium text-slate-700 mb-1">
                Date
              </label>
              <input
                id={`${name}-date`}
                type="date"
                value={dateVal}
                onChange={e => handleDateChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label htmlFor={`${name}-time`} className="block text-xs font-medium text-slate-700 mb-1">
                Time
              </label>
              <input
                id={`${name}-time`}
                type="time"
                value={timeVal}
                onChange={e => handleTimeChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {scheduledAt && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className={isPastSchedule ? 'text-amber-700 font-medium' : 'text-indigo-900 font-medium'}>
                {isPastSchedule
                  ? `Scheduled time (${formatScheduledDateTime(scheduledAt)}) has passed — guests can unlock right away.`
                  : `⏳ Unlocks automatically: ${formatScheduledDateTime(scheduledAt)}`}
              </span>
              {revealUrl && !isPastSchedule && (
                <div className="flex items-center gap-2">
                  <a
                    href={buildGoogleCalendarUrl({ title: eventTitle, startIso: scheduledAt, revealUrl })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-700 hover:text-indigo-900 font-semibold underline underline-offset-2"
                  >
                    + Google Calendar
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadIcsFile({ title: eventTitle, startIso: scheduledAt, revealUrl })}
                    className="text-indigo-700 hover:text-indigo-900 font-semibold underline underline-offset-2"
                  >
                    Download .ics
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div aria-live="polite" className="min-h-6 pt-2.5 text-xs text-slate-500">
        {loading ? (
          'Loading your choice…'
        ) : loadError ? (
          <span>
            Your saved choice couldn’t load.{' '}
            <button
              type="button"
              onClick={onReload}
              className="text-indigo-600 font-semibold underline underline-offset-2 py-1"
            >
              Load again
            </button>
          </span>
        ) : saveStatus === 'error' ? (
          <span className="text-rose-600 font-medium">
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
