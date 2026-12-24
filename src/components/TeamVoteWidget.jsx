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
  error = '',
}) => {
  const options = getVoteOptions(babyCount);
  const total = votes?.total || 0;
  const hasVoted = Boolean(myVote);

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl bg-white/[0.06] border border-white/15 p-4 sm:p-5 text-left backdrop-blur-xl shadow-[0_20px_50px_-18px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-indigo-200">
            <PollIcon className="w-3.5 h-3.5" />
          </span>
          <p className="text-white font-semibold text-sm tracking-tight">
            {hasVoted ? 'Your guess is locked in' : 'Cast your guess'}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-white/[0.08] border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/65 tabular-nums">
          {total === 0 ? 'Be the first to vote' : `${total} ${total === 1 ? 'vote' : 'votes'}`}
        </span>
      </div>

      <div className={`grid gap-2.5 ${options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map(opt => {
          const isSelected = myVote === opt.id;
          const count = votes?.[opt.id] || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <button
              key={opt.id}
              type="button"
              disabled={submitting || hasVoted}
              aria-pressed={isSelected}
              onClick={() => !hasVoted && onVote?.(opt.id)}
              className={`relative rounded-2xl border px-3 py-3.5 text-center transition-all group ${
                isSelected
                  ? opt.active
                  : hasVoted
                    ? 'border-white/10 bg-white/[0.02] text-white/45 cursor-default'
                    : 'border-white/12 bg-white/[0.04] text-white/85 hover:bg-white/[0.09] hover:border-white/25 disabled:opacity-60'
              }`}
            >
              {isSelected && (
                <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-white text-slate-900 flex items-center justify-center">
                  <CheckIcon className="w-2.5 h-2.5" />
                </span>
              )}
              <span
                className={`mx-auto mb-2 w-10 h-10 rounded-xl border flex items-center justify-center transition-transform ${
                  !hasVoted ? 'group-hover:scale-105' : ''
                } ${opt.iconBg}`}
              >
                <GenderEmblemIcon gender={opt.id} className="w-5 h-5" />
              </span>
              <span className="block text-xs sm:text-sm font-semibold leading-tight">{opt.label}</span>
              {total > 0 && (
                <span className="block text-[11px] font-semibold text-white/70 mt-1 tabular-nums">{pct}%</span>
              )}
            </button>
          );
        })}
      </div>

      {total > 0 && (
        <div className="mt-4">
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex p-0.5 gap-0.5">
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
            <p className="inline-flex items-center justify-center gap-1.5 w-full text-[11px] text-emerald-300/90 mt-2.5">
              <ShieldCheckIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Vote recorded. One vote per device to keep results fair.</span>
            </p>
          ) : (
            <p className="text-[11px] text-white/45 mt-2.5 text-center">
              One vote per device · Choose carefully before the reveal!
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
