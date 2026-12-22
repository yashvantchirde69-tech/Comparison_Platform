import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { resolveBrandLogo } from '../data/brandLogos';

/**
 * Renders the genuine original logo for every real-world brand present in MyPlatform.
 * Intentionally fictional demo placeholder providers (Demo*, Sample*, Example*, *(Demo)*)
 * display a clean monochrome Building2 emblem so no real trademark is falsely attached.
 */
export const BrandMark: React.FC<{
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}> = React.memo(({ name, size = 'sm', showLabel = false, className = '' }) => {
  const logo = resolveBrandLogo(name);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logo?.src]);

  const boxDims =
    size === 'xs'
      ? logo?.wide
        ? 'h-6 w-9 px-1 rounded-md'
        : 'h-6 w-6 p-0.5 rounded-md'
      : size === 'sm'
      ? logo?.wide
        ? 'h-8 w-12 px-1.5 rounded-lg'
        : 'h-8 w-8 p-1 rounded-lg'
      : size === 'md'
      ? logo?.wide
        ? 'h-11 w-16 px-2 rounded-lg'
        : 'h-11 w-11 p-1.5 rounded-lg'
      : logo?.wide
      ? 'h-13 w-20 px-2.5 rounded-xl'
      : 'h-13 w-13 p-2 rounded-xl';

  const fallbackDims =
    size === 'xs'
      ? 'h-6 w-6 rounded-md'
      : size === 'sm'
      ? 'h-8 w-8 rounded-lg'
      : size === 'md'
      ? 'h-11 w-11 rounded-lg'
      : 'h-13 w-13 rounded-xl';

  const iconSize =
    size === 'xs' ? 'h-3.5 w-3.5' : size === 'sm' ? 'h-4 w-4' : size === 'md' ? 'h-5 w-5' : 'h-6 w-6';

  const surfaceClass =
    logo?.bg === 'dark'
      ? 'bg-[#141414] border-slate-700/60'
      : 'bg-white border-[#E2E8F0] dark:border-slate-700/70';

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {logo && !imgFailed ? (
        <span
          className={`inline-flex items-center justify-center shrink-0 border shadow-xs overflow-hidden ${surfaceClass} ${boxDims}`}
        >
          <img
            src={logo.src}
            alt={logo.alt}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain object-center select-none"
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          title={`${name} (Demo provider)`}
          className={`inline-flex items-center justify-center shrink-0 bg-[#F8FAFC] dark:bg-slate-800/90 text-[#64748B] dark:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 ${fallbackDims}`}
        >
          <Building2 className={iconSize} />
        </span>
      )}
      {showLabel && (
        <span className="font-medium text-[#0F172A] dark:text-slate-100 truncate">
          {name}
        </span>
      )}
    </span>
  );
});

BrandMark.displayName = 'BrandMark';

export const POPULAR_BRANDS = [
  { name: 'Apple', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Samsung', category: 'smartphones' as const, group: 'Devices' },
  { name: 'OnePlus', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Google Pixel', category: 'smartphones' as const, group: 'Devices' },
  { name: 'Jio', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Airtel', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Vi', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'BSNL', category: 'mobile-recharge' as const, group: 'Telecom' },
  { name: 'Netflix', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'Amazon Prime Video', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'JioHotstar', category: 'ott-subscriptions' as const, group: 'OTT' },
  { name: 'Sony', category: 'audio' as const, group: 'Audio' },
  { name: 'Lenovo', category: 'laptops' as const, group: 'Laptops' },
  { name: 'Asus', category: 'laptops' as const, group: 'Laptops' },
  { name: 'HDFC Bank', category: 'credit-cards' as const, group: 'Banking' },
  { name: 'SBI Card', category: 'credit-cards' as const, group: 'Banking' },
];
