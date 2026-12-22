import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  fetchPublishedCatalog,
  fetchPublishedOttTitles,
  fetchProviders,
  fetchSiteSettings,
  fetchUserWorkspace,
  saveComparisonDoc,
  removeSavedComparison,
  addFavouriteDoc,
  removeFavouriteDoc,
  addWatchlistDoc,
  removeWatchlistDoc,
  upsertWatchHistoryDoc,
  recordRecentlyViewedDoc,
} from '../services/firestoreService';
import { CATEGORIES } from '../data/categories';
import { DEFAULT_SITE_SETTINGS, DEMO_OTT_TITLES, DEMO_PROVIDERS } from '../data/demoCatalog';
import { ALL_DEMO_CATALOG_ITEMS } from '../data/demoSupplements';
import { applyRouteSeo } from '../lib/seo';
import type {
  AppNotification,
  AppPage,
  CatalogItem,
  CategorySlug,
  FavouriteItem,
  NotificationKind,
  OttTitle,
  PriceAlertEntry,
  ProviderRecord,
  RecentComparisonEntry,
  RecentOttEntry,
  RecentlyViewedEntry,
  SavedComparison,
  SiteSettings,
  WatchHistoryEntry,
  WatchlistEntry,
} from '../types';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}

interface PlatformContextValue {
  page: AppPage;
  activeCategory: CategorySlug;
  brandFilterHint: string;
  setBrandFilterHint: (brand: string) => void;
  globalQuery: string;
  navigate: (nextPage: AppPage, opts?: { category?: CategorySlug; brand?: string; query?: string; compareIds?: string[]; ottId?: string }) => void;
  setActiveCategory: (slug: CategorySlug) => void;
  setGlobalQuery: (q: string) => void;
  catalogItems: CatalogItem[];
  ottTitles: OttTitle[];
  providers: ProviderRecord[];
  siteSettings: SiteSettings;
  catalogLoading: boolean;
  catalogSource: 'firestore' | 'demo';
  ottSource: 'firestore' | 'demo';
  refreshCatalog: (force?: boolean) => Promise<void>;
  compareIds: string[];
  toggleCompare: (itemId: string) => { ok: boolean; message?: string };
  setCompareIdsDirect: (ids: string[]) => void;
  removeCompare: (itemId: string) => void;
  clearCompare: () => void;
  selectedItem: CatalogItem | null;
  openItemDetail: (item: CatalogItem | null) => void;
  selectedOtt: OttTitle | null;
  openOttDetail: (title: OttTitle | null) => void;
  playingVideo: { title: OttTitle; videoUrl: string; episodeLabel?: string; startAt?: number } | null;
  startPlayback: (title: OttTitle, videoUrl?: string, episodeLabel?: string, startAt?: number) => void;
  closePlayback: () => void;
  savedComparisons: SavedComparison[];
  favourites: FavouriteItem[];
  watchlist: WatchlistEntry[];
  watchHistory: WatchHistoryEntry[];
  recentlyViewed: RecentlyViewedEntry[];
  recentOttViewed: RecentOttEntry[];
  recentComparisons: RecentComparisonEntry[];
  recordRecentComparison: (categorySlug: CategorySlug, items: CatalogItem[]) => void;
  priceAlerts: PriceAlertEntry[];
  addPriceAlert: (item: CatalogItem, targetPriceInr: number) => void;
  removePriceAlert: (itemId: string) => void;
  recentSearches: string[];
  recordSearchQuery: (query: string) => void;
  clearSearchHistory: () => void;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  pushNotification: (
    title: string,
    detail: string,
    kind: NotificationKind,
    target?: { page?: AppPage; category?: CategorySlug; ottId?: string }
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  saveCurrentComparison: (customTitle: string, items: CatalogItem[]) => Promise<void>;
  deleteComparison: (id: string) => Promise<void>;
  toggleFavourite: (item: CatalogItem) => Promise<boolean>;
  removeFavouriteById: (itemId: string) => Promise<void>;
  toggleWatchlist: (title: OttTitle) => Promise<boolean>;
  removeWatchlistById: (titleId: string) => Promise<void>;
  saveWatchProgress: (title: OttTitle, progressSeconds: number, durationSeconds: number, episodeLabel?: string) => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();

  const [page, setPage] = useState<AppPage>('home');
  const [activeCategory, setActiveCategory] = useState<CategorySlug>('smartphones');
  const [brandFilterHint, setBrandFilterHint] = useState<string>('all');
  const [globalQuery, setGlobalQuery] = useState('');

  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(ALL_DEMO_CATALOG_ITEMS);
  const [ottTitles, setOttTitles] = useState<OttTitle[]>(DEMO_OTT_TITLES);
  const [providers, setProviders] = useState<ProviderRecord[]>(DEMO_PROVIDERS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSource, setCatalogSource] = useState<'firestore' | 'demo'>('demo');
  const [ottSource, setOttSource] = useState<'firestore' | 'demo'>('demo');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [selectedOtt, setSelectedOtt] = useState<OttTitle | null>(null);
  const [playingVideo, setPlayingVideo] = useState<{
    title: OttTitle;
    videoUrl: string;
    episodeLabel?: string;
    startAt?: number;
  } | null>(null);

  const [savedComparisons, setSavedComparisons] = useState<SavedComparison[]>([]);
  const [favourites, setFavourites] = useState<FavouriteItem[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryEntry[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedEntry[]>([]);
  const [recentOttViewed, setRecentOttViewed] = useState<RecentOttEntry[]>([]);
  const [recentComparisons, setRecentComparisons] = useState<RecentComparisonEntry[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlertEntry[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const recentViewWriteCacheRef = useRef<Map<string, number>>(new Map());
  const pendingOttIdRef = useRef<string | null>(null);

  const storageScope = user?.uid ?? 'guest';
  const notifKey = `myplatform:notif:${storageScope}`;
  const searchesKey = `myplatform:searches:${storageScope}`;
  const recentOttKey = `myplatform:recent-ott:${storageScope}`;
  const recentViewedLocalKey = `myplatform:recent-items:${storageScope}`;
  const recentCompKey = `myplatform:recent-comp:${storageScope}`;
  const priceAlertsKey = `myplatform:price-alerts:${storageScope}`;

  const pushNotification = useCallback(
    (
      title: string,
      detail: string,
      kind: NotificationKind,
      target?: { page?: AppPage; category?: CategorySlug; ottId?: string }
    ) => {
      const entry: AppNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        detail,
        kind,
        createdAt: new Date().toISOString(),
        read: false,
        targetPage: target?.page,
        targetCategory: target?.category,
        targetOttId: target?.ottId,
      };
      setNotifications((prev) => {
        const next = [entry, ...prev].slice(0, 40);
        writeJsonStorage(notifKey, next);
        return next;
      });
    },
    [notifKey]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
        writeJsonStorage(notifKey, next);
        return next;
      });
    },
    [notifKey]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeJsonStorage(notifKey, next);
      return next;
    });
  }, [notifKey]);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
    writeJsonStorage<AppNotification[]>(notifKey, []);
  }, [notifKey]);

  const recordSearchQuery = useCallback(
    (query: string) => {
      const clean = query.trim();
      if (clean.length < 2) return;
      setRecentSearches((prev) => {
        const next = [clean, ...prev.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
        writeJsonStorage(searchesKey, next);
        return next;
      });
    },
    [searchesKey]
  );

  const clearSearchHistory = useCallback(() => {
    setRecentSearches([]);
    writeJsonStorage<string[]>(searchesKey, []);
  }, [searchesKey]);

  const recordRecentComparison = useCallback(
    (categorySlug: CategorySlug, items: CatalogItem[]) => {
      if (items.length < 2) return;
      const sortedIds = [...items.map((i) => i.id)].sort();
      const id = `${categorySlug}:${sortedIds.join('|')}`;
      const entry: RecentComparisonEntry = {
        id,
        categorySlug,
        itemIds: items.map((i) => i.id),
        itemTitles: items.map((i) => i.title),
        viewedAt: new Date().toISOString(),
      };
      setRecentComparisons((prev) => {
        const next = [entry, ...prev.filter((c) => c.id !== id)].slice(0, 8);
        writeJsonStorage(recentCompKey, next);
        return next;
      });
    },
    [recentCompKey]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const addPriceAlert = useCallback(
    (item: CatalogItem, targetPriceInr: number) => {
      const entry: PriceAlertEntry = {
        id: item.id,
        itemId: item.id,
        itemTitle: item.title,
        brandOrProvider: item.brandOrProvider,
        categorySlug: item.categorySlug,
        currentPriceInr: item.priceInr,
        targetPriceInr: Math.max(1, Math.round(targetPriceInr)),
        priceUnit: item.priceUnit,
        isDemo: Boolean(item.isDemo),
        createdAt: new Date().toISOString(),
      };
      setPriceAlerts((prev) => {
        const next = [entry, ...prev.filter((a) => a.itemId !== item.id)].slice(0, 30);
        writeJsonStorage(priceAlertsKey, next);
        return next;
      });
      showToast(`Watching ${item.title} locally.`);
      pushNotification(
        'Target-price alert saved',
        `Local alert set for ${item.title} at ₹${entry.targetPriceInr.toLocaleString('en-IN')}.`,
        'price-alert',
        { page: 'deals', category: item.categorySlug }
      );
    },
    [priceAlertsKey, showToast, pushNotification]
  );

  const removePriceAlert = useCallback(
    (itemId: string) => {
      setPriceAlerts((prev) => {
        const next = prev.filter((a) => a.itemId !== itemId);
        writeJsonStorage(priceAlertsKey, next);
        return next;
      });
      showToast('Price alert removed.');
    },
    [priceAlertsKey, showToast]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.reduce((acc, n) => (n.read ? acc : acc + 1), 0),
    [notifications]
  );

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshCatalog = useCallback(async (force = false) => {
    if (force) setCatalogLoading(true);
    try {
      const [catRes, ottRes, provRes, settingsRes] = await Promise.all([
        fetchPublishedCatalog(force),
        fetchPublishedOttTitles(force),
        fetchProviders(false, force),
        fetchSiteSettings(force),
      ]);
      setCatalogItems(catRes.items);
      setCatalogSource(catRes.fromFirestore ? 'firestore' : 'demo');
      setOttTitles(ottRes.titles);
      setOttSource(ottRes.fromFirestore ? 'firestore' : 'demo');
      setProviders(provRes);
      setSiteSettings(settingsRes);
    } finally {
      if (force) setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    // Hydrate live Firestore data right after first paint so demo content renders immediately
    const timer = window.setTimeout(() => {
      void refreshCatalog(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshCatalog]);

  // Sync dynamic document title, description, canonical URL, and social tags
  useEffect(() => {
    applyRouteSeo(page, activeCategory);
  }, [page, activeCategory]);

  // Hydrate initial route from URL query params / pathname and handle Back/Forward
  useEffect(() => {
    const VALID_PAGES = new Set<AppPage>([
      'home',
      'compare',
      'ai-tools',
      'guides',
      'deals',
      'brands',
      'entertainment',
      'search',
      'about',
      'contact',
      'privacy',
      'terms',
      'account',
      'admin',
    ]);
    const VALID_CATEGORIES = new Set<string>(CATEGORIES.map((c) => c.slug));

    const applyUrl = () => {
      const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
      const params = new URLSearchParams(window.location.search);
      const p = params.get('page');
      const cat = params.get('category');
      const q = params.get('q');
      const items = params.get('compare');
      const ottParam = params.get('ott');

      if (pathname !== '/' && pathname !== '/index.html') {
        setPage('not-found');
        return;
      }

      if (p) {
        if (VALID_PAGES.has(p as AppPage)) {
          setPage(p as AppPage);
        } else {
          setPage('not-found');
        }
      } else {
        setPage('home');
      }

      if (cat && VALID_CATEGORIES.has(cat)) {
        setActiveCategory(cat as CategorySlug);
      }
      if (q !== null) setGlobalQuery(q);
      if (items) {
        setCompareIds(items.split(',').filter(Boolean).slice(0, 4));
      } else if (p === 'compare' && !items) {
        // Leave existing tray intact when navigating back without compare param
      }
      if (ottParam) {
        pendingOttIdRef.current = ottParam;
      }
    };

    applyUrl();
    window.addEventListener('popstate', applyUrl);
    return () => window.removeEventListener('popstate', applyUrl);
  }, []);

  // Resolve shared OTT title once catalog finishes loading
  useEffect(() => {
    const targetId = pendingOttIdRef.current;
    if (!targetId || ottTitles.length === 0) return;
    const match = ottTitles.find((t) => t.id === targetId);
    if (match) {
      setSelectedOtt(match);
      pendingOttIdRef.current = null;
    }
  }, [ottTitles]);

  // Load user private workspace & per-user local activity state when authenticated
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setRecentSearches(readJsonStorage<string[]>(searchesKey, []));
    setRecentOttViewed(readJsonStorage<RecentOttEntry[]>(recentOttKey, []));
    setRecentComparisons(readJsonStorage<RecentComparisonEntry[]>(recentCompKey, []));
    setPriceAlerts(readJsonStorage<PriceAlertEntry[]>(priceAlertsKey, []));

    if (!user) {
      setSavedComparisons([]);
      setFavourites([]);
      setWatchlist([]);
      setWatchHistory([]);
      setRecentlyViewed(readJsonStorage<RecentlyViewedEntry[]>(recentViewedLocalKey, []));
      setPlayingVideo(null);
      recentViewWriteCacheRef.current.clear();
      setNotifications(readJsonStorage<AppNotification[]>(notifKey, []));
      return;
    }

    const storedRaw = (() => {
      try {
        return window.localStorage.getItem(notifKey);
      } catch {
        return null;
      }
    })();
    const existingNotifs = readJsonStorage<AppNotification[]>(notifKey, []);
    setNotifications(existingNotifs);

    fetchUserWorkspace(user.uid)
      .then((ws) => {
        if (cancelled) return;
        setSavedComparisons(ws.savedComparisons);
        setFavourites(ws.favourites);
        setWatchlist(ws.watchlist);
        setWatchHistory(ws.watchHistory);
        setRecentlyViewed(ws.recentlyViewed);

        if (storedRaw === null) {
          const seeded: AppNotification[] = [];
          if (ws.savedComparisons.length > 0 || ws.favourites.length > 0 || ws.watchlist.length > 0) {
            seeded.push({
              id: `welcome-${user.uid.slice(0, 6)}`,
              title: 'Your workspace is synced',
              detail: `${ws.savedComparisons.length} comparisons, ${ws.favourites.length} favourites, and ${ws.watchlist.length} watchlist titles loaded.`,
              kind: 'account',
              createdAt: new Date().toISOString(),
              read: false,
              targetPage: 'account',
            });
          } else {
            seeded.push({
              id: `welcome-${user.uid.slice(0, 6)}`,
              title: 'Welcome to MyPlatform',
              detail: 'Save comparisons, favourite products, and build your OTT watchlist to track activity here.',
              kind: 'account',
              createdAt: new Date().toISOString(),
              read: false,
              targetPage: 'compare',
            });
          }
          setNotifications(seeded);
          writeJsonStorage(notifKey, seeded);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.warn('Workspace load warning:', err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, notifKey, searchesKey, recentOttKey, recentCompKey, priceAlertsKey, recentViewedLocalKey]);

  const navigate = useCallback(
    (
      nextPage: AppPage,
      opts?: { category?: CategorySlug; brand?: string; query?: string; compareIds?: string[]; ottId?: string }
    ) => {
      setPage(nextPage);
      const url = new URL(window.location.href);
      url.pathname = '/';
      url.search = '';
      if (nextPage !== 'home' && nextPage !== 'not-found') {
        url.searchParams.set('page', nextPage);
      }
      if (opts?.category) {
        setActiveCategory(opts.category);
        url.searchParams.set('category', opts.category);
      }
      if (opts?.brand) {
        setBrandFilterHint(opts.brand);
      } else if (nextPage === 'compare' && opts?.category) {
        setBrandFilterHint('all');
      }
      if (opts?.query !== undefined) {
        setGlobalQuery(opts.query);
        if (opts.query.trim()) url.searchParams.set('q', opts.query.trim());
      }
      if (opts?.compareIds) {
        const sliced = opts.compareIds.slice(0, 4);
        setCompareIds(sliced);
        if (sliced.length) url.searchParams.set('compare', sliced.join(','));
      }
      if (opts?.ottId) {
        url.searchParams.set('ott', opts.ottId);
        const match = ottTitles.find((t) => t.id === opts.ottId);
        if (match) setSelectedOtt(match);
      }
      const nextHref = url.toString();
      if (window.location.href !== nextHref) {
        window.history.pushState({}, '', nextHref);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [ottTitles]
  );

  const toggleCompare = useCallback(
    (itemId: string): { ok: boolean; message?: string } => {
      if (compareIds.includes(itemId)) {
        setCompareIds((prev) => prev.filter((id) => id !== itemId));
        return { ok: true, message: 'Removed from comparison tray.' };
      }
      if (compareIds.length >= 4) {
        showToast('You can compare up to 4 items side by side.');
        return { ok: false, message: 'Max 4 items.' };
      }
      const target = catalogItems.find((i) => i.id === itemId);
      if (target && compareIds.length > 0) {
        const first = catalogItems.find((i) => i.id === compareIds[0]);
        if (first && first.categorySlug !== target.categorySlug) {
          setCompareIds([itemId]);
          setActiveCategory(target.categorySlug);
          showToast('Comparison reset to keep categories compatible.');
          return { ok: true };
        }
      }
      if (target) setActiveCategory(target.categorySlug);
      setCompareIds((prev) => [...prev, itemId]);
      showToast('Added to comparison tray.');
      return { ok: true };
    },
    [compareIds, catalogItems, showToast]
  );

  const setCompareIdsDirect = useCallback((ids: string[]) => {
    setCompareIds(ids.slice(0, 4));
  }, []);

  const removeCompare = useCallback((itemId: string) => {
    setCompareIds((prev) => prev.filter((id) => id !== itemId));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const openItemDetail = useCallback(
    (item: CatalogItem | null) => {
      setSelectedItem(item);
      if (!item) return;

      if (user) {
        const cacheKey = `${user.uid}:${item.id}`;
        const lastWritten = recentViewWriteCacheRef.current.get(cacheKey) ?? 0;
        const now = Date.now();
        // Throttle repeat writes for the same product within 5 minutes to stay well within free-tier quotas
        if (now - lastWritten > 5 * 60 * 1000) {
          recentViewWriteCacheRef.current.set(cacheKey, now);
          const knownExists = recentlyViewed.some((r) => r.itemId === item.id);
          void recordRecentlyViewedDoc(user.uid, item, knownExists).catch(() => {
            recentViewWriteCacheRef.current.delete(cacheKey);
          });
        }
      }

      setRecentlyViewed((prev) => {
        const filtered = prev.filter((r) => r.itemId !== item.id);
        const next: RecentlyViewedEntry[] = [
          {
            id: item.id,
            ownerId: user?.uid ?? 'guest',
            itemId: item.id,
            categorySlug: item.categorySlug,
            title: item.title,
            brandOrProvider: item.brandOrProvider,
            priceInr: item.priceInr,
            viewedAt: new Date().toISOString(),
          },
          ...filtered,
        ].slice(0, 20);
        if (!user) {
          writeJsonStorage(recentViewedLocalKey, next);
        }
        return next;
      });
    },
    [user, recentlyViewed, recentViewedLocalKey]
  );

  const openOttDetail = useCallback(
    (title: OttTitle | null) => {
      setSelectedOtt(title);
      if (title) {
        const entry: RecentOttEntry = {
          titleId: title.id,
          title: title.title,
          type: title.type,
          language: title.language,
          releaseYear: title.releaseYear,
          posterUrl: title.posterUrl,
          posterTheme: title.posterTheme,
          viewedAt: new Date().toISOString(),
        };
        setRecentOttViewed((prev) => {
          const next = [entry, ...prev.filter((r) => r.titleId !== title.id)].slice(0, 12);
          writeJsonStorage(recentOttKey, next);
          return next;
        });
      }
    },
    [recentOttKey]
  );

  const startPlayback = useCallback(
    (title: OttTitle, videoUrl?: string, episodeLabel?: string, startAt = 0) => {
      const resolvedUrl = videoUrl || title.videoUrl || '';
      if (!resolvedUrl) {
        showToast('No authorized video stream is configured for this title.');
        return;
      }
      setPlayingVideo({ title, videoUrl: resolvedUrl, episodeLabel, startAt });
      pushNotification(
        `Started watching ${title.title}`,
        episodeLabel ? `Resuming ${episodeLabel}` : 'Added to your Continue Watching history.',
        'playback',
        { page: 'account' }
      );
    },
    [showToast, pushNotification]
  );

  const closePlayback = useCallback(() => {
    setPlayingVideo(null);
  }, []);

  const saveCurrentComparison = useCallback(
    async (customTitle: string, items: CatalogItem[]) => {
      if (!user) {
        setAuthModalOpen(true);
        return;
      }
      const id = await saveComparisonDoc(user.uid, items[0].categorySlug, customTitle, items);
      setSavedComparisons((prev) => [
        {
          id,
          ownerId: user.uid,
          categorySlug: items[0].categorySlug,
          title: customTitle,
          itemIds: items.map((i) => i.id),
          itemTitles: items.map((i) => i.title),
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('Comparison saved to your dashboard.');
      pushNotification(
        'Comparison saved',
        `"${customTitle}" (${items.length} items) saved to your account.`,
        'compare',
        { page: 'compare', category: items[0].categorySlug }
      );
    },
    [user, showToast, pushNotification]
  );

  const deleteComparison = useCallback(
    async (id: string) => {
      if (!user) return;
      const existing = savedComparisons.find((c) => c.id === id);
      await removeSavedComparison(user.uid, id);
      setSavedComparisons((prev) => prev.filter((c) => c.id !== id));
      showToast('Saved comparison removed.');
      if (existing) {
        pushNotification('Comparison removed', `Removed "${existing.title}" from saved comparisons.`, 'compare', {
          page: 'account',
        });
      }
    },
    [user, savedComparisons, showToast, pushNotification]
  );

  const removeFavouriteById = useCallback(
    async (itemId: string) => {
      if (!user) return;
      await removeFavouriteDoc(user.uid, itemId);
      setFavourites((prev) => prev.filter((f) => f.itemId !== itemId));
      showToast('Removed from favourites.');
    },
    [user, showToast]
  );

  const toggleFavourite = useCallback(
    async (item: CatalogItem): Promise<boolean> => {
      if (!user) {
        setAuthModalOpen(true);
        return false;
      }
      const exists = favourites.some((f) => f.itemId === item.id);
      if (exists) {
        await removeFavouriteById(item.id);
        return false;
      }
      await addFavouriteDoc(user.uid, item);
      setFavourites((prev) => [
        {
          id: item.id,
          ownerId: user.uid,
          itemId: item.id,
          categorySlug: item.categorySlug,
          title: item.title,
          brandOrProvider: item.brandOrProvider,
          priceInr: item.priceInr,
          isDemo: item.isDemo,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('Saved to favourites.');
      pushNotification('Added to favourites', `${item.title} (${item.brandOrProvider})`, 'favourite', {
        page: 'account',
      });
      return true;
    },
    [user, favourites, removeFavouriteById, showToast, pushNotification]
  );

  const removeWatchlistById = useCallback(
    async (titleId: string) => {
      if (!user) return;
      await removeWatchlistDoc(user.uid, titleId);
      setWatchlist((prev) => prev.filter((w) => w.titleId !== titleId));
      showToast('Removed from watchlist.');
    },
    [user, showToast]
  );

  const toggleWatchlist = useCallback(
    async (title: OttTitle): Promise<boolean> => {
      if (!user) {
        setAuthModalOpen(true);
        return false;
      }
      const exists = watchlist.some((w) => w.titleId === title.id);
      if (exists) {
        await removeWatchlistById(title.id);
        return false;
      }
      await addWatchlistDoc(user.uid, title);
      setWatchlist((prev) => [
        {
          id: title.id,
          ownerId: user.uid,
          titleId: title.id,
          title: title.title,
          type: title.type,
          language: title.language,
          releaseYear: title.releaseYear,
          posterUrl: title.posterUrl,
          posterTheme: title.posterTheme,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('Added to watchlist.');
      pushNotification('Added to watchlist', `${title.title} (${title.type === 'series' ? 'Web Series' : 'Movie'})`, 'watchlist', {
        page: 'entertainment',
        ottId: title.id,
      });
      return true;
    },
    [user, watchlist, removeWatchlistById, showToast, pushNotification]
  );

  const saveWatchProgress = useCallback(
    async (title: OttTitle, progressSeconds: number, durationSeconds: number, episodeLabel?: string) => {
      if (!user) return;
      try {
        const knownExists = watchHistory.some((w) => w.titleId === title.id);
        await upsertWatchHistoryDoc(user.uid, title, progressSeconds, durationSeconds, episodeLabel, knownExists);
        setWatchHistory((prev) => {
          const rest = prev.filter((w) => w.titleId !== title.id);
          return [
            {
              id: title.id,
              ownerId: user.uid,
              titleId: title.id,
              title: title.title,
              type: title.type,
              posterUrl: title.posterUrl,
              posterTheme: title.posterTheme,
              progressSeconds: Math.round(progressSeconds),
              durationSeconds: Math.round(durationSeconds),
              episodeLabel,
              updatedAt: new Date().toISOString(),
            },
            ...rest,
          ];
        });
      } catch (err) {
        console.warn('Could not save watch progress:', err);
      }
    },
    [user, watchHistory]
  );

  const contextValue = useMemo<PlatformContextValue>(
    () => ({
      page,
      activeCategory,
      brandFilterHint,
      setBrandFilterHint,
      globalQuery,
      navigate,
      setActiveCategory,
      setGlobalQuery,
      catalogItems,
      ottTitles,
      providers,
      siteSettings,
      catalogLoading,
      catalogSource,
      ottSource,
      refreshCatalog,
      compareIds,
      toggleCompare,
      setCompareIdsDirect,
      removeCompare,
      clearCompare,
      selectedItem,
      openItemDetail,
      selectedOtt,
      openOttDetail,
      playingVideo,
      startPlayback,
      closePlayback,
      savedComparisons,
      favourites,
      watchlist,
      watchHistory,
      recentlyViewed,
      recentOttViewed,
      recentComparisons,
      recordRecentComparison,
      priceAlerts,
      addPriceAlert,
      removePriceAlert,
      recentSearches,
      recordSearchQuery,
      clearSearchHistory,
      notifications,
      unreadNotificationsCount,
      pushNotification,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      saveCurrentComparison,
      deleteComparison,
      toggleFavourite,
      removeFavouriteById,
      toggleWatchlist,
      removeWatchlistById,
      saveWatchProgress,
      authModalOpen,
      setAuthModalOpen,
      toast,
      showToast,
    }),
    [
      page,
      activeCategory,
      brandFilterHint,
      globalQuery,
      navigate,
      catalogItems,
      ottTitles,
      providers,
      siteSettings,
      catalogLoading,
      catalogSource,
      ottSource,
      refreshCatalog,
      compareIds,
      toggleCompare,
      setCompareIdsDirect,
      removeCompare,
      clearCompare,
      selectedItem,
      openItemDetail,
      selectedOtt,
      openOttDetail,
      playingVideo,
      startPlayback,
      closePlayback,
      savedComparisons,
      favourites,
      watchlist,
      watchHistory,
      recentlyViewed,
      recentOttViewed,
      recentComparisons,
      recordRecentComparison,
      priceAlerts,
      addPriceAlert,
      removePriceAlert,
      recentSearches,
      recordSearchQuery,
      clearSearchHistory,
      notifications,
      unreadNotificationsCount,
      pushNotification,
      markNotificationRead,
      markAllNotificationsRead,
      clearNotifications,
      saveCurrentComparison,
      deleteComparison,
      toggleFavourite,
      removeFavouriteById,
      toggleWatchlist,
      removeWatchlistById,
      saveWatchProgress,
      authModalOpen,
      toast,
      showToast,
    ]
  );

  return <PlatformContext.Provider value={contextValue}>{children}</PlatformContext.Provider>;
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}
