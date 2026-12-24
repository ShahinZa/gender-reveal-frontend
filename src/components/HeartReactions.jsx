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
      y: -340,
      x: heart.drift,
      scale: heart.scale * 1.15,
      rotate: heart.rotation + (heart.drift > 0 ? 12 : -12),
    }}
    transition={{
      duration: 2.2,
      ease: [0.22, 1, 0.36, 1],
      opacity: { times: [0, 0.08, 0.65, 0.88, 1] },
    }}
    className="absolute bottom-24 pointer-events-none flex flex-col items-center gap-1"
    style={{
      left: `${heart.x}%`,
      filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.28))',
    }}
  >
    <svg className="w-8 h-8" style={{ color: heart.color }} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
    {heart.name && (
      <span className="rounded-full bg-slate-950/75 border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur-md whitespace-nowrap max-w-[140px] truncate shadow-md">
        {heart.name}
      </span>
    )}
  </motion.div>
);

const FloatingHeartsContainer = ({ hearts }) => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
    <AnimatePresence>
      {hearts.map(heart => (
        <FloatingHeart key={heart.id} heart={heart} />
      ))}
    </AnimatePresence>
  </div>
);

const HeartButton = ({ onPress }) => {
  const [isPressed, setIsPressed] = useState(false);
  const [ripples, setRipples] = useState([]);

  const handleClick = useCallback(() => {
    const sent = onPress();
    if (sent !== false) {
      setIsPressed(true);
      setTimeout(() => setIsPressed(false), 150);

      const rippleId = Date.now() + Math.random();
      setRipples(prev => [...prev, rippleId]);
      setTimeout(() => {
        setRipples(prev => prev.filter(id => id !== rippleId));
      }, 650);
    }
  }, [onPress]);

  return (
    <div
      className="fixed right-5 sm:right-8 z-40 flex flex-col items-center"
      style={{ bottom: 'max(1.5rem, calc(env(safe-area-inset-bottom) + 0.75rem))' }}
    >
      <div className="relative">
        <AnimatePresence>
          {ripples.map(id => (
            <motion.div
              key={id}
              initial={{ scale: 0.95, opacity: 0.55 }}
              animate={{ scale: 2.4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="absolute inset-0 rounded-full bg-rose-400/35 pointer-events-none"
            />
          ))}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={handleClick}
          animate={{ scale: isPressed ? 0.88 : 1 }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 420, damping: 18 }}
          className="relative w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white/[0.13] hover:bg-white/[0.18] backdrop-blur-xl border border-white/25 flex items-center justify-center shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55)] overflow-hidden group"
          style={{ width: '3.25rem', height: '3.25rem' }}
          aria-label="Send heart reaction"
        >
          <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/30 via-pink-500/15 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-300" />

          <motion.svg
            animate={{ scale: isPressed ? 1.28 : 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 15 }}
            className="w-6 h-6 sm:w-7 sm:h-7 text-rose-400 group-hover:text-rose-300 transition-colors relative z-10 drop-shadow"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </motion.svg>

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
                    transition={{ duration: 0.42 }}
                    className="absolute text-rose-300 pointer-events-none"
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

      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="mt-1 text-[10px] font-medium tracking-wide text-white/40 whitespace-nowrap select-none"
      >
        React
      </motion.span>
    </div>
  );
};

const HeartReactions = ({ hearts, onSendHeart, enabled = true }) => {
  if (!enabled) return null;

  return (
    <>
      <FloatingHeartsContainer hearts={hearts} />
      <HeartButton onPress={onSendHeart} />
    </>
  );
};

export default HeartReactions;
