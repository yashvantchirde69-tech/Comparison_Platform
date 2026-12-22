import React, { useEffect, useRef, useState } from 'react';
import { getCategoryCoverImage, PRODUCT_IMAGES } from '../data/productAssets';
import { CARD_IMAGE_SIZES, getResponsiveSrcSet, preferWebpSrc } from '../lib/imageVariants';
import { useNearViewport } from '../hooks/useNearViewport';
import type { CategorySlug } from '../types';

/**
 * Renders a category's verified real photographic thumbnail across all 50 categories.
 * Early near-viewport prefetch, responsive WebP srcset/sizes, compositor-only fade, and explicit dimensions.
 */
export const CategoryThumb: React.FC<{
  slug: CategorySlug;
  name: string;
  className?: string;
  zoomOnHover?: boolean;
  roundedClass?: string;
  priority?: boolean;
}> = React.memo(({
  slug,
  name,
  className = 'aspect-[16/10]',
  zoomOnHover = true,
  roundedClass = 'rounded-lg',
  priority = false,
}) => {
  const rawCover = getCategoryCoverImage(slug);
  const preferredSrc = preferWebpSrc(rawCover);
  const [src, setSrc] = useState(preferredSrc);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [containerRef, isNear] = useNearViewport<HTMLDivElement>('600px 0px', 0, priority);

  useEffect(() => {
    setSrc(preferredSrc);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0 && imgRef.current.currentSrc.includes(preferredSrc)) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [preferredSrc]);

  const handleError = () => {
    const heroWebp = preferWebpSrc(PRODUCT_IMAGES.heroShowcase);
    if (src !== rawCover && rawCover) {
      setSrc(rawCover);
    } else if (src !== heroWebp) {
      setSrc(heroWebp);
    } else if (src !== PRODUCT_IMAGES.heroShowcase) {
      setSrc(PRODUCT_IMAGES.heroShowcase);
    }
  };

  const srcSet = getResponsiveSrcSet(src);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className} bg-[#E2E8F0]/70 dark:bg-slate-800/80 overflow-hidden ${roundedClass} border border-[#E2E8F0]/80 dark:border-slate-700/60`}
    >
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? CARD_IMAGE_SIZES : undefined}
        width={720}
        height={450}
        alt={`${name} photograph`}
        referrerPolicy="no-referrer"
        loading={priority || isNear ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-[opacity,transform] duration-250 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${zoomOnHover ? 'group-hover:scale-[1.06]' : ''}`}
      />
    </div>
  );
});

CategoryThumb.displayName = 'CategoryThumb';
