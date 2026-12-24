import React from 'react';

const Card = ({
  children,
  className = '',
  animate = true,
  surface = 'light',
  ...props
}) => {
  const surfaceClasses =
    surface === 'dark'
      ? 'bg-white/10 backdrop-blur-xl rounded-3xl border border-white/15 shadow-2xl p-7 sm:p-8 text-white'
      : 'bg-white dark:bg-[#131b2e] rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-studio p-6 sm:p-8 text-slate-900 dark:text-slate-100';
  const animateClass = animate ? 'animate-fade-in' : '';

  return (
    <div className={`${surfaceClasses} ${animateClass} ${className}`} {...props}>
      {children}
    </div>
  );
};

Card.Icon = ({ children, className = '' }) => (
  <div className={`text-5xl mb-4 text-center ${className}`}>{children}</div>
);

Card.Title = ({ children, className = '' }) => (
  <h1 className={`text-2xl md:text-3xl font-bold text-center mb-2 ${className}`}>{children}</h1>
);

Card.Subtitle = ({ children, className = '' }) => (
  <p className={`opacity-70 text-center mb-6 ${className}`}>{children}</p>
);

Card.Body = ({ children, className = '' }) => <div className={className}>{children}</div>;

export default Card;
