import React, { useState, useEffect } from 'react';
import {
  LogOut,
  Trash2,
  Play,
  Shield,
  ExternalLink,
  Scale,
  Heart,
  Bookmark,
  Clock,
  Eye,
  User,
  Activity,
  Search,
  Tv,
  Bell,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { formatINR, formatRelativeTime, formatSeconds, toTimestampMillis } from '../lib/formatters';
import { getCategoryBySlug } from '../data/categories';
import { profileSchema } from '../lib/validation';
import { getFriendlyErrorMessage } from '../lib/firestoreErrors';
import { BrandMark } from '../components/BrandMark';
import { CategoryThumb } from '../components/CategoryThumb';
import { ProductVisual } from '../components/ProductVisual';
import { MyPlatformLogo } from '../components/MyPlatformLogo';
import { AnimatedCounter, Breadcrumbs } from '../components/MotionPrimitives';
import { BrandedLoader } from '../components/BrandedLoader';

type Tab = 'comparisons' | 'favourites' | 'price-alerts' | 'watchlist' | 'history' | 'viewed' | 'activity' | 'profile';

export const AccountPage: React.FC = () => {
  const { user, profile, authReady, isAdmin, logout, updateUserProfile } = useAuth();
  const {
    savedComparisons,
    favourites,
    watchlist,
    watchHistory,
    recentlyViewed,
    recentOttViewed,
    recentSearches,
    clearSearchHistory,
    notifications,
    priceAlerts,
    removePriceAlert,
    catalogItems,
    ottTitles,
    deleteComparison,
    removeFavouriteById,
    removeWatchlistById,
    navigate,
    openItemDetail,
    openOttDetail,
    startPlayback,
    setAuthModalOpen,
    showToast,
  } = usePlatform();

  const [tab, setTab] = useState<Tab>('comparisons');
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [language, setLanguage] = useState('English');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setCity(profile.preferredCity || '');
      setLanguage(profile.preferredLanguage || 'English');
    }
  }, [profile]);

  const resolveResumeUrl = React.useCallback(
    (titleObj: (typeof ottTitles)[number], episodeLabel?: string) => {
      if (episodeLabel && titleObj.episodes?.length) {
        const ep = titleObj.episodes.find((e) => e.title === episodeLabel);
        if (ep?.videoUrl) return ep.videoUrl;
      }
      return titleObj.videoUrl;
    },
    []
  );

  // Activity-based recommendations derived strictly from the user's own workspace categories
  const recommendedItems = React.useMemo(() => {
    const activeCats = new Set<string>();
    const excludeIds = new Set<string>();
    for (const f of favourites) {
      activeCats.add(f.categorySlug);
      excludeIds.add(f.itemId);
    }
    for (const r of recentlyViewed) {
      activeCats.add(r.categorySlug);
      excludeIds.add(r.itemId);
    }
    for (const c of savedComparisons) {
      activeCats.add(c.categorySlug);
      c.itemIds.forEach((id) => excludeIds.add(id));
    }
    if (activeCats.size === 0) return [];
    return catalogItems
      .filter((i) => activeCats.has(i.categorySlug) && !excludeIds.has(i.id))
      .slice(0, 4);
  }, [catalogItems, favourites, recentlyViewed, savedComparisons]);

  // Must stay above any conditional return to satisfy React Rules of Hooks
  const activityFeed = React.useMemo(() => {
    if (!user) return [];
    const events: {
      id: string;
      label: string;
      detail: string;
      time: unknown;
      ts: number;
      onClick?: () => void;
    }[] = [];

    for (const cmp of savedComparisons) {
      events.push({
        id: `cmp-${cmp.id}`,
        label: 'Saved comparison',
        detail: cmp.title,
        time: cmp.createdAt,
        ts: toTimestampMillis(cmp.createdAt) ?? 0,
        onClick: () => navigate('compare', { category: cmp.categorySlug, compareIds: cmp.itemIds }),
      });
    }
    for (const fav of favourites) {
      events.push({
        id: `fav-${fav.itemId}`,
        label: 'Favourited product',
        detail: `${fav.title} · ${fav.brandOrProvider}`,
        time: fav.createdAt,
        ts: toTimestampMillis(fav.createdAt) ?? 0,
        onClick: () => {
          const full = catalogItems.find((i) => i.id === fav.itemId);
          if (full) openItemDetail(full);
          else navigate('compare', { category: fav.categorySlug });
        },
      });
    }
    for (const wl of watchlist) {
      events.push({
        id: `wl-${wl.titleId}`,
        label: 'Added to watchlist',
        detail: wl.title,
        time: wl.createdAt,
        ts: toTimestampMillis(wl.createdAt) ?? 0,
        onClick: () => {
          const full = ottTitles.find((t) => t.id === wl.titleId);
          if (full) openOttDetail(full);
        },
      });
    }
    for (const wh of watchHistory) {
      events.push({
        id: `wh-${wh.titleId}`,
        label: 'Watched preview',
        detail: wh.episodeLabel ? `${wh.title} (${wh.episodeLabel})` : wh.title,
        time: wh.updatedAt,
        ts: toTimestampMillis(wh.updatedAt) ?? 0,
        onClick: () => {
          const full = ottTitles.find((t) => t.id === wh.titleId);
          if (full) startPlayback(full, resolveResumeUrl(full, wh.episodeLabel), wh.episodeLabel, wh.progressSeconds);
        },
      });
    }
    for (const n of notifications.slice(0, 8)) {
      if (!events.some((e) => e.detail.includes(n.detail) && Math.abs(e.ts - (toTimestampMillis(n.createdAt) ?? 0)) < 60000)) {
        events.push({
          id: `nt-${n.id}`,
          label: n.title,
          detail: n.detail,
          time: n.createdAt,
          ts: toTimestampMillis(n.createdAt) ?? 0,
        });
      }
    }

    return events.sort((a, b) => b.ts - a.ts).slice(0, 20);
  }, [user, savedComparisons, favourites, watchlist, watchHistory, notifications, catalogItems, ottTitles, navigate, openItemDetail, openOttDetail, startPlayback, resolveResumeUrl]);

  if (!authReady) {
    return <BrandedLoader mode="page" label="Loading your workspace…" />;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5 animate-fade-up">
        <div className="flex justify-center">
          <MyPlatformLogo size="md" />
        </div>
        <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Your Personal Workspace
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Sign in to manage saved comparisons, favourite products, OTT watchlists, and playback history across sessions.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer"
        >
          Sign In / Create Account
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    const parsed = profileSchema.safeParse({
      displayName,
      preferredCity: city,
      preferredLanguage: language,
    });
    if (!parsed.success) {
      setErr(parsed.error.issues[0]?.message || 'Invalid profile fields.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile(parsed.data);
      showToast('Profile updated.');
    } catch (error) {
      setErr(getFriendlyErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      showToast('Signed out.');
      navigate('home');
    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'Could not sign out cleanly.'));
    }
  };

  const navItems: { id: Tab; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'comparisons', label: 'Saved Comparisons', count: savedComparisons.length, icon: Scale },
    { id: 'favourites', label: 'Favourites', count: favourites.length, icon: Heart },
    { id: 'price-alerts', label: 'Price Alerts', count: priceAlerts.length, icon: Bell },
    { id: 'watchlist', label: 'Watchlist', count: watchlist.length, icon: Bookmark },
    { id: 'history', label: 'Continue Watching', count: watchHistory.length, icon: Clock },
    { id: 'viewed', label: 'Recently Viewed', count: recentlyViewed.length + recentOttViewed.length, icon: Eye },
    { id: 'activity', label: 'Activity Feed', count: activityFeed.length, icon: Activity },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  const userInitial = (profile?.displayName || user.displayName || user.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'My Account' },
        ]}
      />

      {/* Account Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-12 w-12 rounded-xl bg-[#172554] dark:bg-[#2563EB] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
            {userInitial}
          </div>
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#2563EB] dark:text-blue-400">
              <MyPlatformLogo variant="mark" size="xs" className="h-4 w-4" />
              <span>MyPlatform Workspace</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white truncate">
              {profile?.displayName || user.displayName || 'My Account'}
            </h1>
            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate mt-0.5">
              {user.email}
              {profile?.preferredCity ? ` · ${profile.preferredCity}` : ''}
              {isAdmin ? ' · Administrator' : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#DBEAFE] dark:bg-blue-900/50 text-[#1D4ED8] dark:text-blue-300 hover:bg-[#BFDBFE] dark:hover:bg-blue-900/70 rounded-lg transition-colors cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              <span>Admin Dashboard</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Summary Activity Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Saved Comparisons', value: savedComparisons.length },
          { label: 'Favourite Products', value: favourites.length },
          { label: 'OTT Watchlist', value: watchlist.length },
          { label: 'Continue Watching', value: watchHistory.length },
        ].map((kpi, idx) => (
          <div
            key={kpi.label}
            style={{ animationDelay: `${idx * 45}ms` }}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-xs mp-card-interactive animate-fade-up"
          >
            <p className="text-xs text-[#64748B] dark:text-slate-400">{kpi.label}</p>
            <p className="font-mono text-2xl font-bold text-[#0F172A] dark:text-white mt-1">
              <AnimatedCounter value={kpi.value} />
            </p>
          </div>
        ))}
      </div>

      {/* Quick Shortcuts Bar */}
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mr-1">Quick shortcuts:</span>
        <button
          type="button"
          onClick={() => navigate('compare', { category: 'smartphones' })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300 hover:bg-[#DBEAFE] dark:hover:bg-blue-900/60 cursor-pointer"
        >
          <Scale className="h-3.5 w-3.5" />
          <span>ComparePlan</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('entertainment')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/45 cursor-pointer"
        >
          <Tv className="h-3.5 w-3.5" />
          <span>OTT Hub</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('search')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/45 cursor-pointer"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Smart Search</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('watchlist')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/45 cursor-pointer"
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Watchlist</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('activity')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/45 cursor-pointer"
        >
          <Activity className="h-3.5 w-3.5" />
          <span>Activity</span>
        </button>
      </div>

      {/* Responsive Sidebar Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-24">
          <nav
            aria-label="Account navigation"
            className="flex lg:flex-col gap-1 overflow-x-auto scrollbar-subtle bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-2 shadow-xs"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#DBEAFE] dark:bg-blue-900/40 text-[#1D4ED8] dark:text-blue-300'
                      : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-[#1D4ED8] dark:text-blue-300' : 'text-[#64748B] dark:text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section key={tab} className="flex-1 min-w-0 w-full animate-tab-in">
          {tab === 'comparisons' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Saved Comparisons</h2>
              {savedComparisons.length === 0 ? (
                <EmptyBox
                  text="No saved comparisons yet."
                  cta="Start Comparing"
                  onClick={() => navigate('compare')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedComparisons.map((cmp) => {
                    const cat = getCategoryBySlug(cmp.categorySlug);
                    return (
                      <div
                        key={cmp.id}
                        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/40 dark:hover:border-blue-500/40 rounded-xl p-5 flex flex-col justify-between gap-4 mp-card-interactive"
                      >
                        <div>
                          <p className="text-xs text-[#64748B] dark:text-slate-400">{cat.name}</p>
                          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white mt-0.5">
                            {cmp.title}
                          </h3>
                          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-2">
                            {cmp.itemTitles.join(' vs ')}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() =>
                              navigate('compare', { category: cmp.categorySlug, compareIds: cmp.itemIds })
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Open Comparison</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteComparison(cmp.id)}
                            className="inline-flex items-center gap-1 text-xs text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'favourites' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Favourite Products & Plans</h2>
              {favourites.length === 0 ? (
                <EmptyBox
                  text="No favourite products saved yet."
                  cta="Explore Catalog"
                  onClick={() => navigate('compare')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {favourites.map((fav) => {
                    const fullItem = catalogItems.find((i) => i.id === fav.itemId);
                    return (
                      <div
                        key={fav.itemId}
                        className="group bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/40 dark:hover:border-blue-500/40 rounded-xl p-4 flex flex-col justify-between gap-3.5 mp-card-interactive"
                      >
                        <div className="space-y-3">
                          {fullItem ? (
                            <ProductVisual item={fullItem} className="h-28" />
                          ) : (
                            <CategoryThumb slug={fav.categorySlug} name={fav.title} className="h-28" />
                          )}
                          <div>
                            <div className="flex items-center gap-2 mb-1.5">
                              <BrandMark name={fav.brandOrProvider} size="xs" />
                              <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                                {fav.brandOrProvider} · {getCategoryBySlug(fav.categorySlug).shortName}
                                {fav.isDemo ? ' · Demo' : ''}
                              </p>
                            </div>
                            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white leading-snug">
                              {fav.title}
                            </h3>
                            <p className="font-mono text-base font-bold tabular-nums text-[#0F172A] dark:text-white mt-1.5">
                              {formatINR(fav.priceInr)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              if (fullItem) openItemDetail(fullItem);
                              else navigate('compare', { category: fav.categorySlug });
                            }}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeFavouriteById(fav.itemId).catch((e) => showToast(getFriendlyErrorMessage(e)))}
                            className="text-xs text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'watchlist' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">OTT Watchlist</h2>
              {watchlist.length === 0 ? (
                <EmptyBox
                  text="Your OTT watchlist is empty."
                  cta="Browse Entertainment"
                  onClick={() => navigate('entertainment')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {watchlist.map((wl) => {
                    const fullTitle = ottTitles.find((t) => t.id === wl.titleId);
                    return (
                      <div
                        key={wl.titleId}
                        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs"
                      >
                        <div>
                          <p className="text-xs text-[#64748B] dark:text-slate-400">
                            {wl.type === 'series' ? 'Web Series' : 'Movie'}
                            {wl.releaseYear ? ` · ${wl.releaseYear}` : ''}
                            {wl.language ? ` · ${wl.language}` : ''}
                          </p>
                          <h3 className="text-base font-semibold text-[#0F172A] dark:text-white mt-0.5">
                            {wl.title}
                          </h3>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
                          <button
                            type="button"
                            disabled={!fullTitle}
                            onClick={() => fullTitle && openOttDetail(fullTitle)}
                            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
                          >
                            {fullTitle ? 'Open Title' : 'Unavailable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void removeWatchlistById(wl.titleId).catch((e) => showToast(getFriendlyErrorMessage(e)))}
                            className="text-xs text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Continue Watching</h2>
              {watchHistory.length === 0 ? (
                <EmptyBox
                  text="No playback history recorded yet."
                  cta="Watch a Demo Preview"
                  onClick={() => navigate('entertainment')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {watchHistory.map((h) => {
                    const fullTitle = ottTitles.find((t) => t.id === h.titleId);
                    const pct =
                      h.durationSeconds > 0
                        ? Math.min(100, Math.round((h.progressSeconds / h.durationSeconds) * 100))
                        : 0;
                    return (
                      <div
                        key={h.titleId}
                        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-3 shadow-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-[#64748B] dark:text-slate-400">
                              {h.episodeLabel || (h.type === 'series' ? 'Series' : 'Movie')}
                            </p>
                            <h3 className="text-base font-semibold text-[#0F172A] dark:text-white truncate">
                              {h.title}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              fullTitle &&
                              startPlayback(fullTitle, resolveResumeUrl(fullTitle, h.episodeLabel), h.episodeLabel, h.progressSeconds)
                            }
                            disabled={!fullTitle}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            <span>Resume</span>
                          </button>
                        </div>
                        <div className="h-1.5 bg-[#E2E8F0] dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-[#2563EB]" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                          {formatSeconds(h.progressSeconds)} / {formatSeconds(h.durationSeconds)} ({pct}%)
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'viewed' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  Recently Viewed Products ({recentlyViewed.length})
                </h2>
                {recentlyViewed.length === 0 ? (
                  <EmptyBox
                    text="You haven't opened any product details yet."
                    cta="Browse Products"
                    onClick={() => navigate('compare')}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {recentlyViewed.map((rv) => {
                      const fullItem = catalogItems.find((i) => i.id === rv.itemId);
                      return (
                        <button
                          key={rv.itemId}
                          type="button"
                          disabled={!fullItem}
                          onClick={() => fullItem && openItemDetail(fullItem)}
                          className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 dark:hover:border-blue-500/45 rounded-xl p-4 mp-card-interactive cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-3.5"
                        >
                          <div className="h-16 w-20 shrink-0 rounded-md overflow-hidden">
                            {fullItem ? (
                              <ProductVisual item={fullItem} className="h-full" showBrandBadge={false} zoomOnHover={true} compact />
                            ) : (
                              <CategoryThumb slug={rv.categorySlug} name={rv.title} className="h-full w-full" zoomOnHover={false} roundedClass="rounded-md" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">{rv.brandOrProvider}</p>
                            <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">{rv.title}</p>
                            <p className="font-mono text-sm font-bold text-[#2563EB] dark:text-blue-400 tabular-nums mt-1">
                              {formatINR(rv.priceInr)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                  Recently Viewed Movies & Series ({recentOttViewed.length})
                </h2>
                {recentOttViewed.length === 0 ? (
                  <EmptyBox
                    text="You haven't opened any movies or web series yet."
                    cta="Browse Entertainment"
                    onClick={() => navigate('entertainment')}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {recentOttViewed.map((entry) => {
                      const fullTitle = ottTitles.find((t) => t.id === entry.titleId);
                      return (
                        <button
                          key={entry.titleId}
                          type="button"
                          disabled={!fullTitle}
                          onClick={() => fullTitle && openOttDetail(fullTitle)}
                          className="text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 dark:hover:border-blue-500/45 rounded-xl p-5 shadow-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs text-[#64748B] dark:text-slate-400">
                              {entry.type === 'series' ? 'Web Series' : 'Movie'} · {entry.language} · {entry.releaseYear}
                            </p>
                            <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">
                              {entry.title}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 shrink-0">
                            {formatRelativeTime(entry.viewedAt)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Recent Account Activity</h2>
                {activityFeed.length === 0 ? (
                  <EmptyBox
                    text="No account activity recorded yet. Start comparing or saving items to see your timeline."
                    cta="Explore ComparePlan"
                    onClick={() => navigate('compare')}
                  />
                ) : (
                  <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl divide-y divide-[#E2E8F0] dark:divide-slate-800 shadow-xs overflow-hidden">
                    {activityFeed.map((ev) => (
                      <div
                        key={ev.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">{ev.label}</p>
                          {ev.onClick ? (
                            <button
                              type="button"
                              onClick={ev.onClick}
                              className="text-sm font-medium text-[#0F172A] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-400 truncate block max-w-full cursor-pointer text-left"
                            >
                              {ev.detail}
                            </button>
                          ) : (
                            <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100 truncate">{ev.detail}</p>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 shrink-0">
                          {formatRelativeTime(ev.time)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {recentSearches.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">Recent Searches</h3>
                    <button
                      type="button"
                      onClick={clearSearchHistory}
                      className="text-xs text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => navigate('search', { query: term })}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/50 cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'price-alerts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                    Target-Price Watchlist ({priceAlerts.length})
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Stored locally in this browser. Live automated merchant price-drop emails require an authorized price feed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('deals')}
                  className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Open Deals &amp; Price Watch
                </button>
              </div>
              {priceAlerts.length === 0 ? (
                <EmptyBox
                  text="No target-price alerts saved yet. Open any product detail card to start watching a target INR price."
                  cta="Explore Deals & Price Watch"
                  onClick={() => navigate('deals')}
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {priceAlerts.map((alert) => {
                    const liveItem = catalogItems.find((i) => i.id === alert.itemId);
                    const currentPrice = liveItem ? liveItem.priceInr : alert.currentPriceInr;
                    const met = currentPrice <= alert.targetPriceInr;
                    return (
                      <div
                        key={alert.itemId}
                        className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                            {getCategoryBySlug(alert.categorySlug).shortName} · {alert.brandOrProvider}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (liveItem) openItemDetail(liveItem);
                              else navigate('compare', { category: alert.categorySlug });
                            }}
                            className="text-sm font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] truncate block cursor-pointer"
                          >
                            {alert.itemTitle}
                          </button>
                          <p className="text-xs font-mono tabular-nums mt-1 text-[#475569] dark:text-slate-300">
                            Listed {formatINR(currentPrice, alert.priceUnit)} · Target{' '}
                            <span className={met ? 'text-[#16A34A] dark:text-emerald-400 font-bold' : 'text-[#2563EB] dark:text-blue-400 font-bold'}>
                              {formatINR(alert.targetPriceInr, alert.priceUnit)}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePriceAlert(alert.itemId)}
                          aria-label={`Remove alert for ${alert.itemTitle}`}
                          className="p-2 text-[#64748B] hover:text-[#DC2626] dark:hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-lg bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Profile Preferences</h2>
              <div>
                <label htmlFor="profile-display-name" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Display name
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label htmlFor="profile-city" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Preferred city (India)
                </label>
                <input
                  id="profile-city"
                  type="text"
                  maxLength={80}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Mumbai, Bengaluru, Delhi..."
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-500 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label htmlFor="profile-language" className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1.5">
                  Preferred language
                </label>
                <select
                  id="profile-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                  <option value="Tamil">Tamil</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Malayalam">Malayalam</option>
                  <option value="Kannada">Kannada</option>
                  <option value="Bengali">Bengali</option>
                </select>
              </div>
              {err && <p className="text-xs text-[#DC2626] dark:text-red-400">{err}</p>}
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {/* Recommendations strictly derived from the user's own workspace activity */}
          {recommendedItems.length > 0 && (
            <div className="pt-6 mt-6 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white">
                  More in Categories You Browsed
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Suggested solely from your saved comparisons, favourites, and recently viewed categories.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {recommendedItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openItemDetail(item)}
                    className="text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl p-3 flex flex-col gap-2 cursor-pointer"
                  >
                    <div className="h-24 rounded-md overflow-hidden">
                      <ProductVisual item={item} className="h-full" showBrandBadge={false} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                        {getCategoryBySlug(item.categorySlug).shortName} · {item.brandOrProvider}
                      </p>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">{item.title}</p>
                      <p className="text-xs font-mono font-bold text-[#2563EB] dark:text-blue-400 tabular-nums mt-0.5">
                        {formatINR(item.priceInr, item.priceUnit)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const EmptyBox: React.FC<{ text: string; cta: string; onClick: () => void }> = ({ text, cta, onClick }) => (
  <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center space-y-3 shadow-xs">
    <p className="text-sm text-[#64748B] dark:text-slate-400">{text}</p>
    <button
      type="button"
      onClick={onClick}
      className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
    >
      {cta}
    </button>
  </div>
);
