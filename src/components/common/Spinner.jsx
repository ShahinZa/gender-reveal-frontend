import React from 'react';

const sizeClasses = {
  small: 'w-5 h-5 border-2',
  medium: 'w-8 h-8 border-2',
  large: 'w-11 h-11 border-[3px]',
};

const colorClasses = {
  primary: 'border-indigo-200 dark:border-indigo-900 border-t-indigo-600 dark:border-t-indigo-400',
  slate: 'border-slate-200 dark:border-slate-700 border-t-slate-900 dark:border-t-white',
  white: 'border-white/25 border-t-white',
  blue: 'border-blue-200 dark:border-blue-900 border-t-blue-600 dark:border-t-blue-400',
  pink: 'border-pink-200 dark:border-pink-900 border-t-pink-600 dark:border-t-pink-400',
};

const Spinner = ({ size = 'medium', color = 'slate', className = '' }) => {
  const classes = [
    'rounded-full animate-spin',
    sizeClasses[size] || sizeClasses.medium,
    colorClasses[color] || colorClasses.slate,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return <div className={classes} role="status" aria-label="Loading" />;
};

export default Spinner;
