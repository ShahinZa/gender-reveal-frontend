import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  FourPointStar,
  HeartSolidIcon,
  RevealHeroMedallion,
  SparklesIcon,
  DownloadIcon,
  CheckCircleIcon,
  ReplayIcon,
  TrophyIcon,
  CloseIcon,
} from './Icons';

/**
 * Google-level editorial Reveal Celebration Stage shared by both
 * RevealPage (live & preview) and Home DemoOverlay.
 */
export default function CelebrationStage({
  outcome = 'boy', // 'boy' | 'girl' | 'mixed'
  genderList = ['boy'],
  eyebrow = "It's a",
  headline = 'BOY!',
  customMessage = 'Congratulations!',
  eventTitle = '',
  boyIconKey = 'boy',
  girlIconKey = 'girl',
  bgClass = 'from-blue-900 via-blue-800 to-cyan-900',
  glowClass = 'bg-blue-400/30',
  badge = null,
  reactions = null,
  liveBadge = null,
  pollResult = null, // { winningPct, totalVotes, guessedRight }
  onMoreConfetti,
  onSaveKeepsake,
  savingCard = false,
  cardSaved = false,
  cardNotice = '',
  onReplay,
  onClose,
  showViralFooter = false,
}) {
  const isBoy = outcome === 'boy';
  const isGirl = outcome === 'girl';
  const list = Array.isArray(genderList) && genderList.length ? genderList : [isGirl ? 'girl' : 'boy'];
  const medallionSize = list.length === 1 ? 'lg' : list.length === 2 ? 'md' : 'sm';

  const pillTone = isBoy
    ? 'bg-sky-400/15 border-sky-200/30 text-sky-100'
    : isGirl
      ? 'bg-pink-400/15 border-pink-200/30 text-pink-100'
      : 'bg-purple-400/15 border-purple-200/30 text-purple-100';

  const headlineGrad = isBoy
    ? 'from-white via-sky-50 to-sky-200'
    : isGirl
      ? 'from-white via-pink-50 to-rose-200'
      : 'from-sky-100 via-white to-pink-200';

  const ornamentColors = isBoy
    ? ['text-sky-300', 'text-amber-200', 'text-cyan-200', 'text-amber-200', 'text-sky-300']
    : isGirl
      ? ['text-pink-300', 'text-amber-200', 'text-rose-200', 'text-amber-200', 'text-pink-300']
      : ['text-sky-300', 'text-amber-200', 'text-purple-200', 'text-amber-200', 'text-pink-300'];

  return (
    <div
      className={`min-h-viewport reveal-stage relative overflow-hidden flex flex-col items-center justify-start sm:justify-center px-4 pt-10 pb-28 sm:py-20 bg-gradient-to-br ${bgClass}`}
    >
      {badge}
      {reactions}

      {/* Layered atmospheric aurora backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className={`absolute -top-24 -left-16 w-[420px] h-[420px] ${glowClass} rounded-full blur-[100px] opacity-80 animate-pulse`}
        />
        <div
          className={`absolute -bottom-28 -right-16 w-[480px] h-[480px] ${glowClass} rounded-full blur-[110px] opacity-75 animate-pulse`}
          style={{ animationDelay: '0.8s' }}
        />
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 50% 38%, rgba(255,255,255,0.22), transparent 52%)',
          }}
        />
        {/* Delicate floating vector sparkles */}
        <FourPointStar className="w-4 h-4 text-white/30 absolute top-[18%] left-[14%] animate-pulse" />
        <FourPointStar className="w-3 h-3 text-white/25 absolute top-[26%] right-[16%] animate-pulse" />
        <FourPointStar className="w-3.5 h-3.5 text-white/25 absolute bottom-[24%] left-[18%] animate-pulse" />
        <FourPointStar className="w-4 h-4 text-white/30 absolute bottom-[20%] right-[14%] animate-pulse" />
      </div>

      {/* Main Centered Editorial Glass Showcase */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-xl text-center"
      >
        <div className="rounded-[32px] bg-white/[0.08] backdrop-blur-2xl border border-white/20 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.55)] px-6 py-9 sm:px-10 sm:py-12">
          {/* Optional Party Title Pill */}
          {eventTitle && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/90">
                <SparklesIcon className="w-3.5 h-3.5 text-amber-200" />
                {eventTitle}
              </span>
            </motion.div>
          )}

          {/* Eyebrow */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 }}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-sm sm:text-base font-semibold tracking-wide mb-7 ${pillTone}`}
          >
            {eyebrow}
          </motion.p>

          {/* Bespoke Vector Medallion(s) */}
          <div
            className={`flex items-center justify-center flex-wrap mb-7 ${
              list.length > 1 ? 'gap-4 sm:gap-6' : ''
            }`}
          >
            {list.map((g, idx) => (
              <motion.div
                key={idx}
                initial={{ scale: 0.4, opacity: 0, rotate: -6 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 240,
                  damping: 18,
                  delay: 0.1 + idx * 0.12,
                }}
              >
                <RevealHeroMedallion
                  gender={g}
                  iconKey={g === 'boy' ? boyIconKey : girlIconKey}
                  size={medallionSize}
                />
              </motion.div>
            ))}
          </div>

          {/* Sculptural Display Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.45 }}
            className={`${
              headline.length > 10
                ? 'text-4xl sm:text-6xl'
                : 'text-6xl sm:text-7xl md:text-8xl'
            } font-display font-extrabold tracking-tight leading-none mb-5 bg-gradient-to-b ${headlineGrad} bg-clip-text text-transparent drop-shadow-[0_6px_28px_rgba(0,0,0,0.3)]`}
          >
            {headline}
          </motion.h1>

          {/* Sleek Vector Heart & Star Ornament Divider */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.26 }}
            className="flex items-center justify-center gap-3.5 mb-6"
            aria-hidden="true"
          >
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-white/30" />
            {ornamentColors.map((colorClass, i) =>
              i % 2 === 0 ? (
                <HeartSolidIcon key={i} className={`w-4 h-4 sm:w-5 sm:h-5 ${colorClass} drop-shadow`} />
              ) : (
                <FourPointStar key={i} className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${colorClass} drop-shadow`} />
              )
            )}
            <span className="h-px w-10 bg-gradient-to-l from-transparent to-white/30" />
          </motion.div>

          {/* Celebration Message */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.34 }}
            className="text-3xl sm:text-4xl font-script text-white/95 mb-7"
          >
            {customMessage || 'Congratulations!'}
          </motion.p>

          {/* Poll Winner Celebration Banner */}
          {pollResult && pollResult.winningPct !== null && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-slate-950/30 border border-white/15 px-4 py-2.5 mb-7 text-xs sm:text-sm text-white/90"
            >
              {pollResult.guessedRight && (
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                  <TrophyIcon className="w-4 h-4" />
                  You called it!
                </span>
              )}
              <span>
                <strong>{pollResult.winningPct}%</strong> of guests guessed right ({pollResult.totalVotes}{' '}
                {pollResult.totalVotes === 1 ? 'vote' : 'votes'})
              </span>
            </motion.div>
          )}

          {/* Action Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.44 }}
            className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3"
          >
            {onSaveKeepsake && (
              <button
                type="button"
                disabled={savingCard}
                onClick={onSaveKeepsake}
                className={`group inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full font-semibold text-sm sm:text-base shadow-lg transition-all hover:scale-[1.03] active:scale-[0.98] disabled:opacity-65 disabled:cursor-wait ${
                  cardSaved
                    ? 'bg-emerald-400 text-emerald-950 shadow-emerald-500/25'
                    : 'bg-white text-slate-900 hover:bg-slate-50 shadow-black/20'
                }`}
              >
                {savingCard ? (
                  <>
                    <span className="w-4 h-4 border-2 border-slate-900/25 border-t-slate-900 rounded-full animate-spin" />
                    <span>Creating card…</span>
                  </>
                ) : cardSaved ? (
                  <>
                    <CheckCircleIcon className="w-4 h-4" />
                    <span>Keepsake Saved</span>
                  </>
                ) : (
                  <>
                    <DownloadIcon className="w-4 h-4 text-indigo-600 group-hover:translate-y-0.5 transition-transform" />
                    <span>Save Keepsake Card</span>
                  </>
                )}
              </button>
            )}

            {onMoreConfetti && (
              <button
                type="button"
                onClick={onMoreConfetti}
                className={`inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full font-semibold text-sm sm:text-base transition-all hover:scale-[1.03] active:scale-[0.98] ${
                  !onSaveKeepsake
                    ? 'bg-white text-slate-900 hover:bg-slate-50 shadow-lg shadow-black/20'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm'
                }`}
              >
                <SparklesIcon className={`w-4 h-4 ${!onSaveKeepsake ? 'text-indigo-600' : 'text-amber-200'}`} />
                <span>More Confetti!</span>
              </button>
            )}

            {onReplay && (
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full font-semibold text-sm sm:text-base bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-sm transition-all"
              >
                <ReplayIcon className="w-4 h-4" />
                <span>Replay</span>
              </button>
            )}

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full font-semibold text-sm sm:text-base bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-sm transition-all"
              >
                <CloseIcon className="w-4 h-4" />
                <span>Close Demo</span>
              </button>
            )}
          </motion.div>

          {cardNotice && (
            <p role="status" className="text-xs font-medium text-white/85 mt-3.5">
              {cardNotice}
            </p>
          )}
        </div>

        {/* Organic Viral Footer CTA for Guests */}
        {showViralFooter && (
          <div className="mt-8">
            <Link
              to="/"
              className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 rounded-full bg-slate-950/35 hover:bg-slate-950/50 border border-white/15 px-4 py-2 text-xs text-white/80 hover:text-white backdrop-blur-md transition-colors text-center"
            >
              <span>Hosted free on <strong className="text-white">babyreveal.party</strong></span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Create your own reveal →</span>
            </Link>
          </div>
        )}
      </motion.div>

      {liveBadge}
    </div>
  );
}
