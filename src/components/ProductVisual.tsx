import React, { useEffect, useState } from 'react';
import { sanitizeUrl } from '../lib/validation';
import { getCategoryCoverImage, resolveProductImages } from '../data/productAssets';
import { BrandMark } from './BrandMark';
import type { CatalogItem } from '../types';

export const ProductVisual: React.FC<{
  item: CatalogItem;
  className?: string;
  imageOverride?: string;
  zoomOnHover?: boolean;
  showBrandBadge?: boolean;
  compact?: boolean;
}> = ({ item, className = 'h-40', imageOverride, zoomOnHover = true, showBrandBadge = true, compact = false }) => {
  const resolved = resolveProductImages(item);
  const categoryCover = getCategoryCoverImage(item.categorySlug);
  const primarySrc = sanitizeUrl(imageOverride || resolved.primary) || categoryCover;

  const [src, setSrc] = useState(primarySrc);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSrc(primarySrc);
    setLoaded(false);
  }, [primarySrc]);

  const handleError = () => {
    if (src !== categoryCover && categoryCover) {
      setSrc(categoryCover);
    }
  };

  return (
    <div
      className={`relative w-full ${className} bg-[#E2E8F0]/70 dark:bg-slate-800/80 overflow-hidden rounded-lg border border-[#E2E8F0]/80 dark:border-slate-700/60`}
    >
      <img
        src={src}
        alt={`${item.brandOrProvider} ${item.title}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-all duration-500 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${zoomOnHover ? 'group-hover:scale-[1.05]' : ''}`}
      />
      {showBrandBadge && !compact && (
        <div className="absolute top-2.5 left-2.5 bg-white/95 dark:bg-slate-900/90 backdrop-blur-xs rounded-md p-1 shadow-xs border border-[#E2E8F0]/70 dark:border-slate-700/70">
          <BrandMark name={item.brandOrProvider} size="xs" />
        </div>
      )}
      {item.isDemo && !compact && (
        <span className="absolute bottom-2 right-2.5 text-[10px] font-medium text-[#1E3A8A] dark:text-blue-200 bg-white/90 dark:bg-slate-900/85 backdrop-blur-xs px-1.5 py-0.5 rounded border border-[#E2E8F0]/70 dark:border-slate-700/70">
          Demo
        </span>
      )}
    </div>
  );
};
