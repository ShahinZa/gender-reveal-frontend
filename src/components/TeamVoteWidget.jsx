import React from 'react';

const getVoteOptions = babyCount => {
  if (babyCount >= 2) {
    return [
      { id: 'boy', label: babyCount === 2 ? 'Twin Boys' : 'All Boys', emoji: '💙', bar: 'bg-blue-500', active: 'border-blue-400 bg-blue-500/25 text-blue-100' },
      { id: 'mixed', label: 'Boy & Girl', emoji: '💜', bar: 'bg-purple-500', active: 'border-purple-400 bg-purple-500/25 text-purple-100' },
      { id: 'girl', label: babyCount === 2 ? 'Twin Girls' : 'All Girls', emoji: '💗', bar: 'bg-pink-500', active: 'border-pink-400 bg-pink-500/25 text-pink-100' },
    ];
  }
  return [
    { id: 'boy', label: 'Team Boy', emoji: '💙', bar: 'bg-blue-500', active: 'border-blue-400 bg-blue-500/25 text-blue-100' },
    { id: 'girl', label: 'Team Girl', emoji: '💗', bar: 'bg-pink-500', active: 'border-pink-400 bg-pink-500/25 text-pink-100' },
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

  return (
    <div className="w-full max-w-md mx-auto rounded-2xl bg-white/[0.07] border border-white/15 p-4 sm:p-5 text-left backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-white font-semibold text-sm">Cast your guess</p>
        <span className="text-xs text-white/55 tabular-nums">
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
              disabled={submitting}
              aria-pressed={isSelected}
              onClick={() => onVote?.(opt.id)}
              className={`rounded-xl border px-3 py-3 text-center transition-all disabled:opacity-60 ${
                isSelected
                  ? opt.active
                  : 'border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/10 hover:border-white/30'
              }`}
            >
              <span className="block text-xl mb-1" aria-hidden="true">{opt.emoji}</span>
              <span className="block text-xs sm:text-sm font-semibold leading-tight">{opt.label}</span>
              {total > 0 && (
                <span className="block text-[11px] text-white/65 mt-1 tabular-nums">{pct}%</span>
              )}
            </button>
          );
        })}
      </div>

      {total > 0 && (
        <div className="mt-3.5">
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
            {options.map(opt => {
              const count = votes?.[opt.id] || 0;
              if (!count) return null;
              const width = `${(count / total) * 100}%`;
              return (
                <div
                  key={opt.id}
                  className={`${opt.bar} transition-all duration-500`}
                  style={{ width }}
                />
              );
            })}
          </div>
          {myVote && (
            <p className="text-[11px] text-white/55 mt-2 text-center">
              Your guess is locked in — tap another team to switch before the reveal.
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-300 mt-2 text-center">
          {error}
        </p>
      )}
    </div>
  );
};

export default TeamVoteWidget;
