import React, { useEffect, useState } from 'react';
import { X, Play, Bookmark, Check, Film } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { formatRuntime, formatSeconds } from '../lib/formatters';
import { sanitizeUrl } from '../lib/validation';
import { PRODUCT_IMAGES, resolveOttPoster } from '../data/productAssets';

export const OttDetailModal: React.FC = () => {
  const { selectedOtt, openOttDetail, watchlist, toggleWatchlist, watchHistory, startPlayback } = usePlatform();
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    setPosterFailed(false);
  }, [selectedOtt?.id]);

  useEffect(() => {
    if (!selectedOtt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') openOttDetail(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedOtt, openOttDetail]);

  if (!selectedOtt) return null;

  const isSaved = watchlist.some((w) => w.titleId === selectedOtt.id);
  const history = watchHistory.find((h) => h.titleId === selectedOtt.id);
  const poster = sanitizeUrl(resolveOttPoster(selectedOtt));
  const canResume = history && history.progressSeconds > 5 && history.durationSeconds > history.progressSeconds + 5;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={selectedOtt.title}
      onClick={() => openOttDetail(null)}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-2xl animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-[#172554] text-white p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start overflow-hidden">
          <img
            src={PRODUCT_IMAGES.cinemaBanner}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#172554] via-[#172554]/85 to-[#172554]/65 pointer-events-none"
          />

          <button
            type="button"
            onClick={() => openOttDetail(null)}
            aria-label="Close title details"
            className="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-5 w-5 text-white" />
          </button>

          <div className="relative z-10 w-32 sm:w-36 aspect-[3/4] rounded-lg overflow-hidden border border-white/15 shrink-0 shadow-lg bg-slate-800">
            {poster && !posterFailed ? (
              <img
                src={poster}
                alt={selectedOtt.title}
                referrerPolicy="no-referrer"
                onError={() => setPosterFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] to-[#172554] flex flex-col items-center justify-center gap-2 p-3 text-center">
                <Film className="h-6 w-6 text-blue-300/80" />
                <span className="text-[11px] font-medium text-white/80 line-clamp-2">{selectedOtt.title}</span>
              </div>
            )}
          </div>

          <div className="relative z-10 flex-1 pr-6 space-y-3">
            <p className="text-xs text-white/80 font-medium">
              {selectedOtt.type === 'series' ? 'Web Series' : 'Movie'} · {selectedOtt.releaseYear} ·{' '}
              {formatRuntime(selectedOtt.runtimeMinutes)} · {selectedOtt.language}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-display leading-tight">{selectedOtt.title}</h2>
            <p className="text-xs text-blue-200/90">
              {selectedOtt.genres.join(' · ')}
              {selectedOtt.ratingLabel ? ` · ${selectedOtt.ratingLabel}` : ''}
            </p>
            <p className="text-sm text-white/85 leading-relaxed">{selectedOtt.synopsis}</p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {selectedOtt.videoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    startPlayback(
                      selectedOtt,
                      selectedOtt.videoUrl,
                      canResume ? history.episodeLabel : undefined,
                      canResume ? history.progressSeconds : 0
                    );
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {canResume ? `Resume from ${formatSeconds(history.progressSeconds)}` : 'Play Preview'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void toggleWatchlist(selectedOtt)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg border border-white/20 mp-btn-press cursor-pointer"
              >
                {isSaved ? (
                  <Check key="ott-wl-on" className="h-4 w-4 animate-bookmark-pop" />
                ) : (
                  <Bookmark key="ott-wl-off" className="h-4 w-4" />
                )}
                <span>{isSaved ? 'In Watchlist' : 'Add to Watchlist'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {selectedOtt.isDemo && (
            <p className="text-xs text-[#64748B] dark:text-slate-300 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-4 py-3 leading-relaxed">
              Authorized Demo Playback: This listing uses royalty-free open sample video streams for player and resume-tracking demonstration. No copyrighted OTT content or DRM bypass is used.
            </p>
          )}

          {selectedOtt.type === 'series' && selectedOtt.episodes && selectedOtt.episodes.length > 0 && (
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-white mb-3">
                Episodes {selectedOtt.seasonsCount ? `· Season ${selectedOtt.seasonsCount}` : ''}
              </h3>
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 rounded-lg overflow-hidden">
                {selectedOtt.episodes.map((ep) => (
                  <div
                    key={`${ep.seasonNumber}-${ep.episodeNumber}`}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-slate-100">{ep.title}</p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">{ep.synopsis}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
                        {ep.durationMinutes}m
                      </span>
                      <button
                        type="button"
                        onClick={() => startPlayback(selectedOtt, ep.videoUrl, ep.title, 0)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#DBEAFE] dark:bg-blue-950 hover:bg-[#BFDBFE] dark:hover:bg-blue-900 text-[#1D4ED8] dark:text-blue-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Watch</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-[#64748B] dark:text-slate-400 flex flex-wrap gap-x-5 gap-y-1">
            <span>Source: {selectedOtt.sourceName || 'MyPlatform Demo Library'}</span>
            {selectedOtt.platformNote && <span>{selectedOtt.platformNote}</span>}
          </div>
        </div>
      </div>
    </div>
  );
};
