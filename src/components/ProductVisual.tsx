import React, { useEffect, useState } from 'react';
import { sanitizeUrl } from '../lib/validation';
import { resolveProductImages } from '../data/productAssets';
import { BrandMark, getBrandStyle } from './BrandMark';
import type { CatalogItem } from '../types';

export const ProductVisual: React.FC<{
  item: CatalogItem;
  className?: string;
  imageOverride?: string;
  zoomOnHover?: boolean;
}> = ({ item, className = 'h-40', imageOverride, zoomOnHover = true }) => {
  const [failed, setFailed] = useState(false);
  const resolved = resolveProductImages(item);
  const safeSrc = sanitizeUrl(imageOverride || resolved.primary);
  const brand = getBrandStyle(item.brandOrProvider);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (safeSrc && !failed) {
    return (
      <div
        className={`relative w-full ${className} bg-[#F1F5F9] dark:bg-slate-800/80 overflow-hidden rounded-lg border border-[#E2E8F0]/80 dark:border-slate-700/60`}
      >
        <img
          src={safeSrc}
          alt={`${item.brandOrProvider} ${item.title}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ease-out ${
            zoomOnHover ? 'group-hover:scale-[1.04]' : ''
          }`}
          loading="lazy"
          decoding="async"
        />
        <div className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-slate-900/90 backdrop-blur-xs rounded-md p-1 shadow-xs border border-[#E2E8F0]/70 dark:border-slate-700/70">
          <BrandMark name={item.brandOrProvider} size="xs" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${className} bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 rounded-lg overflow-hidden flex flex-col items-center justify-center gap-2.5 px-5 text-center`}
    >
      <div
        aria-hidden="true"
        style={{ backgroundColor: brand.bg }}
        className="absolute inset-x-0 top-0 h-1 opacity-85"
      />
      <BrandMark name={item.brandOrProvider} size="lg" />
      <div className="space-y-0.5 max-w-full">
        <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
          {item.brandOrProvider}
        </p>
        {item.itemType && (
          <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
            {item.itemType}
          </p>
        )}
      </div>
    </div>
  );
};
