import React from 'react';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  BoltIcon,
  InfoCircleIcon,
} from '../Icons';

const lightVariants = {
  error: 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-200',
  success: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200',
  warning: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200',
  info: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800/80 text-indigo-800 dark:text-indigo-200',
};

const darkVariants = {
  error: 'bg-red-500/20 border-red-400/35 text-red-100',
  success: 'bg-emerald-500/20 border-emerald-400/35 text-emerald-100',
  warning: 'bg-amber-500/20 border-amber-400/35 text-amber-100',
  info: 'bg-blue-500/20 border-blue-400/35 text-blue-100',
};

const iconMap = {
  error: AlertTriangleIcon,
  success: CheckCircleIcon,
  warning: BoltIcon,
  info: InfoCircleIcon,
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
  const Icon = iconMap[variant] || AlertTriangleIcon;
  const classes = [
    'flex items-center gap-2.5 px-4 py-3 rounded-xl border my-3 text-left',
    palette[variant] || palette.error,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} role="alert" {...props}>
      {showIcon && <Icon className="w-4 h-4 flex-shrink-0" />}
      <span className="text-sm leading-snug">{children}</span>
    </div>
  );
};

export default Alert;
