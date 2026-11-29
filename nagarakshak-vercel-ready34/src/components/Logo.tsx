import React from 'react';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ className = '', showWordmark = true, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dim} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="nrShieldGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <path
          d="M32 5L54 13.5V30.5C54 44.2 44.6 55.4 32 59C19.4 55.4 10 44.2 10 30.5V13.5L32 5Z"
          fill="#064E3B"
          stroke="url(#nrShieldGrad)"
          strokeWidth="3"
        />
        {/* Vidhana Soudha & City Skyline */}
        <path
          d="M17 42H47V45H17V42ZM20 35H25V42H20V35ZM39 35H44V42H39V35ZM26 32H38V42H26V32Z"
          fill="#0F172A"
          opacity="0.9"
        />
        <path d="M28.5 32C28.5 29 35.5 29 35.5 32H28.5Z" fill="#60A5FA" />
        {/* Location Pin */}
        <path
          d="M32 13C26.48 13 22 17.48 22 23C22 29.8 32 38 32 38C32 38 42 29.8 42 23C42 17.48 37.52 13 32 13Z"
          fill="#10B981"
        />
        {/* Leaf inside Pin */}
        <path d="M32 18C29.4 19.3 28.4 22.3 29.8 25C32.4 25 35.2 23 35.2 20C34.4 19 33.3 18.3 32 18Z" fill="#FDE047" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${textSize}`}>
          NagaraRakshak
        </span>
      )}
    </span>
  );
};
