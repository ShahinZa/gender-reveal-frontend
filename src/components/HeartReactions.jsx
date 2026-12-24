import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * HeartReactions Component
 * Google Meet / YouTube Live inspired floating heart reactions with optional sender name tags.
 */

const FloatingHeart = ({ heart }) => (
  <motion.div
    initial={{
      opacity: 0,
      y: 12,
      x: 0,
      scale: heart.scale * 0.65,
      rotate: heart.rotation,
    }}
    animate={{
      opacity: [0, 1, 1, 0.85, 0],
      y: -320,
      x: heart.drift,
      scale: heart.scale * 1.12,
      rotate: heart.rotation + (heart.drift > 0 ? 12 : -12),
    }}
    transition={{
      duration: 2.1,
      ease: [0.22, 1, 0.36, 1],
      opacity: { times: [0, 0.08, 0.65, 0.88, 1] },
    }}
    className="absolute bottom-20 -translate-x-1/2 pointer-events-none"
    style={{
      left: `${heart.x}%`,
      willChange: 'transform, opacity',
    }}
  >
    <svg className="w-8 h-8" style={{ color: heart.color }} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  </motion.div>
);

const FloatingHeartsContainer = ({ hearts }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden z-[60]">
    <AnimatePresence>
      {hearts.map(heart => (
        <FloatingHeart key={heart.id} heart={heart} />
      ))}
    </AnimatePresence>
  </div>
);

/**
 * Google Meet style calm stationary reaction feed:
 * Names sit still above the React pill with a live combo counter (e.g. "♥ Mohi ×4")
 * so everyone can easily read who is cheering without chasing moving text.
 */
const LiveReactorFeed = ({ reactors = [] }) => {
  if (!reactors.length) return null;
  return (
    <div
      aria-live="polite"
      aria-label="Recent heart reactions"
      className="fixed right-4 sm:right-8 z-50 pointer-events-none flex flex-col items-end gap-1.5"
      style={{ bottom: 'max(4.5rem, calc(env(safe-area-inset-bottom) + 4rem))' }}
    >
      <AnimatePresence initial={false}>
        {reactors.map(item => (
          <motion.div
            key={item.key}
            layout
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.94 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2 rounded-full bg-slate-950/90 sm:backdrop-blur-md border border-white/25 pl-2.5 pr-3 py-1.5 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.65)] max-w-[210px]"
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: item.color }}
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span className="text-xs font-semibold text-white tracking-tight truncate">
              {item.name}
            </span>
            {item.count > 1 && (
              <motion.span
                key={item.count}
                initial={{ scale: 1.35 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                className="rounded-full bg-rose-500/25 border border-rose-400/40 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 tabular-nums leading-none shrink-0"
              >
                ×{item.count}
              </motion.span>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

const HeartButton = ({ onPress }) => {
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState([]);

  const handleClick = useCallback(() => {
    const sent = onPress();
    if (sent !== false) {
      setIsPressed(true);
      setTimeout(() => setIsPressed(false), 140);

      const rippleId = Date.now() + Math.random();
      setRipples(prev => [...prev, rippleId]);
      setTimeout(() => {
        setRipples(prev => prev.filter(id => id !== rippleId));
      }, 600);
    }
  }, [onPress]);

  return (
    <div
      className="fixed right-4 sm:right-8 z-50"
      style={{ bottom: 'max(1rem, calc(env(safe-area-inset-bottom) + 0.5rem))' }}
    >
      <div className="relative">
        <AnimatePresence>
          {ripples.map(id => (
            <motion.div
              key={id}
              initial={{ scale: 0.95, opacity: 0.5 }}
              animate={{ scale: 1.75, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full bg-rose-400/35 pointer-events-none"
            />
          ))}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={handleClick}
          animate={{ scale: isPressed ? 0.92 : 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 450, damping: 20 }}
          className="relative h-11 px-4 rounded-full bg-slate-950/75 hover:bg-slate-950/85 sm:bg-slate-950/60 sm:backdrop-blur-xl border border-white/25 inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.55)] text-white group select-none"
          aria-label="Send heart reaction"
        >
          <motion.svg
            animate={{ scale: isPressed ? 1.3 : 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 16 }}
            className="w-5 h-5 text-rose-400 group-hover:text-rose-300 transition-colors shrink-0"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </motion.svg>
          <span className="text-xs font-semibold tracking-wide text-white/95">React</span>

          <AnimatePresence>
            {isPressed && (
              <>
                {[0, 1, 2].map(i => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, opacity: 1, x: 0, y: 0 }}
                    animate={{
                      scale: 0.55,
                      opacity: 0,
                      x: (i - 1) * 18,
                      y: -28 - i * 8,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="absolute left-5 text-rose-300 pointer-events-none"
                  >
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </motion.div>
                ))}
              </>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
};

const HeartReactions = ({ hearts, reactors = [], onSendHeart, enabled = true }) => {
  if (!enabled) return null;

  return (
    <>
      <FloatingHeartsContainer hearts={hearts} />
      <LiveReactorFeed reactors={reactors} />
      <HeartButton onPress={onSendHeart} />
    </>
  );
};

export default HeartReactions;
