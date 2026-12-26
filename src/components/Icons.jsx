import React, { useId } from 'react';

const base = (className = 'w-5 h-5') => ({
  className,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  'aria-hidden': 'true',
});

export const CalendarIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="18" rx="3" />
    <path d="M16 2v4M8 2v4M3 10h18" />
    <circle cx="8.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="12" cy="14.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const ClockIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.2 2" />
  </svg>
);

export const LockIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <rect x="4" y="11" width="16" height="10" rx="2.5" />
    <path d="M8 11V7a4 4 0 118 0v4" />
  </svg>
);

export const ShieldLockIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M12 2.5l7.5 3.2v5.8c0 4.9-3.2 9.1-7.5 10.5-4.3-1.4-7.5-5.6-7.5-10.5V5.7L12 2.5z" />
    <rect x="9.25" y="11" width="5.5" height="4.5" rx="1" />
    <path d="M10.5 11V9.5a1.5 1.5 0 113 0V11" />
  </svg>
);

export const ShieldCheckIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M12 2.5l7.5 3.2v5.8c0 4.9-3.2 9.1-7.5 10.5-4.3-1.4-7.5-5.6-7.5-10.5V5.7L12 2.5z" />
    <path d="M9 12.2l2 2 4-4.2" />
  </svg>
);

export const EyeOffIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M10.73 5.08A10.4 10.4 0 0112 5c5.1 0 9.1 3.7 10 7a10.6 10.6 0 01-2.54 4.18M6.61 6.61A10.7 10.7 0 002 12c.9 3.3 4.9 7 10 7a10.4 10.4 0 004.39-.97M9.88 9.88a3 3 0 104.24 4.24M3 3l18 18" />
  </svg>
);

export const EyeIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const SparklesIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
    <path d="M5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16z" />
  </svg>
);

export const FourPointStar = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 1.5l2.55 7.95L22.5 12l-7.95 2.55L12 22.5l-2.55-7.95L1.5 12l7.95-2.55L12 1.5z" />
  </svg>
);

export const HeartSolidIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

export const GiftIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 01-2 2H7a2 2 0 01-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 010-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 010 5" />
  </svg>
);

export const PollIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <rect x="4" y="12" width="4" height="8" rx="1" />
    <rect x="10" y="6" width="4" height="14" rx="1" />
    <rect x="16" y="9" width="4" height="11" rx="1" />
  </svg>
);

export const BalloonIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M12 16c3.9 0 6.5-3.1 6.5-7a6.5 6.5 0 10-13 0c0 3.9 2.6 7 6.5 7z" />
    <path d="M10.5 16l1.5 2 1.5-2" />
    <path d="M12 18c.5 1.5-.8 2.5 0 4" />
    <path d="M9.5 6.5a3 3 0 00-1.5 2.5" />
  </svg>
);

export const BurstIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const EnvelopeIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <path d="M3.5 6.5L12 13l8.5-6.5" />
  </svg>
);

export const FireworksIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M12 2v4M12 14v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 10h4M18 10h4M4.9 15.1l2.8-2.8M16.3 7.7l2.8-2.8" />
    <circle cx="12" cy="10" r="1.5" fill="currentColor" stroke="none" />
    <path d="M12 22v-2" />
  </svg>
);

export const ImageCardIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M21 15.5l-4.5-4.5-6 6-2.5-2.5L3 19" />
  </svg>
);

export const DownloadIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M12 3v12m0 0l-4-4m4 4l4-4" />
    <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
  </svg>
);

export const ReplayIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export const LeafIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M19 4C11 4 5 9 5 17c0 1.2.2 2.2.5 3 8 0 13.5-5.5 13.5-16z" />
    <path d="M5 20c2.5-4 6-7 11-10" />
  </svg>
);

export const CoffeeIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M17 8h1.5a3 3 0 010 6H17" />
    <path d="M4 8h13v7a4 4 0 01-4 4H8a4 4 0 01-4-4V8z" />
    <path d="M7 4v1.5M10.5 3.5V5M14 4v1.5" />
  </svg>
);

export const TrophyIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M6 9H4a2 2 0 01-2-2V5h4M18 9h2a2 2 0 002-2V5h-4" />
    <path d="M6 4h12v5a6 6 0 01-12 0V4z" />
    <path d="M12 15v5M8 20h8" />
  </svg>
);

export const CheckIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M5 13l4 4L19 7" />
  </svg>
);

export const CheckCircleIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.2l2.3 2.3 4.7-4.7" />
  </svg>
);

export const CloseIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M6 18L18 6M6 6l12 12" />
  </svg>
);

export const AlertTriangleIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
    <path d="M12 9v4M12 17h.01" />
  </svg>
);

export const InfoCircleIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 16v-4M12 8h.01" />
  </svg>
);

export const BoltIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
  </svg>
);

export const KeyIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <circle cx="8" cy="15" r="4" />
    <path d="M10.85 12.15L19 4m0 0h-4m4 0v4m-3-1l2 2" />
  </svg>
);

export const LinkIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
  </svg>
);

export const TrashIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

export const FeedbackIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M21 11.5a8.5 8.5 0 01-8.5 8.5c-1.45 0-2.82-.36-4.02-1L3 20.5l1.55-4.88A8.46 8.46 0 014 11.5a8.5 8.5 0 1117 0z" />
    <path d="M12 8.2v3.6" />
    <circle cx="12" cy="14.7" r="0.85" fill="currentColor" stroke="none" />
  </svg>
);

export const LightbulbIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 00-3.75 10.68c.67.55 1.15 1.35 1.25 2.32h5c.1-.97.58-1.77 1.25-2.32A6 6 0 0012 3z" />
  </svg>
);

export const StarIcon = ({ filled = false, className = 'w-5 h-5' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={1.85}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3.3l2.68 5.43 6 .87-4.34 4.23 1.02 5.97L12 16.98 6.64 19.8l1.02-5.97L3.32 9.6l6-.87L12 3.3z" />
  </svg>
);

export const InboxIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M4 13V6a2 2 0 012-2h12a2 2 0 012 2v7" />
    <path d="M3 13h5l1.5 2.5h5L16 13h5v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5z" />
  </svg>
);

export const ArchiveIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <rect x="3" y="4" width="18" height="4" rx="1.5" />
    <path d="M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8" />
    <path d="M10 12h4" />
  </svg>
);

export const VolumeOnIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M11 5L6 9H2v6h4l5 4V5z" />
    <path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14" />
  </svg>
);

export const VolumeOffIcon = ({ className = 'w-4 h-4' }) => (
  <svg {...base(className)}>
    <path d="M11 5L6 9H2v6h4l5 4V5z" />
    <path d="M22 9l-6 6M16 9l6 6" />
  </svg>
);

export const PlayIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M6.5 4.8a1 1 0 011.5-.86l11.5 7.2a1 1 0 010 1.72l-11.5 7.2a1 1 0 01-1.5-.86V4.8z" />
  </svg>
);

export const StopIcon = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6" y="6" width="12" height="12" rx="2.5" />
  </svg>
);

export const PartyIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M4 20l5-13 8 8-13 5z" />
    <path d="M14 4l1 2.5M19 9l2.5 1M17 5l2-2" />
    <circle cx="15" cy="9" r="1" fill="currentColor" stroke="none" />
  </svg>
);

export const UsersGroupIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5" />
    <circle cx="16.5" cy="9" r="2.5" />
    <path d="M16.5 14c2.4 0 4.5 1.5 4.5 4" />
  </svg>
);

export const BabyCountIcon = ({ count = 1, className = 'w-5 h-5' }) => {
  if (count === 1) {
    return (
      <svg {...base(className)}>
        <circle cx="12" cy="12" r="8" />
        <circle cx="9.2" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
        <circle cx="14.8" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
        <path d="M9.5 14.5c.8 1 1.6 1.5 2.5 1.5s1.7-.5 2.5-1.5" />
        <path d="M12 4c0 1.4 1.2 2.2 2.2 1.5" />
      </svg>
    );
  }
  if (count === 2) {
    return (
      <svg {...base(className)}>
        <circle cx="8.5" cy="12" r="5.5" />
        <circle cx="15.5" cy="12" r="5.5" />
        <circle cx="7" cy="11.5" r="0.7" fill="currentColor" stroke="none" />
        <circle cx="10" cy="11.5" r="0.7" fill="currentColor" stroke="none" />
        <circle cx="14" cy="11.5" r="0.7" fill="currentColor" stroke="none" />
        <circle cx="17" cy="11.5" r="0.7" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="7.5" r="4" />
      <circle cx="7" cy="15.5" r="4" />
      <circle cx="17" cy="15.5" r="4" />
    </svg>
  );
};

export const RevealStyleIcon = ({ styleId = 'balloons', className = 'w-5 h-5' }) => {
  if (styleId === 'pop') return <BurstIcon className={className} />;
  if (styleId === 'envelope') return <EnvelopeIcon className={className} />;
  if (styleId === 'fireworks') return <FireworksIcon className={className} />;
  return <BalloonIcon className={className} />;
};

export const CrownIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M3 17l1.5-9 4.5 4 3-6 3 6 4.5-4L21 17H3z" />
    <path d="M4 20h16" />
  </svg>
);

export const RocketIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 00-2.91-.09z" />
    <path d="M12 15l-3-3a22 22 0 012-3.95A12.88 12.88 0 0122 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 01-4 2z" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </svg>
);

export const FlowerIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="2.5" />
    <path d="M12 9.5A3 3 0 1112 3.5a3 3 0 010 6zM14.5 12a3 3 0 116 0 3 3 0 01-6 0zM12 14.5a3 3 0 110 6 3 3 0 010-6zM9.5 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export const RibbonBowIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="11" r="2" />
    <path d="M10.3 10L5 6.5c-1.5 1.5-1.5 7.5 0 9l5.3-3.5M13.7 10L19 6.5c1.5 1.5 1.5 7.5 0 9l-5.3-3.5" />
    <path d="M10.5 12.8L8 19.5M13.5 12.8L16 19.5" />
  </svg>
);

export const ButterflyIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M12 6v13" />
    <path d="M12 9C9 4.5 3.5 5 3.5 9.5c0 2.7 2.2 4 4.5 4-2 .5-3.5 2-3 4.2.5 2 3.8 2 7-2.2" />
    <path d="M12 9c3-4.5 8.5-4 8.5.5 0 2.7-2.2 4-4.5 4 2 .5 3.5 2 3 4.2-.5 2-3.8 2-7-2.2" />
  </svg>
);

export const BallIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="12" r="9" />
    <polygon points="12,8 15.5,10.6 14.2,14.8 9.8,14.8 8.5,10.6" />
    <path d="M12 3v5M20.5 9.2L15.5 10.6M17.3 19.3l-3.1-4.5M6.7 19.3l3.1-4.5M3.5 9.2l5 1.4" />
  </svg>
);

export const PawStarIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <circle cx="12" cy="13" r="5" />
    <circle cx="7" cy="7.5" r="2" />
    <circle cx="17" cy="7.5" r="2" />
    <circle cx="10.2" cy="12.5" r="0.7" fill="currentColor" stroke="none" />
    <circle cx="13.8" cy="12.5" r="0.7" fill="currentColor" stroke="none" />
    <path d="M10.8 14.8c.6.6 1.8.6 2.4 0" />
  </svg>
);

export const HaloBabyIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <ellipse cx="12" cy="4.5" rx="5.5" ry="1.8" />
    <circle cx="12" cy="13.5" r="6" />
    <circle cx="9.8" cy="13" r="0.8" fill="currentColor" stroke="none" />
    <circle cx="14.2" cy="13" r="0.8" fill="currentColor" stroke="none" />
    <path d="M10 15.8c.6.8 1.3 1.2 2 1.2s1.4-.4 2-1.2" />
  </svg>
);

export const OnesieIcon = ({ className = 'w-5 h-5' }) => (
  <svg {...base(className)}>
    <path d="M8 4l-4 2.5 2 3.5 2-1v7l4 4 4-4V9l2 1 2-3.5L16 4c-1.2 1.5-2.6 2-4 2s-2.8-.5-4-2z" />
  </svg>
);

/**
 * Maps any saved reveal icon/emoji key (including legacy saved emojis) to a sleek custom SVG.
 */
export const RevealChoiceIcon = ({ iconKey = '👦', gender = 'boy', className = 'w-5 h-5' }) => {
  const clean = String(iconKey || '').replace(/\uD83C[\uDFFB-\uDFFF]/g, '');
  switch (clean) {
    case '🚀':
    case 'rocket':
      return <RocketIcon className={className} />;
    case '⚽':
    case 'ball':
      return <BallIcon className={className} />;
    case '🦁':
    case 'bear':
      return <PawStarIcon className={className} />;
    case '🤴':
    case '👸':
    case 'crown':
      return <CrownIcon className={className} />;
    case '👼':
    case 'angel':
      return <HaloBabyIcon className={className} />;
    case '🦋':
    case 'butterfly':
      return <ButterflyIcon className={className} />;
    case '🌸':
    case 'flower':
      return <FlowerIcon className={className} />;
    case '🎀':
    case 'bow':
      return <RibbonBowIcon className={className} />;
    case '👶':
    case 'baby':
      return <BabyCountIcon count={1} className={className} />;
    case '🧒':
    case 'onesie':
      return <OnesieIcon className={className} />;
    case '👧':
    case 'girl':
      return <GenderEmblemIcon gender="girl" className={className} />;
    case '👦':
    case 'boy':
    default:
      return <GenderEmblemIcon gender={gender === 'girl' ? 'girl' : 'boy'} className={className} />;
  }
};

/**
 * Sleek minimalist Boy / Girl / Mixed symbol badge for buttons & selectors (zero emojis).
 */
export const GenderEmblemIcon = ({ gender = 'boy', className = 'w-7 h-7' }) => {
  if (gender === 'girl') {
    return (
      <svg {...base(className)}>
        <circle cx="12" cy="9.5" r="5.5" />
        <path d="M12 15v6M9.5 18.5h5" />
      </svg>
    );
  }
  if (gender === 'mixed') {
    return (
      <svg {...base(className)}>
        <circle cx="9.2" cy="14" r="4.5" />
        <path d="M12.4 10.8L16 7.2M13 7.2h3v3" />
        <circle cx="15.8" cy="15.5" r="3.5" />
        <path d="M15.8 19v3M14.3 20.8h3" />
      </svg>
    );
  }
  return (
    <svg {...base(className)}>
      <circle cx="10" cy="14" r="5.5" />
      <path d="M14 10l5.5-5.5M15 4.5h4.5V9" />
    </svg>
  );
};

/**
 * Bespoke radiant Luxury Gift Box SVG illustration for RevealPage Ready / Waiting screens.
 */
export const GiftBoxIllustration = ({ className = 'w-32 h-32 sm:w-36 sm:h-36' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg className={className} viewBox="0 0 160 160" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`boxBody-${uid}`} x1="28" y1="68" x2="132" y2="144" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="52%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#4338ca" />
        </linearGradient>
        <linearGradient id={`boxLid-${uid}`} x1="20" y1="48" x2="140" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id={`ribbonGold-${uid}`} x1="50" y1="20" x2="112" y2="142" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id={`boxHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
          <stop offset="65%" stopColor="#818cf8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft ambient halo */}
      <circle cx="80" cy="86" r="70" fill={`url(#boxHalo-${uid})`} />

      {/* Orbiting crisp 4-point sparkles */}
      <path d="M26 38l2 5.5L33.5 45.5 28 47.5 26 53l-2-5.5-5.5-2 5.5-2L26 38z" fill="#fde68a" opacity="0.9" />
      <path d="M134 30l1.6 4.4L140 36l-4.4 1.6L134 42l-1.6-4.4L128 36l4.4-1.6L134 30z" fill="#f9a8d4" opacity="0.9" />
      <path d="M138 96l1.3 3.7L143 101l-3.7 1.3-1.3 3.7-1.3-3.7L133 101l3.7-1.3L138 96z" fill="#93c5fd" opacity="0.85" />

      {/* Box shadow */}
      <ellipse cx="80" cy="144" rx="46" ry="7" fill="#020617" fillOpacity="0.45" />

      {/* Box body */}
      <rect x="30" y="72" width="100" height="68" rx="14" fill={`url(#boxBody-${uid})`} />
      <rect x="30" y="72" width="100" height="68" rx="14" stroke="white" strokeOpacity="0.22" strokeWidth="1.5" />
      {/* Subtle sheen */}
      <path d="M36 80c0-4 3-6 7-6h20v64H43c-4 0-7-3-7-7V80z" fill="white" fillOpacity="0.08" />

      {/* Box lid */}
      <rect x="22" y="50" width="116" height="28" rx="10" fill={`url(#boxLid-${uid})`} />
      <rect x="22" y="50" width="116" height="28" rx="10" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
      <rect x="30" y="76" width="100" height="5" fill="#1e1b4b" fillOpacity="0.28" />

      {/* Vertical gold ribbon */}
      <rect x="70" y="50" width="20" height="90" rx="2" fill={`url(#ribbonGold-${uid})`} />
      <rect x="73" y="50" width="4" height="90" fill="white" fillOpacity="0.32" />

      {/* Silk ribbon bow */}
      <path
        d="M80 51C73 33 50 24 44 35c-5 9 7 18 22 18h14z"
        fill={`url(#ribbonGold-${uid})`}
        stroke="#fef9c3"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <path
        d="M80 51c7-18 30-27 36-16 5 9-7 18-22 18H80z"
        fill={`url(#ribbonGold-${uid})`}
        stroke="#fef9c3"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <rect x="71" y="43" width="18" height="14" rx="7" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
    </svg>
  );
};

/**
 * Bespoke illustrated Hero Celebration Medallion for Boy / Girl reveal screens (single, twins, triplets).
 */
export const RevealHeroMedallion = ({
  gender = 'boy',
  iconKey = null,
  size = 'lg', // 'lg' | 'md' | 'sm'
}) => {
  const isBoy = gender === 'boy';
  const dim =
    size === 'sm'
      ? 'w-24 h-24 sm:w-28 sm:h-28'
      : size === 'md'
        ? 'w-28 h-28 sm:w-36 sm:h-36'
        : 'w-32 h-32 sm:w-44 sm:h-44';
  const iconDim =
    size === 'sm'
      ? 'w-10 h-10 sm:w-12 sm:h-12'
      : size === 'md'
        ? 'w-12 h-12 sm:w-16 sm:h-16'
        : 'w-14 h-14 sm:w-20 sm:h-20';
  const emojiDim =
    size === 'sm'
      ? 'text-5xl sm:text-6xl'
      : size === 'md'
        ? 'text-6xl sm:text-7xl'
        : 'text-6xl sm:text-8xl';
  const isEmojiKey = typeof iconKey === 'string' && iconKey.length > 0 && !/^[a-z0-9_-]+$/i.test(iconKey);

  const ringGrad = isBoy
    ? 'from-sky-300 via-blue-400 to-cyan-300'
    : 'from-pink-300 via-rose-400 to-fuchsia-300';
  const innerBg = isBoy
    ? 'from-sky-400/35 via-blue-700/45 to-cyan-600/30'
    : 'from-pink-400/35 via-rose-700/45 to-fuchsia-600/30';
  const shadowColor = isBoy ? 'shadow-sky-400/30' : 'shadow-pink-400/30';
  const haloGrad = isBoy
    ? 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(56,189,248,0.12) 52%, transparent 72%)'
    : 'radial-gradient(circle, rgba(244,114,182,0.45) 0%, rgba(244,114,182,0.12) 52%, transparent 72%)';

  return (
    <div className="relative inline-flex items-center justify-center">
      {/* Zero-cost CSS radial halo (no blur-2xl or continuous animate-pulse GPU overhead) */}
      <div
        aria-hidden="true"
        className="absolute -inset-8 rounded-full pointer-events-none"
        style={{ background: haloGrad }}
      />
      {/* Orbiting hairline ring */}
      <div
        aria-hidden="true"
        className="absolute -inset-2.5 sm:-inset-3 rounded-full border border-white/20 pointer-events-none"
      />
      {/* Outer luminous rim */}
      <div
        className={`relative ${dim} rounded-full p-[2.5px] bg-gradient-to-br ${ringGrad} shadow-xl ${shadowColor}`}
      >
        {/* Jewel disc (no nested backdrop-blur GPU readback) */}
        <div
          className={`w-full h-full rounded-full bg-gradient-to-br ${innerBg} bg-slate-950/45 flex items-center justify-center relative overflow-hidden`}
        >
          {/* Specular top gloss */}
          <div
            aria-hidden="true"
            className="absolute inset-x-4 top-2 h-1/3 rounded-full bg-gradient-to-b from-white/30 to-transparent"
          />
          {isEmojiKey ? (
            <span
              aria-hidden="true"
              className={`${emojiDim} leading-none select-none relative z-10`}
              style={{
                fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
                textShadow: '0 6px 14px rgba(0,0,0,0.28)',
              }}
            >
              {iconKey}
            </span>
          ) : (
            <RevealChoiceIcon
              iconKey={iconKey || (isBoy ? 'boy' : 'girl')}
              gender={gender}
              className={`${iconDim} text-white relative z-10`}
            />
          )}
        </div>
      </div>

      {/* Accent floating 4-point sparkles */}
      <FourPointStar
        className={`w-4 h-4 sm:w-5 sm:h-5 absolute -top-2 -right-1 ${isBoy ? 'text-sky-200' : 'text-pink-200'}`}
      />
      <FourPointStar
        className={`w-3 h-3 sm:w-3.5 sm:h-3.5 absolute bottom-1 -left-2 ${isBoy ? 'text-cyan-200' : 'text-rose-200'} opacity-85`}
      />
    </div>
  );
};
