import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Scale,
  ArrowUpRight,
  X,
  Clock,
  Film,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { CATEGORIES, CATEGORY_SECTIONS, getCategoriesBySection, getCategoryBySlug } from '../data/categories';
import { EDITORIAL_ARTICLES } from '../data/editorialContent';
import { formatINR } from '../lib/formatters';
import { PosterCard } from '../components/PosterCard';
import { BrandMark } from '../components/BrandMark';
import { CategoryThumb } from '../components/CategoryThumb';
import { ProductVisual } from '../components/ProductVisual';
import { Breadcrumbs } from '../components/MotionPrimitives';
import type { CatalogItem, CategorySlug } from '../types';

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  return tokens.every((tok) => haystack.includes(tok));
}

export const SearchPage: React.FC = () => {
  const {
    globalQuery,
    setGlobalQuery,
    catalogItems,
    ottTitles,
    recentSearches,
    recordSearchQuery,
    clearSearchHistory,
    navigate,
    openItemDetail,
    openOttDetail,
    toggleCompare,
    compareIds,
    watchlist,
    toggleWatchlist,
    startPlayback,
  } = usePlatform();

  const [scope, setScope] = useState<'all' | 'products' | 'ott'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategorySlug>('all');
  const [suggestOpen, setSuggestOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSuggestOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const deferredGlobalQuery = useDeferredValue(globalQuery);
  const q = deferredGlobalQuery.trim().toLowerCase();
  const tokens = useMemo(() => q.split(/\s+/).filter(Boolean), [q]);

  const matchedCategories = useMemo(() => {
    if (tokens.length === 0) return [];
    const scored = CATEGORIES.map((cat) => {
      const hay = `${cat.name} ${cat.shortName} ${cat.description} ${cat.slug} ${cat.section} ${(cat.keywords || []).join(' ')}`.toLowerCase();
      if (!matchesAllTokens(hay, tokens)) return null;
      const nameL = cat.name.toLowerCase();
      const shortL = cat.shortName.toLowerCase();
      let score = 10;
      if (nameL === q || shortL === q || cat.slug === q) score = 100;
      else if (nameL.startsWith(q) || shortL.startsWith(q)) score = 75;
      else if (nameL.includes(q) || shortL.includes(q)) score = 55;
      else if ((cat.keywords || []).some((k) => k.toLowerCase().includes(q))) score = 40;
      return { cat, score };
    }).filter((x): x is { cat: typeof CATEGORIES[number]; score: number } => Boolean(x));
    return scored.sort((a, b) => b.score - a.score || a.cat.sortOrder - b.cat.sortOrder).map((x) => x.cat);
  }, [tokens, q]);

  const matchedProducts = useMemo(() => {
    if (scope === 'ott') return [];
    const pool = categoryFilter === 'all'
      ? catalogItems
      : catalogItems.filter((i) => i.categorySlug === categoryFilter);
    if (tokens.length === 0) return pool.slice(0, 12);
    const scored = pool.map((item) => {
      const cat = getCategoryBySlug(item.categorySlug);
      const hay = `${item.title} ${item.brandOrProvider} ${cat.name} ${cat.shortName} ${item.categorySlug} ${cat.section} ${(cat.keywords || []).join(' ')} ${item.summary} ${item.tags.join(' ')} ${Object.values(item.specs).join(' ')}`.toLowerCase();
      if (!matchesAllTokens(hay, tokens)) return null;
      const titleL = item.title.toLowerCase();
      const brandL = item.brandOrProvider.toLowerCase();
      let score = 10;
      if (titleL.startsWith(q)) score = 90;
      else if (titleL.includes(q)) score = 70;
      else if (brandL.includes(q)) score = 55;
      else if (cat.name.toLowerCase().includes(q) || cat.shortName.toLowerCase().includes(q)) score = 40;
      return { item, score };
    }).filter((x): x is { item: typeof catalogItems[number]; score: number } => Boolean(x));
    return scored.sort((a, b) => b.score - a.score || b.item.popularity - a.item.popularity).map((x) => x.item);
  }, [catalogItems, tokens, q, scope, categoryFilter]);

  const matchedOtt = useMemo(() => {
    if (scope === 'products') return [];
    if (tokens.length === 0) return ottTitles;
    return ottTitles.filter((t) => {
      const hay = `${t.title} ${t.synopsis} ${t.language} ${t.type} ${t.genres.join(' ')} ${t.releaseYear}`.toLowerCase();
      return matchesAllTokens(hay, tokens);
    });
  }, [ottTitles, tokens, scope]);

  const matchedGuides = useMemo(() => {
    if (scope === 'ott' || tokens.length === 0) return [];
    return EDITORIAL_ARTICLES.filter((a) => {
      const cat = getCategoryBySlug(a.categorySlug);
      const hay = `${a.title} ${a.summary} ${cat.name} ${a.keyTakeaways.join(' ')}`.toLowerCase();
      return matchesAllTokens(hay, tokens);
    });
  }, [tokens, scope]);

  const liveSuggestions = useMemo(() => {
    if (tokens.length === 0) return [];
    const out: {
      key: string;
      kind: 'category' | 'product' | 'ott';
      label: string;
      sublabel: string;
      categorySlug?: CategorySlug;
      item?: CatalogItem;
      onSelect: () => void;
    }[] = [];

    for (const cat of matchedCategories.slice(0, 2)) {
      out.push({
        key: `cat-${cat.slug}`,
        kind: 'category',
        label: cat.name,
        sublabel: 'Comparison Category',
        categorySlug: cat.slug,
        onSelect: () => {
          recordSearchQuery(globalQuery);
          setSuggestOpen(false);
          navigate('compare', { category: cat.slug });
        },
      });
    }
    for (const item of matchedProducts.slice(0, 4)) {
      const cat = getCategoryBySlug(item.categorySlug);
      out.push({
        key: `prod-${item.id}`,
        kind: 'product',
        label: item.title,
        sublabel: `${item.brandOrProvider} · ${cat.shortName} · ${formatINR(item.priceInr)}${item.isDemo ? ' · Demo' : ' · Live'}`,
        categorySlug: item.categorySlug,
        item,
        onSelect: () => {
          recordSearchQuery(globalQuery);
          setSuggestOpen(false);
          openItemDetail(item);
        },
      });
    }
    for (const t of matchedOtt.slice(0, 3)) {
      out.push({
        key: `ott-${t.id}`,
        kind: 'ott',
        label: t.title,
        sublabel: `${t.type === 'series' ? 'Web Series' : 'Movie'} · ${t.language} · ${t.releaseYear}`,
        onSelect: () => {
          recordSearchQuery(globalQuery);
          setSuggestOpen(false);
          openOttDetail(t);
        },
      });
    }
    return out.slice(0, 8);
  }, [tokens, matchedCategories, matchedProducts, matchedOtt, globalQuery, navigate, openItemDetail, openOttDetail, recordSearchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordSearchQuery(globalQuery);
    setSuggestOpen(false);
  };

  const handleClear = () => {
    setGlobalQuery('');
    setCategoryFilter('all');
    setSuggestOpen(false);
  };

  const hasAnyResults =
    matchedProducts.length > 0 ||
    matchedOtt.length > 0 ||
    matchedGuides.length > 0 ||
    (scope !== 'ott' && matchedCategories.length > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Smart Search' },
        ]}
      />

      <div>
        <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
          Unified Discovery
        </p>
        <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Search MyPlatform
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
          Instant keyword matching across all {CATEGORIES.length} comparison categories, telecom plans, finance, education, travel, OTT subscriptions, movies, and web series.
        </p>
      </div>

      {/* Search Bar + Suggestions + Filters */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
        <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-3">
          <div ref={searchBoxRef} className="relative flex-1">
            <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalQuery}
              onFocus={() => q && setSuggestOpen(true)}
              onChange={(e) => {
                setGlobalQuery(e.target.value);
                setSuggestOpen(e.target.value.trim().length > 0);
              }}
              placeholder="Try: Jio Prepaid, Electric Cars, Term Insurance, Web Hosting, Netflix, Hindi..."
              aria-label="Global search"
              className="w-full pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] dark:focus:border-blue-500"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Live Suggestions Dropdown */}
            {suggestOpen && liveSuggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-30 divide-y divide-[#E2E8F0] dark:divide-slate-800 animate-dropdown-in"
              >
                {liveSuggestions.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={s.onSelect}
                    className="group/s w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                  >
                    {s.item ? (
                      <div className="h-9 w-12 shrink-0 overflow-hidden rounded-md">
                        <ProductVisual item={s.item} className="h-full" showBrandBadge={false} zoomOnHover={false} compact />
                      </div>
                    ) : s.categorySlug ? (
                      <div className="h-9 w-12 shrink-0 overflow-hidden rounded-md">
                        <CategoryThumb slug={s.categorySlug} name={s.label} className="h-full w-full" zoomOnHover={false} roundedClass="rounded-md" />
                      </div>
                    ) : (
                      <span className="h-9 w-12 rounded-md bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
                        <Film className="h-4 w-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0F172A] dark:text-white truncate">{s.label}</p>
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">{s.sublabel}</p>
                    </div>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400 group-hover/s:translate-x-0.5 group-hover/s:-translate-y-0.5 group-hover/s:text-[#2563EB] dark:group-hover/s:text-blue-400 transition-transform shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {scope !== 'ott' && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategorySlug)}
              aria-label="Filter by comparison category"
              className="px-3 py-2.5 text-xs font-medium bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
            >
              <option value="all">All {CATEGORIES.length} Categories</option>
              {CATEGORY_SECTIONS.filter((s) => s.id !== 'all').map((sec) => (
                <optgroup key={sec.id} label={sec.label}>
                  {getCategoriesBySection(sec.id).map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 rounded-lg self-start shrink-0">
            {[
              { id: 'all', label: 'All Results' },
              { id: 'products', label: 'Products & Plans' },
              { id: 'ott', label: 'Entertainment' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setScope(t.id as typeof scope)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  scope === t.id
                    ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </form>

        {/* Recent Searches Strip */}
        {recentSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              <Clock className="h-3 w-3" />
              <span>Recent:</span>
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setGlobalQuery(term);
                  recordSearchQuery(term);
                  setSuggestOpen(false);
                }}
                className="px-2.5 py-1 text-xs rounded-md bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#DBEAFE] dark:hover:bg-blue-950/60 text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 transition-colors cursor-pointer"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={clearSearchHistory}
              className="text-[11px] text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 ml-auto cursor-pointer"
            >
              Clear history
            </button>
          </div>
        )}
      </div>

      {/* Matching Categories Quick Jump */}
      {q && matchedCategories.length > 0 && scope !== 'ott' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">Matching categories:</span>
            {matchedCategories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigate('compare', { category: cat.slug })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300 text-xs font-semibold hover:bg-[#DBEAFE] dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
              >
                <span>{cat.name}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            ))}
          </div>

          {matchedProducts.length === 0 && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 text-center space-y-3 shadow-xs">
              <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                {matchedCategories.length === 1
                  ? `${matchedCategories[0].name} is ready — no verified listings published yet`
                  : `${matchedCategories.length} matching categories are ready — no verified listings published yet`}
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
                These categories already have full specification schemas in ComparePlan. Click a category above to inspect its comparison fields or submit an official listing without fabricated placeholder data.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('compare', { category: matchedCategories[0].slug })}
                  className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                >
                  Open {matchedCategories[0].shortName}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="px-4 py-2 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Submit Official Listing
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Matching Buying Guides */}
      {q && matchedGuides.length > 0 && scope !== 'ott' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">Matching guides:</span>
          {matchedGuides.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => navigate('guides')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50 text-[#0F172A] dark:text-slate-200 text-xs font-medium cursor-pointer"
            >
              <span className="truncate max-w-[260px]">{g.title}</span>
              <ArrowUpRight className="h-3 w-3 shrink-0 text-[#2563EB] dark:text-blue-400" />
            </button>
          ))}
        </div>
      )}

      {/* Overall Empty State */}
      {q && !hasAnyResults && (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-10 text-center space-y-4 shadow-xs animate-fade-up">
          <Search className="h-8 w-8 text-[#CBD5E1] dark:text-slate-600 mx-auto" />
          <div>
            <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
              No results found for “{globalQuery}”
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Try a broader term, check spelling, or jump directly into a comparison category below.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
            >
              Clear Search
            </button>
            {CATEGORIES.slice(0, 4).map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigate('compare', { category: cat.slug })}
                className="px-3.5 py-2 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                {cat.shortName}
              </button>
            ))}
          </div>
        </div>
      )}

      {scope !== 'ott' && (matchedProducts.length > 0 || !q) && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Products & Plans ({matchedProducts.length})
            </h2>
            {q && matchedProducts.length > 0 && (
              <span className="text-xs text-[#64748B] dark:text-slate-400">
                Showing matches for “{globalQuery}”
              </span>
            )}
          </div>
          {matchedProducts.length === 0 ? (
            <div className="text-sm text-[#64748B] dark:text-slate-400 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 text-center">
              No products or plans matched your current filters.
            </div>
          ) : (
            <div key={`${scope}-${categoryFilter}`} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-tab-in">
              {matchedProducts.map((item) => {
                const cat = getCategoryBySlug(item.categorySlug);
                const added = compareIds.includes(item.id);
                return (
                  <article
                    key={item.id}
                    className={`group bg-white dark:bg-slate-900 rounded-xl p-4 flex flex-col justify-between mp-card-interactive border ${
                      added
                        ? 'border-[#2563EB]/55 dark:border-blue-500/60 ring-1 ring-[#2563EB]/20'
                        : 'border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 dark:hover:border-blue-500/45'
                    }`}
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => openItemDetail(item)}
                        aria-label={`View details for ${item.title}`}
                        className="w-full text-left cursor-pointer"
                      >
                        <ProductVisual item={item} className="h-36 mb-3.5" />
                      </button>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400 min-w-0">
                          <BrandMark name={item.brandOrProvider} size="xs" />
                          <span className="truncate">{item.brandOrProvider} · {cat.shortName}{item.isDemo ? ' · Demo Data' : ''}</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openItemDetail(item)}
                        className="text-left text-base font-semibold text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-400 mt-2 cursor-pointer flex items-center gap-1"
                      >
                        <span className="line-clamp-1">{item.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                      </button>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-white">
                        {formatINR(item.priceInr, item.priceUnit)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompare(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold mp-btn-press cursor-pointer ${
                          added
                            ? 'bg-[#DBEAFE] dark:bg-blue-900/50 text-[#1D4ED8] dark:text-blue-300'
                            : 'bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#DBEAFE] dark:hover:bg-blue-900/40 text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700'
                        }`}
                      >
                        <Scale className={`h-3.5 w-3.5 ${added ? 'animate-bookmark-pop' : ''}`} />
                        <span>{added ? 'Added' : 'Compare'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {scope !== 'products' && (matchedOtt.length > 0 || !q) && (
        <section>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white mb-4">
            Movies & Web Series ({matchedOtt.length})
          </h2>
          {matchedOtt.length === 0 ? (
            <div className="text-sm text-[#64748B] dark:text-slate-400 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 text-center">
              No movies or web series matched “{globalQuery}”.
            </div>
          ) : (
            <div key={`ott-${scope}`} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 animate-tab-in">
              {matchedOtt.map((t) => (
                <PosterCard
                  key={t.id}
                  title={t}
                  onSelect={openOttDetail}
                  onPlay={(item) => startPlayback(item, item.videoUrl)}
                  inWatchlist={watchlist.some((w) => w.titleId === t.id)}
                  onToggleWatchlist={(item) => void toggleWatchlist(item)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
