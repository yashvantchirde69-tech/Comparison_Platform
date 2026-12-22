import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Play, Bookmark, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PosterCard } from '../components/PosterCard';
import { Breadcrumbs } from '../components/MotionPrimitives';
import { PRODUCT_IMAGES, resolveOttPoster } from '../data/productAssets';
import { sanitizeUrl } from '../lib/validation';
import { formatSeconds } from '../lib/formatters';

export const EntertainmentPage: React.FC = () => {
  const {
    ottTitles,
    watchlist,
    watchHistory,
    openOttDetail,
    toggleWatchlist,
    startPlayback,
    navigate,
  } = usePlatform();

  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series'>('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const genres = useMemo(() => {
    const all = new Set<string>();
    ottTitles.forEach((t) => t.genres.forEach((g) => all.add(g)));
    return Array.from(all).sort();
  }, [ottTitles]);

  const trending = useMemo(() => ottTitles.filter((t) => t.isTrending), [ottTitles]);
  const featuredList = trending.length ? trending : ottTitles.slice(0, 3);
  const featured = featuredList[heroIdx % Math.max(1, featuredList.length)];
  const featuredPoster = featured ? sanitizeUrl(resolveOttPoster(featured)) : '';

  useEffect(() => {
    setHeroImgFailed(false);
  }, [featured?.id]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return ottTitles.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (genreFilter !== 'all' && !t.genres.includes(genreFilter)) return false;
      if (q && !`${t.title} ${t.synopsis} ${t.language} ${t.genres.join(' ')}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [ottTitles, typeFilter, genreFilter, searchText]);

  const scrollCarousel = (dir: 'left' | 'right') => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -340 : 340, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'OTT Entertainment' },
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400 mb-1">OTT Entertainment · Authorized Demo Library</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white">Movies & Web Series</h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 max-w-2xl">
            Browse curated demo movies and multi-episode series, manage your watchlist, and resume playback with authorized sample video streams.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('compare', { category: 'ott-subscriptions' })}
          className="px-4 py-2 text-xs font-semibold border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-white rounded-lg cursor-pointer whitespace-nowrap self-start"
        >
          Compare OTT Subscriptions
        </button>
      </div>

      {/* Cinematic Rotating Hero Spotlight */}
      {featured && (
        <section className="relative rounded-2xl overflow-hidden bg-[#172554] text-white border border-[#1E3A8A] grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-lg">
          <img
            src={PRODUCT_IMAGES.cinemaBanner}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
          <div key={featured.id} className="relative z-10 lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4 animate-page-in">
            <p className="text-xs font-medium text-[#93C5FD]">
              Featured {featured.type === 'series' ? 'Web Series' : 'Movie'} · {featured.releaseYear} · {featured.language}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold font-display leading-tight">{featured.title}</h2>
            <p className="text-xs text-slate-300">{featured.genres.join(' · ')} {featured.ratingLabel ? `· ${featured.ratingLabel}` : ''}</p>
            <p className="text-sm text-white/85 leading-relaxed max-w-xl">{featured.synopsis}</p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {sanitizeUrl(featured.videoUrl) && (
                <button
                  type="button"
                  onClick={() => startPlayback(featured, featured.videoUrl)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-all active:scale-[0.98] cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Preview</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => openOttDetail(featured)}
                className="px-5 py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg border border-white/20 transition-colors cursor-pointer"
              >
                Title Details
              </button>
            </div>
            {featuredList.length > 1 && (
              <div className="flex items-center gap-2 pt-3">
                {featuredList.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHeroIdx(i)}
                    aria-label={`Spotlight ${t.title}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      i === heroIdx % featuredList.length ? 'w-8 bg-[#60A5FA]' : 'w-2.5 bg-white/30 hover:bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="lg:col-span-5 min-h-[260px] lg:min-h-[340px] relative overflow-hidden group">
            {featuredPoster && !heroImgFailed ? (
              <img
                src={featuredPoster}
                alt={featured.title}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] to-[#172554] flex flex-col items-center justify-center gap-2">
                <Film className="h-10 w-10 text-blue-300/60" />
                <span className="text-sm font-medium text-white/75">{featured.title}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#172554] via-[#172554]/25 to-transparent pointer-events-none" />
          </div>
        </section>
      )}

      {/* Continue Watching */}
      {watchHistory.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white mb-4">Continue Watching</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {watchHistory.slice(0, 4).map((entry) => {
              const titleObj = ottTitles.find((t) => t.id === entry.titleId);
              const pct = entry.durationSeconds > 0 ? Math.min(100, Math.round((entry.progressSeconds / entry.durationSeconds) * 100)) : 0;
              return (
                <button
                  key={entry.titleId}
                  type="button"
                  disabled={!titleObj}
                  onClick={() => {
                    if (!titleObj) return;
                    const epMatch =
                      entry.episodeLabel && titleObj.episodes?.length
                        ? titleObj.episodes.find((e) => e.title === entry.episodeLabel)
                        : undefined;
                    startPlayback(titleObj, epMatch?.videoUrl || titleObj.videoUrl, entry.episodeLabel, entry.progressSeconds);
                  }}
                  className="text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 rounded-xl p-4 cursor-pointer mp-card-interactive disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <p className="text-xs text-[#64748B] dark:text-slate-400">{entry.episodeLabel || (entry.type === 'series' ? 'Web Series' : 'Movie')}</p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">{entry.title}</p>
                  <div className="mt-3 h-1.5 bg-[#E2E8F0] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-[#2563EB]" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-slate-400 mt-1.5">
                    Resume at {formatSeconds(entry.progressSeconds)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Carousel */}
      {trending.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">Trending Carousel</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                aria-label="Scroll left"
                className="h-9 w-9 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white hover:border-[#2563EB] flex items-center justify-center mp-btn-press cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                aria-label="Scroll right"
                className="h-9 w-9 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white hover:border-[#2563EB] flex items-center justify-center mp-btn-press cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div ref={carouselRef} className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scrollbar-subtle">
            {trending.map((title) => (
              <div key={title.id} className="w-[220px] sm:w-[250px] shrink-0 snap-start">
                <PosterCard
                  title={title}
                  onSelect={openOttDetail}
                  onPlay={(t) => startPlayback(t, t.videoUrl)}
                  inWatchlist={watchlist.some((w) => w.titleId === title.id)}
                  onToggleWatchlist={(t) => void toggleWatchlist(t)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar & Genre Navigation */}
      <div className="space-y-3">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3.5 md:items-center justify-between">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg self-start">
            {[
              { id: 'all', label: 'All Titles' },
              { id: 'movie', label: 'Movies' },
              { id: 'series', label: 'Web Series' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id as typeof typeFilter)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              aria-label="Filter by genre"
              className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]"
            >
              <option value="all">All Genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                aria-label="Search movies and web series"
                placeholder="Search titles or language..."
                className="w-full sm:w-60 pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        </div>

        {genres.length > 0 && (
          <nav aria-label="Genres" className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-subtle">
            <button
              type="button"
              onClick={() => setGenreFilter('all')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                genreFilter === 'all'
                  ? 'bg-[#172554] dark:bg-white text-white dark:text-[#0F172A] border-transparent'
                  : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#2563EB]/50 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              All Genres
            </button>
            {genres.map((g) => {
              const active = genreFilter === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenreFilter(active ? 'all' : g)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#DBEAFE] dark:bg-blue-950/70 border-[#2563EB] text-[#172554] dark:text-blue-300'
                      : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#2563EB]/45 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Catalog Grid */}
      <section>
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center">
            <p className="text-base font-semibold text-[#0F172A] dark:text-white">No titles match your filters</p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                setGenreFilter('all');
                setSearchText('');
              }}
              className="mt-4 px-4 py-2 bg-[#2563EB] text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              Show All Titles
            </button>
          </div>
        ) : (
          <div key={`${typeFilter}-${genreFilter}`} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 animate-tab-in">
            {filtered.map((title) => (
              <PosterCard
                key={title.id}
                title={title}
                onSelect={openOttDetail}
                onPlay={(t) => startPlayback(t, t.videoUrl)}
                inWatchlist={watchlist.some((w) => w.titleId === title.id)}
                onToggleWatchlist={(t) => void toggleWatchlist(t)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Watchlist Quick Preview */}
      {watchlist.length > 0 && (
        <section className="pt-8 border-t border-[#E2E8F0] dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-white inline-flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-[#2563EB] dark:text-blue-400" />
              <span>Your Watchlist ({watchlist.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('account')}
              className="text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Manage in Dashboard
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {watchlist.slice(0, 4).map((w) => {
              const found = ottTitles.find((t) => t.id === w.titleId);
              if (!found) return null;
              return (
                <PosterCard
                  key={w.titleId}
                  title={found}
                  onSelect={openOttDetail}
                  inWatchlist
                  onToggleWatchlist={(t) => void toggleWatchlist(t)}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
