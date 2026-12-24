import React from 'react';

const lightVariants = {
  error: 'bg-rose-50 border-rose-200 text-rose-800',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-900',
  info: 'bg-indigo-50 border-indigo-200 text-indigo-800',
};

const darkVariants = {
  error: 'bg-red-500/20 border-red-400/35 text-red-100',
  success: 'bg-emerald-500/20 border-emerald-400/35 text-emerald-100',
  warning: 'bg-amber-500/20 border-amber-400/35 text-amber-100',
  info: 'bg-blue-500/20 border-blue-400/35 text-blue-100',
};

const iconMap = {
  error: '⚠️',
  success: '✓',
  warning: '⚡',
  info: 'ℹ️',
};

const Alert = ({
  children,
  variant = 'error',
  surface = 'light',
  className = '',
  showIcon = true,
  ...props
}) => {
  const palette = surface === 'dark' ? darkVariants : lightVariants;
  const classes = [
    'flex items-center gap-2.5 px-4 py-3 rounded-xl border my-3 text-left',
    palette[variant] || palette.error,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="alert" {...props}>
      {showIcon && <span className="text-base flex-shrink-0" aria-hidden="true">{iconMap[variant]}</span>}
      <span className="text-sm leading-snug">{children}</span>
    </div>
  );
};

export default Alert;
