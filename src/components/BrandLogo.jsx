import React from 'react';

const BrandLogo = ({ dark = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg className={iconSize} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect
          width="36"
          height="36"
          rx="11"
          className={dark ? 'fill-white/[0.12]' : 'fill-slate-900 dark:fill-white/[0.12]'}
        />
        <ellipse cx="14.5" cy="15.5" rx="5.8" ry="6.8" fill="#f472b6" />
        <ellipse cx="22" cy="17" rx="5.5" ry="6.5" fill="#60a5fa" />
        <ellipse cx="13" cy="13" rx="1.6" ry="2.2" fill="white" fillOpacity="0.45" />
        <ellipse cx="20.6" cy="14.6" rx="1.4" ry="2" fill="white" fillOpacity="0.45" />
        <path d="M14.5 22.5 Q13.5 26 15.2 29" stroke="#f9a8d4" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M22 23.8 Q22.8 26.8 21.3 29.5" stroke="#93c5fd" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <span className={`font-display font-bold tracking-tight ${textSize} ${dark ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
        babyreveal<span className={dark ? 'text-pink-300' : 'text-pink-600 dark:text-pink-400'}>.party</span>
      </span>
    </span>
  );
};

export default BrandLogo;
