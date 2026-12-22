import React from 'react';
import { MyPlatformLogo } from './MyPlatformLogo';

interface BrandedLoaderProps {
  /** Compact inline mode for lazy route transitions; 'fullscreen' for app boot fallback */
  mode?: 'page' | 'fullscreen';
  label?: string;
}

export const BrandedLoader: React.FC<BrandedLoaderProps> = ({
  mode = 'page',
  label = 'Loading view…',
}) => {
  const wrapperClass =
    mode === 'fullscreen'
      ? 'min-h-screen w-full bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col items-center justify-center px-6'
      : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 flex flex-col items-center justify-center';

  return (
    <div role="status" aria-live="polite" className={wrapperClass}>
      <div className="flex flex-col items-center gap-5 animate-fade-up">
        <div className="animate-pulse">
          <MyPlatformLogo size={mode === 'fullscreen' ? 'lg' : 'md'} />
        </div>
        <div
          aria-hidden="true"
          className="w-40 h-1 rounded-full bg-[#E2E8F0] dark:bg-slate-800 overflow-hidden"
        >
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#172554] via-[#2563EB] to-[#60A5FA] animate-loader-bar" />
        </div>
        <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 tracking-wide">
          {label}
        </p>
      </div>
    </div>
  );
};
