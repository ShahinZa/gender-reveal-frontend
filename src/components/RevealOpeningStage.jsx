import React from 'react';
import { motion } from 'framer-motion';
import { SparklesIcon, HeartSolidIcon } from './Icons';

/**
 * RevealOpeningStage
 * Renders the dramatic 1.2s opening reveal transition in one of four styles:
 * - 'balloons': rising colorful balloons & radiant glow burst
 * - 'pop': giant mystery balloon swells, shakes, and pops in a flash
 * - 'envelope': wax-sealed luxury envelope opens with a beam of light
 * - 'fireworks': midnight skyrocket fireworks bursting in the theme palette
 */
const RevealOpeningStage = ({
  style = 'balloons',
  outcome = 'boy',
  colors = ['#60a5fa', '#3b82f6', '#2563eb', '#93c5fd', '#1d4ed8'],
  openingBg = 'from-blue-500 via-blue-600 to-blue-900',
  balloonPositions = [],
  particlePositions = [],
  badge = null,
}) => {
  const isBoy = outcome === 'boy';
  const isGirl = outcome === 'girl';
  const dotColor = isBoy ? 'bg-blue-200' : isGirl ? 'bg-pink-200' : 'bg-purple-200';
  const ringBorder = isBoy ? 'border-blue-200/40' : isGirl ? 'border-pink-200/40' : 'border-purple-200/40';
  const radialGlow = isBoy
    ? 'radial-gradient(circle, rgba(147,197,253,0.65) 0%, rgba(59,130,246,0.22) 48%, transparent 72%)'
    : isGirl
      ? 'radial-gradient(circle, rgba(249,168,212,0.65) 0%, rgba(236,72,153,0.22) 48%, transparent 72%)'
      : 'radial-gradient(circle, rgba(216,180,254,0.65) 0%, rgba(168,85,247,0.22) 48%, transparent 72%)';

  if (style === 'pop') {
    const shards = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const dist = 150 + (i % 3) * 75;
      return {
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        rotate: (i * 45) % 360,
        color: colors[i % colors.length],
        size: 12 + (i % 3) * 6,
      };
    });

    return (
      <div className="min-h-viewport w-full fixed inset-0 overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        {badge}
        {/* Shockwave rings */}
        <motion.div
          className={`absolute w-40 h-40 rounded-full border-4 ${ringBorder}`}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 0.2, 4.8], opacity: [0, 0, 0.9, 0] }}
          transition={{ duration: 1.15, times: [0, 0.45, 0.72, 1], ease: 'easeOut' }}
        />
        <motion.div
          className="absolute w-96 h-96 rounded-full pointer-events-none"
          style={{ background: radialGlow, willChange: 'transform, opacity' }}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 0.8, 3.2], opacity: [0, 0.3, 0.9] }}
          transition={{ duration: 1.1, times: [0, 0.45, 1], ease: 'easeOut' }}
        />

        {/* Giant Mystery Balloon that swells then pops */}
        <motion.div
          initial={{ scale: 0.7, rotate: 0, opacity: 1 }}
          animate={{
            scale: [0.75, 1.05, 1.25, 1.42, 0],
            rotate: [0, -4, 5, -6, 0],
            opacity: [1, 1, 1, 1, 0],
          }}
          transition={{ duration: 0.75, times: [0, 0.25, 0.55, 0.82, 1], ease: 'easeInOut' }}
          className="relative z-10"
        >
          <svg width="210" height="275" viewBox="0 0 140 185" aria-hidden="true">
            <defs>
              <radialGradient id="mystery-pop-grad" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
                <stop offset="35%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#020617" />
              </radialGradient>
            </defs>
            <ellipse cx="70" cy="68" rx="58" ry="64" fill="url(#mystery-pop-grad)" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <ellipse cx="48" cy="46" rx="14" ry="20" fill="white" opacity="0.16" />
            <text x="70" y="84" textAnchor="middle" fill="#f8fafc" fontSize="54" fontWeight="800" fontFamily="Plus Jakarta Sans, sans-serif">?</text>
            <path d="M64,132 Q70,140 76,132 Z" fill="#0f172a" />
            <path d="M70,138 Q76,154 66,168 Q60,178 70,185" stroke="rgba(255,255,255,0.45)" strokeWidth="2" fill="none" />
          </svg>
        </motion.div>

        {/* Bursting shards */}
        {shards.map((s, idx) => (
          <motion.div
            key={idx}
            className="absolute rounded-full z-20"
            style={{ width: s.size, height: s.size * 0.65, backgroundColor: s.color }}
            initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
            animate={{
              x: [0, 0, s.x],
              y: [0, 0, s.y],
              scale: [0, 0, 1.3, 0.7],
              opacity: [0, 0, 1, 0],
              rotate: [0, 0, s.rotate],
            }}
            transition={{ duration: 1.15, times: [0, 0.52, 0.75, 1], ease: 'easeOut' }}
          />
        ))}
      </div>
    );
  }

  if (style === 'envelope') {
    const primaryHex = colors[1] || colors[0];
    const secondaryHex = colors[0];
    return (
      <div className={`min-h-viewport w-full fixed inset-0 overflow-hidden bg-gradient-to-b ${openingBg} flex items-center justify-center`}>
        {badge}
        {/* Radiant backlight */}
        <motion.div
          className="absolute w-[28rem] h-[28rem] rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.16) 48%, transparent 72%)',
            willChange: 'transform, opacity',
          }}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: [0.3, 2.6], opacity: [0.1, 0.85] }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />

        {/* Luxury Envelope */}
        <motion.div
          className="relative z-10 w-72 sm:w-80 h-48 sm:h-56"
          initial={{ scale: 0.8, y: 30, opacity: 0 }}
          animate={{ scale: [0.85, 1.04, 1], y: [30, 0, 0], opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          {/* Rising glowing reveal card */}
          <motion.div
            className="absolute inset-x-4 top-4 bottom-6 rounded-2xl shadow-2xl flex flex-col items-center justify-center border-2 border-white/60"
            style={{ background: `linear-gradient(135deg, ${secondaryHex}, ${primaryHex})` }}
            initial={{ y: 20, opacity: 0.8, scale: 0.92 }}
            animate={{ y: [20, 20, -95], opacity: [0.8, 1, 1], scale: [0.92, 0.95, 1.08] }}
            transition={{ duration: 1.15, times: [0, 0.35, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="text-white/90 text-xs font-semibold uppercase tracking-[0.2em]">The secret is out</span>
            <SparklesIcon className="w-9 h-9 text-white mt-2" />
          </motion.div>

          {/* Envelope front pocket */}
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-50 via-white to-amber-100 border border-amber-200/80 shadow-2xl overflow-hidden">
            <svg viewBox="0 0 320 220" className="w-full h-full" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="0,0 160,120 0,220" fill="#fef3c7" opacity="0.65" />
              <polygon points="320,0 160,120 320,220" fill="#fde68a" opacity="0.55" />
              <polygon points="0,220 160,108 320,220" fill="#ffffff" />
            </svg>
          </div>

          {/* Opening top flap */}
          <motion.div
            className="absolute inset-x-0 top-0 h-28 origin-top"
            style={{ transformStyle: 'preserve-3d' }}
            initial={{ rotateX: 0 }}
            animate={{ rotateX: [0, -165] }}
            transition={{ duration: 0.55, delay: 0.15, ease: 'easeInOut' }}
          >
            <svg viewBox="0 0 320 120" className="w-full h-full drop-shadow-md" preserveAspectRatio="none" aria-hidden="true">
              <polygon points="0,0 320,0 160,115" fill="#fffbeb" stroke="#fde68a" strokeWidth="2" />
            </svg>
          </motion.div>

          {/* Wax seal popping off */}
          <motion.div
            className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg flex items-center justify-center text-white border-2 border-amber-200"
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: [1, 1.35, 0], opacity: [1, 1, 0] }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <HeartSolidIcon className="w-5 h-5" />
          </motion.div>
        </motion.div>
      </div>
    );
  }

  if (style === 'fireworks') {
    const bursts = [
      { left: '22%', top: '28%', delay: 0.05, scale: 1.0, color: colors[0] },
      { left: '76%', top: '24%', delay: 0.18, scale: 1.15, color: colors[1] },
      { left: '50%', top: '42%', delay: 0.28, scale: 1.45, color: colors[2] || colors[0] },
      { left: '30%', top: '62%', delay: 0.42, scale: 0.95, color: colors[3] || colors[1] },
      { left: '72%', top: '58%', delay: 0.5, scale: 1.1, color: colors[4] || colors[0] },
    ];
    const rays = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

    return (
      <div className="min-h-viewport w-full fixed inset-0 overflow-hidden bg-gradient-to-b from-[#070b18] via-[#0f172a] to-[#111827]">
        {badge}
        <motion.div
          className={`absolute inset-0 bg-gradient-to-b ${openingBg}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.25, 0.75] }}
          transition={{ duration: 1.15, ease: 'easeIn' }}
        />

        {bursts.map((b, bi) => (
          <div
            key={bi}
            className="absolute"
            style={{ left: b.left, top: b.top }}
          >
            {/* Flash core */}
            <motion.div
              className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full pointer-events-none"
              style={{
                background: `radial-gradient(circle, ${b.color} 0%, transparent 70%)`,
                willChange: 'transform, opacity',
              }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 2.2 * b.scale, 0], opacity: [0, 1, 0] }}
              transition={{ duration: 0.7, delay: b.delay, ease: 'easeOut' }}
            />
            {/* Expanding ring */}
            <motion.div
              className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-2"
              style={{ borderColor: b.color }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 2.2 * b.scale], opacity: [0.9, 0] }}
              transition={{ duration: 0.85, delay: b.delay, ease: 'easeOut' }}
            />
            {/* Spark rays */}
            {rays.map((angle, ri) => (
              <motion.div
                key={ri}
                className="absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2"
                style={{ backgroundColor: ri % 2 === 0 ? '#ffffff' : b.color }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: Math.cos(angle) * 95 * b.scale,
                  y: Math.sin(angle) * 95 * b.scale,
                  scale: [0, 1.3, 0.3],
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: 0.85, delay: b.delay, ease: 'easeOut' }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  // Default: 'balloons'
  return (
    <div className={`min-h-viewport w-full fixed inset-0 overflow-hidden bg-gradient-to-b ${openingBg}`}>
      {badge}

      {/* Ambient particles */}
      <div className="absolute inset-0 overflow-hidden">
        {particlePositions.map((pos, i) => (
          <motion.div
            key={`particle-${i}`}
            className={`absolute w-2 h-2 rounded-full ${dotColor}`}
            style={{ left: pos.left, top: pos.top }}
            animate={{ opacity: [0.2, 0.8, 0.2], scale: [1, 1.5, 1] }}
            transition={{ duration: pos.duration, repeat: Infinity, delay: pos.delay }}
          />
        ))}
      </div>

      {/* Flying balloons */}
      {balloonPositions.map((pos, i) => {
        const fillHex = colors[pos.colorIndex % colors.length];
        return (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: pos.left,
              bottom: `-${pos.size * 1.5}px`,
              zIndex: Math.floor(pos.size / 20),
            }}
            initial={{ y: 0, opacity: 0, scale: 0.5 }}
            animate={{ y: '-120vh', opacity: [0, 1, 1, 1, 0.8], scale: 1 }}
            transition={{
              duration: pos.speed,
              delay: pos.delay,
              ease: [0.25, 0.46, 0.45, 0.94],
              opacity: { duration: pos.speed, times: [0, 0.1, 0.5, 0.9, 1] },
              scale: { duration: 0.3, delay: pos.delay },
            }}
          >
            <motion.div
              animate={{
                x: [0, pos.wobble, -pos.wobble, pos.wobble * 0.5, 0],
                rotate: [0, pos.rotate, -pos.rotate, pos.rotate * 0.5, 0],
              }}
              transition={{ duration: pos.speed, delay: pos.delay, ease: 'easeInOut' }}
              style={{ transformOrigin: 'center bottom' }}
            >
              <svg width={pos.size} height={pos.size * 1.4} viewBox="0 0 80 110" className="sm:drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]" aria-hidden="true">
                <defs>
                  <radialGradient id={`stage-grad-${i}`} cx="35%" cy="30%" r="60%">
                    <stop offset="0%" stopColor="white" stopOpacity="0.6" />
                    <stop offset="40%" stopColor={fillHex} stopOpacity="1" />
                    <stop offset="100%" stopColor={fillHex} stopOpacity="0.9" />
                  </radialGradient>
                  <linearGradient id={`stage-shine-${i}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="white" stopOpacity="0.5" />
                    <stop offset="50%" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <ellipse cx="40" cy="38" rx="34" ry="38" fill={`url(#stage-grad-${i})`} />
                <ellipse cx="28" cy="26" rx="12" ry="16" fill={`url(#stage-shine-${i})`} />
                <ellipse cx="24" cy="22" rx="4" ry="5" fill="white" opacity="0.7" />
                <path d="M36,74 Q40,78 44,74 L42,76 Q40,80 38,76 Z" fill={fillHex} />
                <path d="M40,78 Q44,88 38,98 Q34,108 40,118" stroke={fillHex} strokeWidth="1.5" fill="none" opacity="0.6" />
              </svg>
            </motion.div>
          </motion.div>
        );
      })}

      {/* Center glow burst & rings */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] rounded-full pointer-events-none"
        style={{ background: radialGlow, willChange: 'transform, opacity' }}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 2.5, 2], opacity: [0, 0.8, 0.6] }}
        transition={{ duration: 1, ease: 'easeOut' }}
      />
      <motion.div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border-4 ${ringBorder}`}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 3], opacity: [0.8, 0] }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
      />
    </div>
  );
};

export default RevealOpeningStage;
