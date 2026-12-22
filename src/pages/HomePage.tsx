import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  Scale,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Layers,
  Shield,
  Film,
  Tv,
  BookOpen,
  Tag,
  Bell,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { CATEGORY_SECTIONS, CATEGORIES, getCategoriesBySection, getCategoryBySlug } from '../data/categories';
import { HERO_IMAGE } from '../data/demoCatalog';
import { EDITORIAL_ARTICLES } from '../data/editorialContent';
import { getHeroAvifSrcSet, getResponsiveSrcSet, HERO_IMAGE_SIZES } from '../lib/imageVariants';
import { formatINR } from '../lib/formatters';
import { CategoryIcon } from '../components/CategoryIcon';
import { CategoryThumb } from '../components/CategoryThumb';
import { PosterCard } from '../components/PosterCard';
import { ProductVisual } from '../components/ProductVisual';
import { BrandMark, POPULAR_BRANDS } from '../components/BrandMark';
import { AiToolLogo } from '../components/AiToolLogo';
import { AI_TOOLS_BASELINE } from '../data/aiToolsCatalog';
import { AnimatedCounter, RevealOnScroll, SkeletonCard } from '../components/MotionPrimitives';
import { PRODUCT_IMAGES } from '../data/productAssets';
import type { CatalogItem, CategorySection, CategorySlug } from '../types';

const FAQS = [
  {
    q: 'Do I need an account to compare plans and products?',
    a: `No. Visitors can browse all ${CATEGORIES.length} comparison categories, apply filters, compare up to four items side by side, and preview OTT listings freely. Sign in only when you want to save comparisons, favourites, watchlists, or continue-watching history.`,
  },
  {
    q: 'Are the pre-loaded prices, insurance policies, and credit cards live quotes?',
    a: 'No. Pre-loaded entries are explicitly labeled DEMO DATA for platform demonstration. Real market offers can be entered manually, imported via CSV, and marked verified inside the Admin Dashboard along with source URLs and verification dates.',
  },
  {
    q: 'Is the OTT entertainment player using copyrighted content?',
    a: 'No. MyPlatform never scrapes third-party streaming services or bypasses DRM. Demo titles play authorized open sample video streams for player and resume-playback testing.',
  },
  {
    q: 'Which database and currency does MyPlatform use?',
    a: 'MyPlatform is built on Firebase Cloud Firestore and Firebase Authentication (free Starter Tier) with Indian Rupees (INR / ₹) as the default currency.',
  },
];

export const HomePage: React.FC = () => {
  const {
    catalogItems,
    ottTitles,
    providers,
    catalogLoading,
    catalogSource,
    watchlist,
    recentlyViewed,
    priceAlerts,
    navigate,
    toggleCompare,
    toggleWatchlist,
    compareIds,
    openItemDetail,
    openOttDetail,
    startPlayback,
    siteSettings,
    recordSearchQuery,
  } = usePlatform();

  const [heroSearch, setHeroSearch] = useState('');
  const [heroSuggestOpen, setHeroSuggestOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState<'all' | CategorySection>('all');
  const [showAllCats, setShowAllCats] = useState(false);
  const heroSearchRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (heroSearchRef.current && !heroSearchRef.current.contains(e.target as Node)) {
        setHeroSuggestOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHeroSuggestOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const heroSuggestions = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    if (q.length < 1) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const matchesAll = (s: string) => tokens.every((t) => s.includes(t));

    const results: {
      key: string;
      kind: 'category' | 'product' | 'ott';
      label: string;
      sub: string;
      categorySlug?: CategorySlug;
      item?: CatalogItem;
      action: () => void;
    }[] = [];
    for (const cat of CATEGORIES) {
      const catHay = `${cat.name} ${cat.shortName} ${cat.slug} ${cat.section} ${(cat.keywords || []).join(' ')}`.toLowerCase();
      if (matchesAll(catHay)) {
        results.push({
          key: `hc-${cat.slug}`,
          kind: 'category',
          label: cat.name,
          sub: 'Comparison Category',
          categorySlug: cat.slug,
          action: () => {
            recordSearchQuery(heroSearch);
            setHeroSuggestOpen(false);
            navigate('compare', { category: cat.slug });
          },
        });
      }
      if (results.length >= 3) break;
    }
    for (const item of catalogItems) {
      const cat = getCategoryBySlug(item.categorySlug);
      if (matchesAll(`${item.title} ${item.brandOrProvider} ${cat.shortName} ${item.summary}`.toLowerCase())) {
        results.push({
          key: `hp-${item.id}`,
          kind: 'product',
          label: item.title,
          sub: `${item.brandOrProvider} · ${cat.shortName} · ${formatINR(item.priceInr)}${item.isDemo ? ' · Demo' : ' · Live'}`,
          categorySlug: item.categorySlug,
          item,
          action: () => {
            recordSearchQuery(heroSearch);
            setHeroSuggestOpen(false);
            openItemDetail(item);
          },
        });
      }
      if (results.length >= 5) break;
    }
    for (const t of ottTitles) {
      if (matchesAll(`${t.title} ${t.language} ${t.genres.join(' ')} ${t.type}`.toLowerCase())) {
        results.push({
          key: `ho-${t.id}`,
          kind: 'ott',
          label: t.title,
          sub: `${t.type === 'series' ? 'Web Series' : 'Movie'} · ${t.language}`,
          action: () => {
            recordSearchQuery(heroSearch);
            setHeroSuggestOpen(false);
            openOttDetail(t);
          },
        });
      }
      if (results.length >= 7) break;
    }
    return results;
  }, [heroSearch, catalogItems, ottTitles, navigate, openItemDetail, openOttDetail, recordSearchQuery]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    if (trimmed) recordSearchQuery(trimmed);
    setHeroSuggestOpen(false);
    navigate('search', { query: trimmed });
  };

  // Single-pass memoized index of category stats & featured slices (avoids 50+ filters per render)
  const {
    categoryStats,
    recharges,
    phones,
    laptops,
    broadband,
    ottPlans,
    recentAdded,
  } = useMemo(() => {
    const stats = new Map<string, { count: number; hasLive: boolean; allDemo: boolean }>();
    const r: CatalogItem[] = [];
    const ph: CatalogItem[] = [];
    const lp: CatalogItem[] = [];
    const bb: CatalogItem[] = [];
    const ott: CatalogItem[] = [];

    for (const item of catalogItems) {
      const prev = stats.get(item.categorySlug);
      if (prev) {
        prev.count += 1;
        if (!item.isDemo) {
          prev.hasLive = true;
          prev.allDemo = false;
        }
      } else {
        stats.set(item.categorySlug, {
          count: 1,
          hasLive: !item.isDemo,
          allDemo: Boolean(item.isDemo),
        });
      }
      if (item.categorySlug === 'mobile-recharge' && r.length < 4) r.push(item);
      else if (item.categorySlug === 'smartphones' && ph.length < 4) ph.push(item);
      else if (item.categorySlug === 'laptops' && lp.length < 3) lp.push(item);
      else if (item.categorySlug === 'broadband' && bb.length < 3) bb.push(item);
      else if (item.categorySlug === 'ott-subscriptions' && ott.length < 4) ott.push(item);
    }

    return {
      categoryStats: stats,
      recharges: r,
      phones: ph,
      laptops: lp,
      broadband: bb,
      ottPlans: ott,
      recentAdded: catalogItems.slice(-4).reverse(),
    };
  }, [catalogItems]);

  const { trendingMovies, popularSeries } = useMemo(
    () => ({
      trendingMovies: ottTitles.filter((t) => t.type === 'movie').slice(0, 4),
      popularSeries: ottTitles.filter((t) => t.type === 'series').slice(0, 4),
    }),
    [ottTitles]
  );

  return (
    <div className="space-y-20">
      {/* Hero Section with Subtle Animated Architectural Background */}
      <section className="relative overflow-hidden bg-white dark:bg-slate-900 border-b border-[#E2E8F0] dark:border-slate-800 transition-colors">
        <div aria-hidden="true" className="absolute inset-0 hero-grid-bg opacity-70 pointer-events-none" />
        <div aria-hidden="true" className="absolute inset-0 hero-gradient-aura pointer-events-none" />
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#DBEAFE]/55 dark:bg-blue-900/20 blur-3xl animate-float-slow pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#EFF6FF] dark:bg-slate-800/40 blur-3xl animate-float-alt pointer-events-none"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#2563EB] dark:text-blue-400 mb-3 animate-fade-up">
                {siteSettings.siteName} · {siteSettings.tagline}
              </p>
              <h1
                className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight text-[#0F172A] dark:text-white leading-[1.08] animate-fade-up"
                style={{ animationDelay: '50ms' }}
              >
                Compare Smarter. Choose Better.
              </h1>
              <p
                className="text-base text-[#64748B] dark:text-slate-300 mt-4 leading-relaxed max-w-xl animate-fade-up"
                style={{ animationDelay: '100ms' }}
              >
                Evaluate smartphones, mobile recharge plans, broadband, OTT subscriptions, laptops, credit cards, insurance, and home appliances alongside curated movies and web series — all in INR (₹).
              </p>

              <form
                ref={heroSearchRef}
                onSubmit={handleHeroSearch}
                className="mt-7 relative flex flex-col sm:flex-row gap-2.5 max-w-xl z-20 animate-fade-up"
                style={{ animationDelay: '150ms' }}
              >
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={heroSearch}
                    onFocus={() => heroSearch.trim() && setHeroSuggestOpen(true)}
                    onChange={(e) => {
                      setHeroSearch(e.target.value);
                      setHeroSuggestOpen(e.target.value.trim().length > 0);
                    }}
                    placeholder="Search phones, Jio/Airtel plans, laptops, movies..."
                    aria-label="Search MyPlatform"
                    className="w-full pl-10 pr-9 py-3 text-sm bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] focus:bg-white dark:focus:bg-slate-800 transition-all shadow-xs focus:shadow-sm"
                  />
                  {heroSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setHeroSearch('');
                        setHeroSuggestOpen(false);
                      }}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {heroSuggestOpen && heroSuggestions.length > 0 && (
                    <div
                      role="listbox"
                      aria-label="Search suggestions"
                      className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl overflow-hidden divide-y divide-[#E2E8F0] dark:divide-slate-800 animate-dropdown-in"
                    >
                      {heroSuggestions.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          role="option"
                          aria-selected="false"
                          onClick={s.action}
                          className="group/s w-full px-3.5 py-2.5 text-left flex items-center gap-3 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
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
                            <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">{s.label}</p>
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">{s.sub}</p>
                          </div>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400 group-hover/s:translate-x-0.5 group-hover/s:-translate-y-0.5 group-hover/s:text-[#2563EB] dark:group-hover/s:text-blue-400 transition-transform shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs hover:shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </form>

              <div
                className="mt-6 flex flex-wrap items-center gap-3 animate-fade-up"
                style={{ animationDelay: '200ms' }}
              >
                <button
                  type="button"
                  onClick={() => navigate('compare', { category: 'smartphones' })}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 bg-[#172554] dark:bg-white hover:bg-[#1E3A8A] dark:hover:bg-slate-100 text-white dark:text-[#0F172A] text-sm font-semibold rounded-lg mp-btn-press shadow-xs hover:shadow-md cursor-pointer"
                >
                  <span>Explore Comparisons</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('entertainment')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-800 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
                >
                  <span>Explore Entertainment</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up" style={{ animationDelay: '120ms' }}>
              <div className="group aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[320px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F1F5F9] dark:bg-slate-800 shadow-sm hover:shadow-md transition-shadow duration-300">
                <picture className="block w-full h-full">
                  <source
                    type="image/avif"
                    srcSet={getHeroAvifSrcSet(HERO_IMAGE)}
                    sizes={HERO_IMAGE_SIZES}
                  />
                  <source
                    type="image/webp"
                    srcSet={getResponsiveSrcSet(HERO_IMAGE)}
                    sizes={HERO_IMAGE_SIZES}
                  />
                  <img
                    src={HERO_IMAGE}
                    width={1440}
                    height={960}
                    alt="Smartphone, laptop, tablet, and wireless headphones arranged on a minimalist stone surface"
                    referrerPolicy="no-referrer"
                    fetchPriority="high"
                    decoding="sync"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </picture>
              </div>
            </div>
          </div>

          {/* Genuine Data Statistics Strip */}
          <div className="mt-10 pt-8 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-white">
                <AnimatedCounter value={CATEGORIES.length} />
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">Comparison categories</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-white">
                <AnimatedCounter value={catalogItems.length} />
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">Active catalog listings</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-white">
                <AnimatedCounter value={providers.length} />
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">Brands & operators</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-white">
                <AnimatedCounter value={ottTitles.length} />
              </p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                {catalogSource === 'firestore' ? 'OTT titles · Firestore live' : 'OTT titles · Demo mode'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dual Product Architecture: ComparePlan + OTT */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-7 flex flex-col justify-between hover:border-[#2563EB]/45 dark:hover:border-blue-500/45 mp-card-interactive">
            <div>
              <div className="h-11 w-11 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mb-4">
                <Scale className="h-5 w-5" />
              </div>
              <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400 mb-1">ComparePlan</p>
              <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white">Multi-Category Comparison</h2>
              <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
                Compare up to four devices, recharge plans, broadband tiers, OTT subscriptions, insurance structures, credit cards, or appliances side by side with lowest-price highlights.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('compare', { category: 'smartphones' })}
              className="group mt-6 self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
            >
              <span>Open ComparePlan</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="relative overflow-hidden bg-[#172554] text-white border border-[#1E3A8A] rounded-xl p-7 flex flex-col justify-between hover:border-[#2563EB] mp-card-interactive">
            <img
              src={PRODUCT_IMAGES.cinemaBanner}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-tr from-[#172554] via-[#172554]/85 to-[#172554]/55 pointer-events-none"
            />
            <div className="relative z-10">
              <div className="h-11 w-11 rounded-lg bg-white/10 text-[#93C5FD] flex items-center justify-center mb-4 backdrop-blur-xs">
                <Tv className="h-5 w-5" />
              </div>
              <p className="text-xs font-medium text-[#93C5FD] mb-1">OTT Entertainment</p>
              <h2 className="text-2xl font-bold text-white">Movies & Web Series Hub</h2>
              <p className="text-sm text-slate-200 mt-2 leading-relaxed">
                Discover trending movies and multi-episode series with genre browsing, personal watchlists, authorized sample playback, and automatic Continue Watching tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('entertainment')}
              className="group relative z-10 mt-6 self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#93C5FD] hover:underline cursor-pointer"
            >
              <span>Browse OTT Hub</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </RevealOnScroll>

      {/* How MyPlatform Works */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
              How It Works
            </p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white">
              From discovery to decision in three steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Choose a Category or Search',
                desc: `Browse ${CATEGORIES.length} comparison categories or run a smart global search across products, telecom plans, subscriptions, finance, education, travel, movies, and series.`,
              },
              {
                step: '02',
                title: 'Compare Side by Side',
                desc: 'Add up to four compatible items to compare specifications, INR pricing, lowest-price highlights, pros, and source verification labels.',
              },
              {
                step: '03',
                title: 'Save & Track in One Workspace',
                desc: 'Sign in with Firebase Auth to sync saved comparisons, favourites, OTT watchlists, and continue-watching playback history.',
              },
            ].map((s) => (
              <div key={s.step} className="space-y-2">
                <span className="font-mono text-xs font-bold text-[#2563EB] dark:text-blue-400 tracking-wider">
                  STEP {s.step}
                </span>
                <h3 className="text-base font-semibold text-[#0F172A] dark:text-white">
                  {s.title}
                </h3>
                <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </RevealOnScroll>

      {/* Featured Comparison Categories */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white">
              Comparison Categories ({CATEGORIES.length})
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5">
              One reusable engine tailored with category-specific specifications, keywords, and filters across 5 sections.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('compare')}
            className="text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Open Compare Engine</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Section Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {CATEGORY_SECTIONS.map((sec) => {
            const secCount = getCategoriesBySection(sec.id).length;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveSection(sec.id);
                  if (sec.id !== 'all') setShowAllCats(false);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] border-[#2563EB] text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#2563EB]/45 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {sec.id === 'all' ? `All (${secCount})` : `${sec.shortLabel} (${secCount})`}
              </button>
            );
          })}
        </div>

        {(() => {
          const sectionCats = getCategoriesBySection(activeSection);
          const displayedCats =
            activeSection === 'all' && !showAllCats ? sectionCats.slice(0, 12) : sectionCats;
          return (
            <>
              <div key={`${activeSection}-${showAllCats}`} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 animate-tab-in">
                {displayedCats.map((cat, idx) => {
                  const st = categoryStats.get(cat.slug);
                  const count = st?.count ?? 0;
                  const allDemo = Boolean(st?.allDemo);
                  const hasLive = Boolean(st?.hasLive);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      style={{ animationDelay: `${Math.min(idx, 11) * 32}ms` }}
                      onClick={() => navigate('compare', { category: cat.slug })}
                      className="group animate-card-enter text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 dark:hover:border-blue-500/50 rounded-xl overflow-hidden mp-card-interactive cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative p-3 pb-0">
                          <CategoryThumb
                            slug={cat.slug}
                            name={cat.name}
                            className="aspect-[16/10]"
                          />
                          <div className="absolute top-5 left-5 z-20 h-8 w-8 rounded-lg bg-white/95 dark:bg-slate-900/95 text-[#2563EB] dark:text-blue-400 border border-[#E2E8F0]/80 dark:border-slate-700/80 shadow-xs flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white group-hover:border-[#2563EB] transition-colors duration-200">
                            <CategoryIcon name={cat.iconName} className="h-4 w-4" />
                          </div>
                        </div>
                        <div className="px-4 pt-3.5 pb-1">
                          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white leading-snug">{cat.name}</h3>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">{cat.description}</p>
                        </div>
                      </div>
                      <div className="px-4 pt-3 pb-4 flex items-center justify-between gap-2 text-xs">
                        <span className="text-[#475569] dark:text-slate-300 font-mono tabular-nums">
                          {count > 0
                            ? `${count} ${count === 1 ? 'listing' : 'listings'} · ${hasLive ? 'Live' : allDemo ? 'Demo' : 'Mixed'}`
                            : 'Schema ready'}
                        </span>
                        <span className="font-semibold text-[#2563EB] dark:text-blue-400 inline-flex items-center gap-0.5 whitespace-nowrap">
                          <span>Compare</span>
                          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeSection === 'all' && sectionCats.length > 12 && (
                <div className="mt-7 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCats((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50 text-[#0F172A] dark:text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer"
                  >
                    <span>{showAllCats ? 'Show Featured 12 Categories' : `Show All ${sectionCats.length} Categories`}</span>
                    {showAllCats ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              )}
            </>
          );
        })()}
      </RevealOnScroll>

      {/* Trending Demo Side-by-Side Comparisons */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Popular Side-by-Side Comparisons"
          subtitle="Open curated demo matrices across devices, electric vehicles, laptops, and insurance structures."
          actionLabel="Open Compare Engine"
          onAction={() => navigate('compare', { category: 'smartphones' })}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              slug: 'smartphones' as CategorySlug,
              title: 'Flagship Smartphones',
              subtitle: 'Compare display, camera, battery, and INR price side by side.',
            },
            {
              slug: 'electric-cars' as CategorySlug,
              title: 'Electric SUVs & Cars',
              subtitle: 'Compare claimed range, battery kWh, fast charging, and safety.',
            },
            {
              slug: 'laptops' as CategorySlug,
              title: 'Work & Creator Laptops',
              subtitle: 'Compare CPU, RAM, graphics, screen refresh rate, and weight.',
            },
            {
              slug: 'health-insurance' as CategorySlug,
              title: 'Health Insurance Plans',
              subtitle: 'Compare sum insured, waiting periods, room-rent limits, and premiums.',
            },
            {
              slug: 'credit-cards' as CategorySlug,
              title: 'Credit Cards',
              subtitle: 'Compare annual fees, waiver thresholds, rewards, and forex markup.',
            },
            {
              slug: 'broadband' as CategorySlug,
              title: 'Fiber Broadband Plans',
              subtitle: 'Compare speed tiers, FUP limits, installation fees, and billing cycles.',
            },
          ].map((preset) => {
            const presetItems = catalogItems.filter((i) => i.categorySlug === preset.slug).slice(0, 3);
            if (presetItems.length < 2) return null;
            return (
              <button
                key={preset.slug}
                type="button"
                onClick={() =>
                  navigate('compare', {
                    category: preset.slug,
                    compareIds: presetItems.map((i) => i.id),
                  })
                }
                className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl p-5 flex flex-col justify-between gap-4 mp-card-interactive cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {presetItems.map((it) => (
                      <div key={it.id} className="h-16 rounded-md overflow-hidden">
                        <ProductVisual item={it} className="h-full" showBrandBadge={false} zoomOnHover={true} compact />
                      </div>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      {getCategoryBySlug(preset.slug).shortName} · Demo Comparison
                    </p>
                    <h3 className="text-base font-semibold text-[#0F172A] dark:text-white mt-0.5">{preset.title}</h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 leading-relaxed">{preset.subtitle}</p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  <span>Compare {presetItems.length} demo items</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </RevealOnScroll>

      {/* Recently Viewed Products (shown once user browses items) */}
      {recentlyViewed.length > 0 && (
        <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Recently Viewed Products"
            subtitle="Pick up right where you left off in this browser or synced account."
            actionLabel="Open Compare Engine"
            onAction={() => navigate('compare', { category: recentlyViewed[0].categorySlug })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 4).map((rv) => {
              const found = catalogItems.find((i) => i.id === rv.itemId);
              if (!found) return null;
              return (
                <button
                  key={rv.itemId}
                  type="button"
                  onClick={() => openItemDetail(found)}
                  className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl p-3.5 flex items-center gap-3.5 mp-card-interactive cursor-pointer"
                >
                  <div className="h-14 w-16 rounded-md overflow-hidden shrink-0">
                    <ProductVisual item={found} className="h-full" showBrandBadge={false} compact />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                      {found.brandOrProvider} · {getCategoryBySlug(found.categorySlug).shortName}
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">{found.title}</p>
                    <p className="text-xs font-mono font-bold text-[#2563EB] dark:text-blue-400 tabular-nums mt-0.5">
                      {formatINR(found.priceInr, found.priceUnit)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </RevealOnScroll>
      )}

      {/* Popular Brands & Telecom Operators */}
      <RevealOnScroll className="mp-cv-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Popular Brands & Operators"
          subtitle="Jump directly into smartphones, telecom operators, OTT providers, laptops, and banks."
          actionLabel="View Brand Directory"
          onAction={() => navigate('brands')}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {POPULAR_BRANDS.map((b) => (
            <button
              key={b.name}
              type="button"
              onClick={() => navigate('compare', { category: b.category, brand: b.name })}
              className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl p-3.5 flex flex-col items-center justify-center gap-2 text-center mp-card-interactive cursor-pointer"
            >
              <BrandMark name={b.name} size="md" />
              <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate max-w-full">
                {b.name}
              </span>
              <span className="text-[11px] text-[#64748B] dark:text-slate-400 truncate max-w-full -mt-1">
                {b.group}
              </span>
            </button>
          ))}
        </div>
      </RevealOnScroll>

      {/* Popular Mobile Recharge Plans */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Popular Mobile Recharge Plans"
          subtitle="Prepaid & postpaid demo tariffs distinguished across Jio, Airtel, Vi, and BSNL."
          actionLabel="Compare All Plans"
          onAction={() => navigate('compare', { category: 'mobile-recharge' })}
        />
        {catalogLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => <SkeletonCard key={n} />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recharges.map((item) => (
              <CatalogPreviewCard
                key={item.id}
                item={item}
                meta={`${item.specs.validity || ''} · ${item.specs.dailyData || item.specs.totalData || ''}`}
                inCompare={compareIds.includes(item.id)}
                onCompare={() => toggleCompare(item.id)}
                onOpen={() => openItemDetail(item)}
              />
            ))}
          </div>
        )}
      </RevealOnScroll>

      {/* Trending Smartphones */}
      <RevealOnScroll className="mp-cv-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Trending Smartphones"
          subtitle="Side-by-side chipset, RAM, camera, and battery comparisons with studio imagery."
          actionLabel="Compare Smartphones"
          onAction={() => navigate('compare', { category: 'smartphones' })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {phones.map((item) => (
            <CatalogPreviewCard
              key={item.id}
              item={item}
              meta={`${item.specs.ram || ''} · ${item.specs.storage || ''} · ${item.specs.battery || ''}`}
              inCompare={compareIds.includes(item.id)}
              onCompare={() => toggleCompare(item.id)}
              onOpen={() => openItemDetail(item)}
            />
          ))}
        </div>
      </RevealOnScroll>

      {/* Laptops + Broadband */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        <div>
          <SectionHeader
            title="Popular Laptop Comparisons"
            subtitle="Gaming, professional, and student ultrabook profiles."
            actionLabel="Compare Laptops"
            onAction={() => navigate('compare', { category: 'laptops' })}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {laptops.map((item) => (
              <CatalogPreviewCard
                key={item.id}
                item={item}
                meta={`${item.specs.useCase || ''} · ${item.specs.ram || ''} · ${item.specs.storage || ''}`}
                inCompare={compareIds.includes(item.id)}
                onCompare={() => toggleCompare(item.id)}
                onOpen={() => openItemDetail(item)}
              />
            ))}
          </div>
        </div>

        <div>
          <SectionHeader
            title="Broadband Plan Comparisons"
            subtitle="Home fiber tiers compared on speed, FUP caps, and estimated first-year outlay."
            actionLabel="Compare Broadband"
            onAction={() => navigate('compare', { category: 'broadband' })}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {broadband.map((item) => (
              <CatalogPreviewCard
                key={item.id}
                item={item}
                meta={`${item.specs.speed || ''} · ${item.specs.dataLimit || ''}`}
                inCompare={compareIds.includes(item.id)}
                onCompare={() => toggleCompare(item.id)}
                onOpen={() => openItemDetail(item)}
              />
            ))}
          </div>
        </div>
      </RevealOnScroll>

      {/* OTT Subscriptions */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="OTT Subscription Comparisons"
          subtitle="Compare resolution, simultaneous screens, ads, downloads, and annual pricing."
          actionLabel="Compare OTT Plans"
          onAction={() => navigate('compare', { category: 'ott-subscriptions' })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ottPlans.map((item) => (
            <CatalogPreviewCard
              key={item.id}
              item={item}
              meta={`${item.specs.resolution || ''} · ${item.specs.screens || ''} screens`}
              inCompare={compareIds.includes(item.id)}
              onCompare={() => toggleCompare(item.id)}
              onOpen={() => openItemDetail(item)}
            />
          ))}
        </div>
      </RevealOnScroll>

      {/* AI Tools Comparison Showcase */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                New Comparison Module
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
                AI Tools Comparison Hub
              </h2>
              <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
                Compare ChatGPT, Gemini, Claude, Microsoft Copilot, Perplexity AI, and DeepSeek side by side — separated consumer vs API pricing, 16 capabilities, and rule-based workflow matching.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('ai-tools')}
              className="group inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg mp-btn-press shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Compare AI Tools</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {AI_TOOLS_BASELINE.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => navigate('ai-tools')}
                className="flex flex-col items-center text-center gap-2.5 p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-[#BFDBFE] dark:hover:border-blue-800 transition-all cursor-pointer"
              >
                <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="md" />
                <div>
                  <p className="text-sm font-bold text-[#0F172A] dark:text-white leading-tight">{tool.name}</p>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5">{tool.company}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </RevealOnScroll>

      {/* OTT Entertainment Showcase */}
      <section className="mp-cv-section bg-white dark:bg-slate-900 border-y border-[#E2E8F0] dark:border-slate-800 py-16 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <RevealOnScroll>
            <SectionHeader
              title="Trending Movies"
              subtitle="Authorized demo entries with poster previews, watchlists, and sample playback."
              actionLabel="Browse Entertainment"
              onAction={() => navigate('entertainment')}
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {trendingMovies.map((title) => (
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
          </RevealOnScroll>

          <RevealOnScroll>
            <SectionHeader
              title="Popular Web Series"
              subtitle="Explore multi-episode seasons and resume playback seamlessly."
              actionLabel="View All Series"
              onAction={() => navigate('entertainment')}
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {popularSeries.map((title) => (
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
          </RevealOnScroll>
        </div>
      </section>

      {/* Recently Added */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Recently Added Products"
          subtitle="Latest catalog additions across appliances, finance, and consumer devices."
          actionLabel="Search Everything"
          onAction={() => navigate('search')}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {recentAdded.map((item) => (
            <CatalogPreviewCard
              key={item.id}
              item={item}
              meta={`${item.brandOrProvider} · ${item.verificationStatus === 'verified' ? 'Verified' : 'Demo Data'}`}
              inCompare={compareIds.includes(item.id)}
              onCompare={() => toggleCompare(item.id)}
              onOpen={() => openItemDetail(item)}
            />
          ))}
        </div>
      </RevealOnScroll>

      {/* Buying Guides, Explainers & Editorial Templates */}
      <RevealOnScroll className="mp-cv-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Buying Guides, News & Reviews"
          subtitle="Evergreen editorial frameworks to evaluate specs critically — zero fabricated reviews or fake ratings."
          actionLabel="Explore Guides Hub"
          onAction={() => navigate('guides')}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {EDITORIAL_ARTICLES.slice(0, 3).map((guide) => {
            const cat = getCategoryBySlug(guide.categorySlug);
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => navigate('guides')}
                className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl overflow-hidden flex flex-col justify-between mp-card-interactive cursor-pointer"
              >
                <div>
                  <div className="h-36 overflow-hidden">
                    <CategoryThumb
                      slug={guide.categorySlug}
                      name={cat.name}
                      className="h-full w-full"
                      roundedClass="rounded-none"
                      zoomOnHover
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      {guide.kind === 'explainer' ? 'Explainer' : 'Buying Guide'} · {cat.shortName} · Template
                    </p>
                    <h3 className="text-base font-semibold text-[#0F172A] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 leading-snug">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {guide.summary}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Read checklist</span>
                </div>
              </button>
            );
          })}
        </div>
      </RevealOnScroll>

      {/* Honest Deals & Price Intelligence Strip */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-blue-400">
              <Tag className="h-3.5 w-3.5" />
              <span>Deals &amp; Price Intelligence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white">
              Transparent Target-Price Watchlist
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Live merchant discount feeds and historical price graphs show honest “Unavailable” states until authorized APIs are connected. Set local target-price alerts on any catalog item right inside this browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {priceAlerts.length > 0 && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200 font-mono tabular-nums">
                <Bell className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
                {priceAlerts.length} active {priceAlerts.length === 1 ? 'alert' : 'alerts'}
              </span>
            )}
            <button
              type="button"
              onClick={() => navigate('deals')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#172554] dark:bg-blue-600 hover:bg-[#1E3A8A] dark:hover:bg-blue-500 text-white text-sm font-semibold rounded-lg mp-btn-press cursor-pointer"
            >
              <span>Open Deals &amp; Price Watch</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </RevealOnScroll>

      {/* Why Choose MyPlatform */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-8">Why Choose MyPlatform?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 hover:shadow-md transition-shadow">
            <Layers className="h-6 w-6 text-[#2563EB] dark:text-blue-400 mb-3" />
            <h3 className="text-lg font-semibold text-[#0F172A] dark:text-white">Dynamic Category Schemas</h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
              Every product type uses tailored specifications — never one rigid table across smartphones, insurance policies, and broadband plans.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 hover:shadow-md transition-shadow">
            <Shield className="h-6 w-6 text-[#2563EB] dark:text-blue-400 mb-3" />
            <h3 className="text-lg font-semibold text-[#0F172A] dark:text-white">Honest Source Attribution</h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
              Every record displays source name, verification status, last-updated date, and regulatory disclaimers for finance and insurance categories.
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 hover:shadow-md transition-shadow">
            <Film className="h-6 w-6 text-[#2563EB] dark:text-blue-400 mb-3" />
            <h3 className="text-lg font-semibold text-[#0F172A] dark:text-white">Unified Comparison & OTT</h3>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed">
              Manage saved comparisons, favourite products, watchlists, and playback history from a single secure account dashboard.
            </p>
          </div>
        </div>
      </RevealOnScroll>

      {/* FAQs */}
      <RevealOnScroll className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-white mb-6">Frequently Asked Questions</h2>
        <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl overflow-hidden">
          {FAQS.map((faq, idx) => {
            const expanded = openFaq === idx;
            const panelId = `faq-panel-${idx}`;
            const btnId = `faq-btn-${idx}`;
            return (
              <div key={faq.q}>
                <button
                  id={btnId}
                  type="button"
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-[#0F172A] dark:text-white">{faq.q}</span>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0" />
                  )}
                </button>
                {expanded && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className="px-6 pb-5 text-sm text-[#64748B] dark:text-slate-300 leading-relaxed animate-page-in"
                  >
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </RevealOnScroll>

      {/* Strong Bottom Call-to-Action */}
      <RevealOnScroll className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden bg-[#172554] text-white rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#1E3A8A]">
          <div aria-hidden="true" className="absolute inset-0 hero-grid-bg opacity-20 pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">Ready to compare your next upgrade?</h2>
            <p className="text-sm text-blue-100/90 mt-2 leading-relaxed">
              Launch side-by-side matrices across all {CATEGORIES.length} categories or build your personal OTT watchlist with free Firebase sync.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('compare', { category: 'smartphones' })}
              className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Start Comparing
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Contact Team
            </button>
          </div>
        </div>
      </RevealOnScroll>
    </div>
  );
};

const SectionHeader: React.FC<{
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}> = React.memo(({ title, subtitle, actionLabel, onAction }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
    <div>
      <h2 className="text-2xl font-bold text-[#0F172A] dark:text-white">{title}</h2>
      <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">{subtitle}</p>
    </div>
    <button
      type="button"
      onClick={onAction}
      className="group text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
    >
      <span>{actionLabel}</span>
      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </button>
  </div>
));
SectionHeader.displayName = 'SectionHeader';

const CatalogPreviewCard: React.FC<{
  item: CatalogItem;
  meta: string;
  inCompare: boolean;
  onCompare: () => void;
  onOpen: () => void;
}> = React.memo(({ item, meta, inCompare, onCompare, onOpen }) => (
  <article
    className={`group bg-white dark:bg-slate-900 rounded-xl p-4 flex flex-col justify-between mp-card-interactive border ${
      inCompare
        ? 'border-[#2563EB]/55 dark:border-blue-500/60 ring-1 ring-[#2563EB]/20'
        : 'border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 dark:hover:border-blue-500/50'
    }`}
  >
    <div>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View details for ${item.title}`}
        className="w-full text-left cursor-pointer block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
      >
        <ProductVisual item={item} className="h-32 mb-3.5" />
      </button>
      <p className="text-xs text-[#64748B] dark:text-slate-400 mb-1">
        {item.brandOrProvider}
        {item.isDemo ? ' · Demo Data' : ''}
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="text-left text-base font-semibold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 transition-colors leading-snug cursor-pointer"
      >
        {item.title}
      </button>
      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5 line-clamp-2">{meta}</p>
    </div>
    <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
      <span className="font-mono text-base font-bold text-[#0F172A] dark:text-white tabular-nums">
        {formatINR(item.priceInr, item.priceUnit)}
      </span>
      <button
        type="button"
        onClick={onCompare}
        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold mp-btn-press cursor-pointer whitespace-nowrap ${
          inCompare
            ? 'bg-[#DBEAFE] dark:bg-blue-950 text-[#2563EB] dark:text-blue-300'
            : 'bg-[#F8FAFC] dark:bg-slate-800 hover:bg-[#DBEAFE] dark:hover:bg-blue-950/60 text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-300'
        }`}
      >
        {inCompare ? <CheckCircle2 className="h-3.5 w-3.5 animate-bookmark-pop" /> : <Scale className="h-3.5 w-3.5" />}
        <span>{inCompare ? 'Added' : 'Compare'}</span>
      </button>
    </div>
  </article>
));
CatalogPreviewCard.displayName = 'CatalogPreviewCard';
