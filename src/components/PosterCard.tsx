import React, { useEffect, useState } from 'react';
import { Play, Bookmark, Check } from 'lucide-react';
import type { OttTitle } from '../types';
import { sanitizeUrl } from '../lib/validation';
import { preferWebpSrc } from '../lib/imageVariants';
import { formatRuntime } from '../lib/formatters';
import { resolveOttPoster } from '../data/productAssets';
import { useNearViewport } from '../hooks/useNearViewport';

const THEME_CLASSES: Record<string, string> = {
  monsoon: 'from-[#0F172A] via-[#1E3A5F] to-[#0B1220]',
  signal: 'from-[#0B1026] via-[#1E293B] to-[#090D16]',
  spice: 'from-[#3B2111] via-[#5A3016] to-[#1C120B]',
  summit: 'from-[#1E3A5F] via-[#334E68] to-[#0F172A]',
  indigo: 'from-[#1E293B] via-[#1D4ED8]/70 to-[#0F172A]',
  teal: 'from-[#134E4A] via-[#0F172A] to-[#0B192C]',
  slate: 'from-[#1E293B] via-[#334155] to-[#0F172A]',
};

export const PosterCard: React.FC<{
  title: OttTitle;
  onSelect: (t: OttTitle) => void;
  onPlay?: (t: OttTitle) => void;
  inWatchlist?: boolean;
  onToggleWatchlist?: (t: OttTitle) => void;
}> = React.memo(({ title, onSelect, onPlay, inWatchlist, onToggleWatchlist }) => {
  const rawPoster = sanitizeUrl(resolveOttPoster(title));
  const preferredPoster = preferWebpSrc(rawPoster);
  const [posterSrc, setPosterSrc] = useState(preferredPoster);
  const [imgFailed, setImgFailed] = useState(false);
  const gradient = THEME_CLASSES[title.posterTheme || 'slate'] || THEME_CLASSES.slate;
  const [containerRef, isNear] = useNearViewport<HTMLElement>('600px 0px');

  useEffect(() => {
    setPosterSrc(preferredPoster);
    setImgFailed(false);
  }, [preferredPoster]);

  const handleImgError = () => {
    if (posterSrc !== rawPoster && rawPoster) {
      setPosterSrc(rawPoster);
    } else {
      setImgFailed(true);
    }
  };

  return (
    <article
      ref={containerRef}
      role="button"
      tabIndex={0}
      aria-label={`Open details for ${title.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(title);
        }
      }}
      className="group relative rounded-xl overflow-hidden bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-700/80 mp-card-interactive cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
      onClick={() => onSelect(title)}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        {posterSrc && !imgFailed ? (
          <img
            src={posterSrc}
            width={640}
            height={853}
            alt={title.title}
            referrerPolicy="no-referrer"
            onError={handleImgError}
            className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
            loading={isNear ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col justify-between p-5`}>
            <div className="text-xs font-medium text-white/75 tracking-wide">
              {title.type === 'series' ? 'Web Series' : 'Feature Film'}
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white leading-tight mb-2">{title.title}</p>
              <p className="text-xs text-white/75">{title.genres.slice(0, 2).join(' · ')}</p>
            </div>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none" />

        {onToggleWatchlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(title);
            }}
            aria-label={inWatchlist ? `Remove ${title.title} from watchlist` : `Add ${title.title} to watchlist`}
            className="absolute top-3 right-3 h-8 w-8 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center mp-btn-press cursor-pointer"
          >
            {inWatchlist ? (
              <Check key="wl-on" className="h-3.5 w-3.5 text-[#60A5FA] animate-bookmark-pop" />
            ) : (
              <Bookmark key="wl-off" className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col justify-end">
          <div className="text-[11px] font-medium text-white/80 mb-1">
            {title.type === 'series' ? 'Series' : 'Movie'} · {title.releaseYear} · {formatRuntime(title.runtimeMinutes)}
          </div>
          <h3 className="text-base font-semibold text-white leading-snug line-clamp-2">{title.title}</h3>
          <div className="flex items-center justify-between mt-2.5 gap-2">
            <span className="text-xs text-white/75 truncate">
              {title.language}
            </span>
            {onPlay && title.videoUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPlay(title);
                }}
                aria-label={`Play ${title.title}`}
                className="h-8 w-8 rounded-full bg-white text-[#172554] hover:bg-[#2563EB] hover:text-white hover:scale-105 flex items-center justify-center mp-btn-press shrink-0 cursor-pointer shadow-sm"
              >
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});

PosterCard.displayName = 'PosterCard';
