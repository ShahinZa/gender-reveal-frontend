import React from 'react';
import { CheckIcon, GenderEmblemIcon, PollIcon, ShieldCheckIcon } from './Icons';

const getVoteOptions = babyCount => {
  if (babyCount >= 2) {
    return [
      {
        id: 'boy',
        label: babyCount === 2 ? 'Twin Boys' : 'All Boys',
        bar: 'bg-sky-400',
        iconBg: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
        active: 'border-sky-400/80 bg-sky-500/20 text-white shadow-[0_0_24px_-4px_rgba(56,189,248,0.45)]',
      },
      {
        id: 'mixed',
        label: 'Boy & Girl',
        bar: 'bg-purple-400',
        iconBg: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
        active: 'border-purple-400/80 bg-purple-500/20 text-white shadow-[0_0_24px_-4px_rgba(192,132,252,0.45)]',
      },
      {
        id: 'girl',
        label: babyCount === 2 ? 'Twin Girls' : 'All Girls',
        bar: 'bg-pink-400',
        iconBg: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
        active: 'border-pink-400/80 bg-pink-500/20 text-white shadow-[0_0_24px_-4px_rgba(244,114,182,0.45)]',
      },
    ];
  }
  return [
    {
      id: 'boy',
      label: 'Team Boy',
      bar: 'bg-sky-400',
      iconBg: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
      active: 'border-sky-400/80 bg-sky-500/20 text-white shadow-[0_0_24px_-4px_rgba(56,189,248,0.45)]',
    },
    {
      id: 'girl',
      label: 'Team Girl',
      bar: 'bg-pink-400',
      iconBg: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
      active: 'border-pink-400/80 bg-pink-500/20 text-white shadow-[0_0_24px_-4px_rgba(244,114,182,0.45)]',
    },
  ];
};

/**
 * Interactive Team Boy vs Team Girl live guest poll widget (for dark Reveal stage).
 */
const TeamVoteWidget = ({
  votes = { boy: 0, girl: 0, mixed: 0, total: 0 },
  myVote = null,
  babyCount = 1,
  onVote,
  submitting = false,
  closed = false,
  error = '',
}) => {
  const options = getVoteOptions(babyCount);
  const total = votes?.total || 0;
  const hasVoted = Boolean(myVote);

  // Google-style clean state when voting has already closed:
  // hide completely if nobody voted, or show a quiet read-only summary of final guesses (never clickable dead buttons).
  if (closed) {
    if (total === 0) return null;
    return (
      <div className="w-full max-w-md mx-auto rounded-3xl bg-white/[0.06] sm:bg-white/[0.05] border border-white/15 p-3.5 sm:p-4 text-left sm:backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-indigo-200">
              <PollIcon className="w-3.5 h-3.5" />
            </span>
            <p className="text-white/90 font-semibold text-xs sm:text-sm tracking-tight">
              Final guest guesses
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/10 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-white/60 tabular-nums">
            Voting closed · {total} {total === 1 ? 'vote' : 'votes'}
          </span>
        </div>

        <div className={`grid gap-2 mb-3 ${options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {options.map(opt => {
            const count = votes?.[opt.id] || 0;
            const pct = Math.round((count / total) * 100);
            const isMine = myVote === opt.id;
            const voterNames = Array.isArray(votes?.voters?.[opt.id]) ? votes.voters[opt.id] : [];
            return (
              <div
                key={opt.id}
                className={`rounded-2xl border px-3 py-2.5 space-y-1.5 ${
                  isMine ? 'border-white/25 bg-white/[0.09]' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${opt.iconBg}`}>
                      <GenderEmblemIcon gender={opt.id} className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-medium text-white/85 truncate">{opt.label}</span>
                  </div>
                  <span className="text-xs font-bold text-white tabular-nums shrink-0">{pct}%</span>
                </div>
                {(voterNames.length > 0 || (Boolean(votes?.voters) && count > 0)) && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {voterNames.slice(0, 4).map((name, idx) => (
                      <span
                        key={`${name}-${idx}`}
                        className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] text-white/80 truncate max-w-[100px]"
                      >
                        {name}
                      </span>
                    ))}
                    {voterNames.length > 4 && (
                      <span className="text-[10px] text-white/50 px-1">+{voterNames.length - 4}</span>
                    )}
                    {count > voterNames.length && (
                      <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-white/55 tabular-nums">
                        {count - voterNames.length} anonymous
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex gap-0.5">
          {options.map(opt => {
            const count = votes?.[opt.id] || 0;
            if (!count) return null;
            return (
              <div
                key={opt.id}
                className={`${opt.bar} rounded-full transition-all duration-500`}
                style={{ width: `${(count / total) * 100}%` }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl bg-white/[0.07] sm:bg-white/[0.06] border border-white/15 p-3.5 sm:p-5 text-left sm:backdrop-blur-xl shadow-[0_20px_50px_-18px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg sm:rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-indigo-200">
            <PollIcon className="w-3.5 h-3.5" />
          </span>
          <p className="text-white font-semibold text-sm tracking-tight">
            {hasVoted ? 'Your guess is in' : 'Cast your guess'}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/65 tabular-nums">
          {total === 0 ? 'Be first' : `${total} ${total === 1 ? 'vote' : 'votes'}`}
        </span>
      </div>

      <div className={`grid gap-2 sm:gap-2.5 ${options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map(opt => {
          const isSelected = myVote === opt.id;
          const count = votes?.[opt.id] || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={submitting}
              aria-pressed={isSelected}
              onClick={() => onVote?.(opt.id)}
              className={`relative rounded-2xl border px-2.5 py-2.5 sm:px-3 sm:py-3.5 text-center transition-all group disabled:opacity-60 ${
                isSelected
                  ? opt.active
                  : 'border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/[0.09] hover:border-white/25'
              }`}
            >
              {isSelected && (
                <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-white text-slate-900 flex items-center justify-center">
                  <CheckIcon className="w-2.5 h-2.5" />
                </span>
              )}
              <span
                className={`mx-auto mb-1.5 sm:mb-2 w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-transform group-hover:scale-105 ${opt.iconBg}`}
              >
                <GenderEmblemIcon gender={opt.id} className="w-4 h-4 sm:w-5 sm:h-5" />
              </span>
              <span className="block text-xs sm:text-sm font-semibold leading-tight">{opt.label}</span>
              {total > 0 && (
                <span className="block text-[11px] font-semibold text-white/70 mt-0.5 tabular-nums">{pct}%</span>
              )}
              {(() => {
                const voterNames = Array.isArray(votes?.voters?.[opt.id]) ? votes.voters[opt.id] : [];
                const anonCount = Math.max(0, count - voterNames.length);
                if (voterNames.length === 0 && !(Boolean(votes?.voters) && anonCount > 0)) return null;
                return (
                  <span className="mt-1.5 flex flex-wrap items-center justify-center gap-1">
                    {voterNames.slice(0, 3).map((name, idx) => (
                      <span
                        key={`${name}-${idx}`}
                        className="rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/85 truncate max-w-[82px]"
                      >
                        {name}
                      </span>
                    ))}
                    {voterNames.length > 3 && (
                      <span className="text-[10px] text-white/55">+{voterNames.length - 3}</span>
                    )}
                    {anonCount > 0 && (
                      <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-white/60 tabular-nums">
                        {anonCount} anon
                      </span>
                    )}
                  </span>
                );
              })()}
            </button>
          );
        })}
      </div>

      {total > 0 && (
        <div className="mt-3">
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden flex gap-0.5">
            {options.map(opt => {
              const count = votes?.[opt.id] || 0;
              if (!count) return null;
              const width = `${(count / total) * 100}%`;
              return (
                <div
                  key={opt.id}
                  className={`${opt.bar} rounded-full transition-all duration-500`}
                  style={{ width }}
                />
              );
            })}
          </div>
          {hasVoted ? (
            <p className="inline-flex items-center justify-center gap-1.5 w-full text-[11px] text-emerald-300/85 mt-2 text-center">
              <ShieldCheckIcon className="w-3 h-3 shrink-0" />
              <span>One vote per device · Tap to switch before reveal</span>
            </p>
          ) : (
            <p className="text-[11px] text-white/45 mt-2 text-center">
              One vote per device · Switch anytime before reveal
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-300 mt-2.5 text-center">
          {error}
        </p>
      )}
    </div>
  );
};

export default TeamVoteWidget;
