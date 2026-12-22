import React, { useEffect, useState } from 'react';
import { getCategoryCoverImage, PRODUCT_IMAGES } from '../data/productAssets';
import type { CategorySlug } from '../types';

/**
 * Renders a category's verified real photographic thumbnail across all 50 categories.
 * Smooth fade-in on load, subtle hover zoom, lazy loading, and photographic fallback only.
 */
export const CategoryThumb: React.FC<{
  slug: CategorySlug;
  name: string;
  className?: string;
  zoomOnHover?: boolean;
  roundedClass?: string;
}> = ({ slug, name, className = 'aspect-[16/10]', zoomOnHover = true, roundedClass = 'rounded-lg' }) => {
  const primarySrc = getCategoryCoverImage(slug);
  const [src, setSrc] = useState(primarySrc);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSrc(primarySrc);
    setLoaded(false);
  }, [primarySrc]);

  const handleError = () => {
    if (src !== PRODUCT_IMAGES.heroShowcase) {
      setSrc(PRODUCT_IMAGES.heroShowcase);
    }
  };

  return (
    <div
      className={`relative w-full ${className} bg-[#E2E8F0]/70 dark:bg-slate-800/80 overflow-hidden ${roundedClass} border border-[#E2E8F0]/80 dark:border-slate-700/60`}
    >
      <img
        src={src}
        alt={`${name} photograph`}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-all duration-500 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${zoomOnHover ? 'group-hover:scale-[1.06]' : ''}`}
      />
    </div>
  );
};
