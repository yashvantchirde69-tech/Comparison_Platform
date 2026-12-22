const LOCAL_STUDIO_JPG_RE = /^(\/src\/assets\/images\/[^/]+)\.jpg$/i;
const LOCAL_CATALOG_WEBP_RE = /^(\/src\/assets\/images\/catalog\/.+\/.+)\.webp$/i;

const HERO_VARIANTS: Record<string, { webp720: string; webp1440: string; avif720?: string; avif1440?: string }> = {
  '/src/assets/images/hero_myplatform_showcase_1797831095543': {
    webp720: '/src/assets/images/hero_myplatform_showcase_1797831095543-720w.webp',
    webp1440: '/src/assets/images/hero_myplatform_showcase_1797831095543.webp',
    avif720: '/src/assets/images/hero_myplatform_showcase_1797831095543-720w.avif',
    avif1440: '/src/assets/images/hero_myplatform_showcase_1797831095543.avif',
  },
  '/src/assets/images/hero_cinema_banner_1797834950963': {
    webp720: '/src/assets/images/hero_cinema_banner_1797834950963-720w.webp',
    webp1440: '/src/assets/images/hero_cinema_banner_1797834950963.webp',
  },
};

export const CARD_IMAGE_SIZES = '(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 300px';
export const COMPACT_IMAGE_SIZES = '(max-width: 639px) 45vw, 180px';
export const HERO_IMAGE_SIZES = '(max-width: 1023px) 96vw, 50vw';

/**
 * Returns the verified local WebP sibling for any local studio JPG image,
 * leaving external URLs and already-WebP files unchanged.
 */
export function preferWebpSrc(src: string): string {
  if (!src) return src;
  const m = src.match(LOCAL_STUDIO_JPG_RE);
  return m ? `${m[1]}.webp` : src;
}

/**
 * Returns responsive srcset strings ONLY for verified local multi-size assets
 * (498 catalog 360w/720w WebP pairs and hero 720w/1440w pairs).
 */
export function getResponsiveSrcSet(src: string): string | undefined {
  if (!src) return undefined;
  const cat = src.match(LOCAL_CATALOG_WEBP_RE);
  if (cat && !src.endsWith('.360w.webp')) {
    return `${cat[1]}.360w.webp 360w, ${src} 720w`;
  }
  const base = src.replace(/\.(jpg|webp|avif)$/i, '');
  const hero = HERO_VARIANTS[base];
  if (hero) {
    return `${hero.webp720} 720w, ${hero.webp1440} 1440w`;
  }
  return undefined;
}

export function getHeroAvifSrcSet(src: string): string | undefined {
  const base = src.replace(/\.(jpg|webp|avif)$/i, '');
  const hero = HERO_VARIANTS[base];
  if (hero?.avif720 && hero?.avif1440) {
    return `${hero.avif720} 720w, ${hero.avif1440} 1440w`;
  }
  return undefined;
}
