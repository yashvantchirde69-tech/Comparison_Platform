import React, { useState } from 'react';
import { Bot } from 'lucide-react';
import { resolveAiLogo } from '../data/aiToolsLogos';

interface AiToolLogoProps {
  logoRef: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AiToolLogoProps['size']>, { box: string; img: string; icon: string }> = {
  xs: { box: 'h-7 w-7 rounded-md p-1', img: 'h-5 w-5', icon: 'h-4 w-4' },
  sm: { box: 'h-9 w-9 rounded-lg p-1.5', img: 'h-6 w-6', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11 rounded-xl p-2', img: 'h-7 w-7', icon: 'h-5 w-5' },
  lg: { box: 'h-14 w-14 rounded-2xl p-2.5', img: 'h-9 w-9', icon: 'h-7 w-7' },
};

export const AiToolLogo: React.FC<AiToolLogoProps> = ({ logoRef, name, size = 'md', className = '' }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAiLogo(logoRef, name);
  const sz = SIZE_CLASSES[size];

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 bg-white dark:bg-slate-100 border border-[#E2E8F0] dark:border-slate-700/80 shadow-xs ${sz.box} ${className}`}
    >
      {resolved && !failed ? (
        <img
          src={resolved.src}
          alt={resolved.alt}
          onError={() => setFailed(true)}
          loading="lazy"
          decoding="async"
          className={`${sz.img} object-contain`}
        />
      ) : (
        <Bot className={`${sz.icon} text-[#172554]`} aria-hidden="true" />
      )}
    </div>
  );
};
