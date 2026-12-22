import React, { useEffect, useRef, useState } from 'react';
import { sanitizeUrl } from '../lib/validation';
import { CARD_IMAGE_SIZES, COMPACT_IMAGE_SIZES, getResponsiveSrcSet, preferWebpSrc } from '../lib/imageVariants';
import { getCategoryCoverImage, resolveProductImages } from '../data/productAssets';
import { useNearViewport } from '../hooks/useNearViewport';
import { BrandMark } from './BrandMark';
import type { CatalogItem } from '../types';

export const ProductVisual: React.FC<{
  item: CatalogItem;
  className?: string;
  imageOverride?: string;
  zoomOnHover?: boolean;
  showBrandBadge?: boolean;
  compact?: boolean;
  priority?: boolean;
}> = React.memo(({
  item,
  className = 'h-40',
  imageOverride,
  zoomOnHover = true,
  showBrandBadge = true,
  compact = false,
  priority = false,
}) => {
  const resolved = resolveProductImages(item);
  const categoryCover = getCategoryCoverImage(item.categorySlug);
  const rawPrimary = sanitizeUrl(imageOverride || resolved.primary) || categoryCover;
  const preferredSrc = preferWebpSrc(rawPrimary);
  const preferredCover = preferWebpSrc(categoryCover);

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

  const handleLoad = () => setLoaded(true);

  const handleError = () => {
    if (src !== rawPrimary && rawPrimary) {
      setSrc(rawPrimary);
    } else if (src !== preferredCover && preferredCover) {
      setSrc(preferredCover);
    } else if (src !== categoryCover && categoryCover) {
      setSrc(categoryCover);
    }
  };

  const srcSet = getResponsiveSrcSet(src);
  const sizes = compact ? COMPACT_IMAGE_SIZES : CARD_IMAGE_SIZES;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className} bg-[#E2E8F0]/70 dark:bg-slate-800/80 overflow-hidden rounded-lg border border-[#E2E8F0]/80 dark:border-slate-700/60`}
    >
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={srcSet ? sizes : undefined}
        width={720}
        height={480}
        alt={`${item.brandOrProvider} ${item.title}`}
        referrerPolicy="no-referrer"
        loading={priority || isNear ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full h-full object-cover object-center transition-[opacity,transform] duration-250 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${zoomOnHover ? 'group-hover:scale-[1.05]' : ''}`}
      />
      {showBrandBadge && !compact && (
        <div className="absolute top-2 left-2 shadow-xs">
          <BrandMark name={item.brandOrProvider} size="xs" />
        </div>
      )}
      {item.isDemo && !compact && (
        <span className="absolute bottom-2 right-2.5 text-[10px] font-medium text-[#1E3A8A] dark:text-blue-200 bg-white/95 dark:bg-slate-900/95 px-1.5 py-0.5 rounded border border-[#E2E8F0]/80 dark:border-slate-700/80">
          Demo
        </span>
      )}
    </div>
  );
});

ProductVisual.displayName = 'ProductVisual';
