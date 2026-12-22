import React from 'react';

export interface MyPlatformLogoProps {
  /** 'mark' renders only the square geometric emblem; 'full' renders mark + MyPlatform wordmark */
  variant?: 'mark' | 'full';
  /** Visual scale preset */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Optional text tone override; defaults to theme-adaptive navy / white */
  tone?: 'auto' | 'light';
  /** Optional short subtitle displayed beneath the wordmark in 'full' mode */
  subtitle?: string;
  className?: string;
}

const MARK_SIZES = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6 sm:h-7 sm:w-7',
  md: 'h-8 w-8',
  lg: 'h-11 w-11',
} as const;

const TEXT_SIZES = {
  xs: 'text-sm',
  sm: 'text-[15px] sm:text-xl',
  md: 'text-xl',
  lg: 'text-2xl',
} as const;

const GAPS = {
  xs: 'gap-1.5',
  sm: 'gap-1.5 sm:gap-2',
  md: 'gap-2.5',
  lg: 'gap-3',
} as const;

/**
 * Pure geometric MyPlatform logo emblem: dual white comparison pillars linked
 * by an electric-blue M chevron inside a rounded corporate navy tile.
 */
export const MyPlatformMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgId = `mp-bg-${uid}`;
  const chevronId = `mp-chev-${uid}`;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>
        <linearGradient id={chevronId} x1="9" y1="9" x2="23" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${bgId})`} />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      <rect x="6.5" y="9" width="4.2" height="14" rx="1.4" fill="#FFFFFF" />
      <rect x="21.3" y="9" width="4.2" height="14" rx="1.4" fill="#FFFFFF" />
      <path
        d="M8.8 10.6L16 19L23.2 10.6"
        stroke={`url(#${chevronId})`}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="9.4" r="1.7" fill="#60A5FA" />
    </svg>
  );
};

export const MyPlatformLogo: React.FC<MyPlatformLogoProps> = ({
  variant = 'full',
  size = 'sm',
  tone = 'auto',
  subtitle,
  className = '',
}) => {
  if (variant === 'mark') {
    return <MyPlatformMark className={`${MARK_SIZES[size]} ${className}`} />;
  }

  const wordmarkColor =
    tone === 'light'
      ? 'text-white'
      : 'text-[#172554] dark:text-white';

  const accentColor =
    tone === 'light'
      ? 'text-blue-300'
      : 'text-[#2563EB] dark:text-blue-400';

  return (
    <span className={`inline-flex items-center ${GAPS[size]} ${className}`}>
      <MyPlatformMark className={MARK_SIZES[size]} />
      <span className="inline-flex flex-col leading-none text-left">
        <span className={`font-display font-bold tracking-tight whitespace-nowrap ${TEXT_SIZES[size]} ${wordmarkColor}`}>
          My<span className={accentColor}>Platform</span>
        </span>
        {subtitle && (
          <span className="text-xs font-medium text-[#2563EB] dark:text-blue-400 mt-1">
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
};
