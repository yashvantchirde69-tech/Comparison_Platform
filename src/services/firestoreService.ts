import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  orderBy,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { CATEGORIES } from '../data/categories';
import { DEMO_CATALOG_ITEMS, DEMO_OTT_TITLES, DEMO_PROVIDERS, DEFAULT_SITE_SETTINGS } from '../data/demoCatalog';
import { ALL_DEMO_CATALOG_ITEMS } from '../data/demoSupplements';
import { slugifyId } from '../lib/validation';
import type {
  AdminLog,
  CatalogItem,
  EnquiryRecord,
  FavouriteItem,
  OttTitle,
  ProviderRecord,
  RecentlyViewedEntry,
  SavedComparison,
  SiteSettings,
  UserProfile,
  WatchHistoryEntry,
  WatchlistEntry,
} from '../types';

const PUBLIC_CACHE_TTL_MS = 60_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const publicCache = new Map<string, CacheEntry<unknown>>();
const inflightReads = new Map<string, Promise<unknown>>();

function readCached<T>(key: string, fetcher: () => Promise<T>, force = false): Promise<T> {
  if (!force) {
    const hit = publicCache.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      return Promise.resolve(hit.value as T);
    }
    const existing = inflightReads.get(key);
    if (existing) return existing as Promise<T>;
  }
  const p = fetcher()
    .then((val) => {
      publicCache.set(key, { value: val, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      inflightReads.delete(key);
      return val;
    })
    .catch((err) => {
      inflightReads.delete(key);
      throw err;
    });
  inflightReads.set(key, p);
  return p;
}

export function invalidatePublicCatalogCache(): void {
  publicCache.clear();
  inflightReads.clear();
}

export async function fetchPublishedCatalog(force = false): Promise<{ items: CatalogItem[]; fromFirestore: boolean }> {
  const path = 'catalogItems';
  return readCached(
    'published-catalog',
    async () => {
      try {
        const q = query(collection(db, path), where('isPublished', '==', true), limit(150));
        const snap = await getDocs(q);
        if (snap.empty) {
          return { items: ALL_DEMO_CATALOG_ITEMS, fromFirestore: false };
        }
        const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CatalogItem, 'id'>) }));
        const coveredSlugs = new Set(items.map((i) => i.categorySlug));
        const fallbackForEmptyCategories = ALL_DEMO_CATALOG_ITEMS.filter(
          (d) => !coveredSlugs.has(d.categorySlug)
        );
        return { items: [...items, ...fallbackForEmptyCategories], fromFirestore: true };
      } catch (err) {
        console.warn('Catalog fallback to local DEMO DATA:', err);
        return { items: ALL_DEMO_CATALOG_ITEMS, fromFirestore: false };
      }
    },
    force
  );
}

export async function fetchAllCatalogForAdmin(): Promise<CatalogItem[]> {
  const path = 'catalogItems';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CatalogItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPublishedOttTitles(force = false): Promise<{ titles: OttTitle[]; fromFirestore: boolean }> {
  const path = 'ottTitles';
  return readCached(
    'published-ott',
    async () => {
      try {
        const q = query(collection(db, path), where('isPublished', '==', true), limit(60));
        const snap = await getDocs(q);
        if (snap.empty) {
          return { titles: DEMO_OTT_TITLES, fromFirestore: false };
        }
        const titles = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OttTitle, 'id'>) }));
        return { titles, fromFirestore: true };
      } catch (err) {
        console.warn('OTT fallback to local DEMO DATA:', err);
        return { titles: DEMO_OTT_TITLES, fromFirestore: false };
      }
    },
    force
  );
}

export async function fetchAllOttForAdmin(): Promise<OttTitle[]> {
  const path = 'ottTitles';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OttTitle, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchProviders(adminAll = false, force = false): Promise<ProviderRecord[]> {
  const path = 'providers';
  const run = async () => {
    try {
      const q = adminAll
        ? query(collection(db, path), limit(100))
        : query(collection(db, path), where('isActive', '==', true), limit(100));
      const snap = await getDocs(q);
      if (snap.empty && !adminAll) return DEMO_PROVIDERS;
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProviderRecord, 'id'>) }));
    } catch (err) {
      if (adminAll) handleFirestoreError(err, OperationType.LIST, path);
      return DEMO_PROVIDERS;
    }
  };
  return adminAll ? run() : readCached('active-providers', run, force);
}

export async function fetchSiteSettings(force = false): Promise<SiteSettings> {
  return readCached(
    'site-settings',
    async () => {
      try {
        const snap = await getDoc(doc(db, 'siteSettings', 'global'));
        if (snap.exists()) {
          return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<SiteSettings>) };
        }
        return DEFAULT_SITE_SETTINGS;
      } catch {
        return DEFAULT_SITE_SETTINGS;
      }
    },
    force
  );
}

export async function saveSiteSettings(settings: Omit<SiteSettings, 'updatedAt'>): Promise<void> {
  const path = 'siteSettings/global';
  try {
    await setDoc(doc(db, 'siteSettings', 'global'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function initializeDemoCatalogInFirestore(adminUid: string, adminEmail: string): Promise<{ items: number; ott: number }> {
  try {
    const batch1 = writeBatch(db);
    for (const cat of CATEGORIES) {
      batch1.set(doc(db, 'categories', cat.id), {
        slug: cat.slug,
        name: cat.name,
        shortName: cat.shortName,
        group: cat.group,
        description: cat.description,
        iconName: cat.iconName,
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
        disclaimer: cat.disclaimer ?? '',
        updatedAt: serverTimestamp(),
      });
    }
    for (const p of DEMO_PROVIDERS) {
      batch1.set(doc(db, 'providers', p.id), {
        name: p.name,
        providerType: p.providerType,
        websiteUrl: p.websiteUrl ?? '',
        isActive: p.isActive,
        updatedAt: serverTimestamp(),
      });
    }
    batch1.set(doc(db, 'siteSettings', 'global'), {
      siteName: DEFAULT_SITE_SETTINGS.siteName,
      tagline: DEFAULT_SITE_SETTINGS.tagline,
      supportEmail: DEFAULT_SITE_SETTINGS.supportEmail,
      currency: DEFAULT_SITE_SETTINGS.currency,
      demoNotice: DEFAULT_SITE_SETTINGS.demoNotice ?? '',
      insuranceDisclaimer: DEFAULT_SITE_SETTINGS.insuranceDisclaimer ?? '',
      creditCardDisclaimer: DEFAULT_SITE_SETTINGS.creditCardDisclaimer ?? '',
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    const batch2 = writeBatch(db);
    for (const item of DEMO_CATALOG_ITEMS) {
      batch2.set(doc(db, 'catalogItems', item.id), {
        categorySlug: item.categorySlug,
        title: item.title,
        brandOrProvider: item.brandOrProvider,
        itemType: item.itemType ?? '',
        priceInr: item.priceInr,
        priceUnit: item.priceUnit ?? '',
        billingPeriod: item.billingPeriod ?? '',
        summary: item.summary,
        pros: item.pros,
        cons: item.cons,
        specs: item.specs,
        tags: item.tags,
        externalUrl: item.externalUrl ?? '',
        sourceName: item.sourceName ?? 'DEMO DATA',
        sourceUrl: item.sourceUrl ?? '',
        lastVerifiedDate: item.lastVerifiedDate ?? '',
        applicableLocation: item.applicableLocation ?? 'Pan India',
        eligibility: item.eligibility ?? '',
        verificationStatus: item.verificationStatus,
        isDemo: item.isDemo,
        isPublished: item.isPublished,
        popularity: item.popularity,
        disclaimer: item.disclaimer ?? '',
        imageKey: item.imageKey ?? '',
        imageUrl: item.imageUrl ?? '',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const title of DEMO_OTT_TITLES) {
      batch2.set(doc(db, 'ottTitles', title.id), {
        type: title.type,
        title: title.title,
        synopsis: title.synopsis,
        genres: title.genres,
        language: title.language,
        releaseYear: title.releaseYear,
        runtimeMinutes: title.runtimeMinutes,
        ratingLabel: title.ratingLabel ?? '',
        isDemo: title.isDemo,
        posterUrl: title.posterUrl ?? '',
        posterTheme: title.posterTheme ?? 'slate',
        videoUrl: title.videoUrl ?? '',
        trailerUrl: title.trailerUrl ?? '',
        platformNote: title.platformNote ?? '',
        seasonsCount: title.seasonsCount ?? 1,
        episodes: title.episodes ?? [],
        isPublished: title.isPublished,
        isTrending: Boolean(title.isTrending),
        isPopular: Boolean(title.isPopular),
        isLatest: Boolean(title.isLatest),
        sourceName: title.sourceName ?? 'MyPlatform Demo Library',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch2.set(doc(db, 'seedMeta', 'state'), {
      seeded: true,
      seededBy: adminUid,
      itemCount: DEMO_CATALOG_ITEMS.length,
      ottCount: DEMO_OTT_TITLES.length,
      seededAt: serverTimestamp(),
    });
    await batch2.commit();

    await recordAdminLog(adminUid, adminEmail, 'INITIALIZE_CATALOG', 'catalogItems', 'state', `Initialized ${DEMO_CATALOG_ITEMS.length} catalog items and ${DEMO_OTT_TITLES.length} OTT titles.`);
    invalidatePublicCatalogCache();
    return { items: DEMO_CATALOG_ITEMS.length, ott: DEMO_OTT_TITLES.length };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seedMeta/state');
  }
}

function shortRandId(): string {
  return Math.random().toString(36).slice(2, 8);
}

export async function recordAdminLog(
  adminUid: string,
  adminEmail: string,
  action: string,
  targetCollection: string,
  targetId: string,
  summary: string
): Promise<void> {
  const id = `log-${Date.now()}-${shortRandId()}`;
  try {
    await setDoc(doc(db, 'adminLogs', id), {
      adminUid,
      adminEmail,
      action: action.slice(0, 100),
      targetCollection: targetCollection.slice(0, 64),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit helper
  }
}

export async function upsertCatalogItem(item: CatalogItem, isNew: boolean, adminUid: string, adminEmail: string): Promise<void> {
  const id = isNew ? slugifyId(`${item.categorySlug}-${item.title}-${Date.now().toString().slice(-4)}`, 96) : item.id;
  const path = `catalogItems/${id}`;
  try {
    const payload = {
      categorySlug: item.categorySlug,
      title: item.title.slice(0, 140),
      brandOrProvider: item.brandOrProvider.slice(0, 80),
      itemType: (item.itemType ?? '').slice(0, 60),
      priceInr: Number(item.priceInr) || 0,
      priceUnit: (item.priceUnit ?? '').slice(0, 40),
      billingPeriod: (item.billingPeriod ?? '').slice(0, 40),
      summary: item.summary.slice(0, 500),
      pros: (item.pros ?? []).slice(0, 10),
      cons: (item.cons ?? []).slice(0, 10),
      specs: item.specs ?? {},
      tags: (item.tags ?? []).slice(0, 10),
      externalUrl: (item.externalUrl ?? '').slice(0, 400),
      sourceName: (item.sourceName ?? '').slice(0, 120),
      sourceUrl: (item.sourceUrl ?? '').slice(0, 400),
      lastVerifiedDate: (item.lastVerifiedDate ?? '').slice(0, 32),
      applicableLocation: (item.applicableLocation ?? 'Pan India').slice(0, 120),
      eligibility: (item.eligibility ?? '').slice(0, 240),
      verificationStatus: item.verificationStatus,
      isDemo: Boolean(item.isDemo),
      isPublished: Boolean(item.isPublished),
      popularity: Number(item.popularity) || 50,
      disclaimer: (item.disclaimer ?? '').slice(0, 500),
      imageKey: (item.imageKey ?? '').slice(0, 80),
      imageUrl: (item.imageUrl ?? '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'catalogItems', id), {
        ...payload,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
      });
      await recordAdminLog(adminUid, adminEmail, 'CREATE_ITEM', 'catalogItems', id, `Created "${item.title}"`);
    } else {
      await updateDoc(doc(db, 'catalogItems', id), payload);
      await recordAdminLog(adminUid, adminEmail, 'UPDATE_ITEM', 'catalogItems', id, `Updated "${item.title}"`);
    }
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCatalogItem(id: string, title: string, adminUid: string, adminEmail: string): Promise<void> {
  const path = `catalogItems/${id}`;
  try {
    await deleteDoc(doc(db, 'catalogItems', id));
    await recordAdminLog(adminUid, adminEmail, 'DELETE_ITEM', 'catalogItems', id, `Deleted "${title}"`);
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertOttTitle(entry: OttTitle, isNew: boolean, adminUid: string, adminEmail: string): Promise<void> {
  const id = isNew ? slugifyId(`ott-${entry.title}-${Date.now().toString().slice(-4)}`, 96) : entry.id;
  const path = `ottTitles/${id}`;
  try {
    const payload = {
      type: entry.type,
      title: entry.title.slice(0, 140),
      synopsis: entry.synopsis.slice(0, 1000),
      genres: (entry.genres ?? []).slice(0, 8),
      language: entry.language.slice(0, 60),
      releaseYear: Number(entry.releaseYear) || 2026,
      runtimeMinutes: Number(entry.runtimeMinutes) || 90,
      ratingLabel: (entry.ratingLabel ?? '').slice(0, 40),
      isDemo: Boolean(entry.isDemo),
      posterUrl: (entry.posterUrl ?? '').slice(0, 500),
      posterTheme: (entry.posterTheme ?? 'slate').slice(0, 40),
      videoUrl: (entry.videoUrl ?? '').slice(0, 500),
      trailerUrl: (entry.trailerUrl ?? '').slice(0, 500),
      platformNote: (entry.platformNote ?? '').slice(0, 200),
      seasonsCount: Number(entry.seasonsCount) || 1,
      episodes: (entry.episodes ?? []).slice(0, 40),
      isPublished: Boolean(entry.isPublished),
      isTrending: Boolean(entry.isTrending),
      isPopular: Boolean(entry.isPopular),
      isLatest: Boolean(entry.isLatest),
      sourceName: (entry.sourceName ?? 'MyPlatform Demo Library').slice(0, 120),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'ottTitles', id), {
        ...payload,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
      });
      await recordAdminLog(adminUid, adminEmail, 'CREATE_OTT', 'ottTitles', id, `Added OTT title "${entry.title}"`);
    } else {
      await updateDoc(doc(db, 'ottTitles', id), payload);
      await recordAdminLog(adminUid, adminEmail, 'UPDATE_OTT', 'ottTitles', id, `Updated OTT title "${entry.title}"`);
    }
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteOttTitle(id: string, title: string, adminUid: string, adminEmail: string): Promise<void> {
  const path = `ottTitles/${id}`;
  try {
    await deleteDoc(doc(db, 'ottTitles', id));
    await recordAdminLog(adminUid, adminEmail, 'DELETE_OTT', 'ottTitles', id, `Deleted OTT title "${title}"`);
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertProvider(provider: ProviderRecord, isNew: boolean, adminUid: string, adminEmail: string): Promise<void> {
  const id = isNew ? slugifyId(`prov-${provider.name}-${Date.now().toString().slice(-3)}`, 96) : provider.id;
  const path = `providers/${id}`;
  try {
    await setDoc(doc(db, 'providers', id), {
      name: provider.name.slice(0, 80),
      providerType: provider.providerType,
      websiteUrl: (provider.websiteUrl ?? '').slice(0, 300),
      isActive: Boolean(provider.isActive),
      updatedAt: serverTimestamp(),
    });
    await recordAdminLog(adminUid, adminEmail, isNew ? 'CREATE_PROVIDER' : 'UPDATE_PROVIDER', 'providers', id, `Saved provider "${provider.name}"`);
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProvider(id: string, name: string, adminUid: string, adminEmail: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'providers', id));
    await recordAdminLog(adminUid, adminEmail, 'DELETE_PROVIDER', 'providers', id, `Deleted provider "${name}"`);
    invalidatePublicCatalogCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `providers/${id}`);
  }
}

export async function submitEnquiry(data: { name: string; email: string; topic: string; message: string }): Promise<string> {
  const id = `enq-${Date.now()}-${shortRandId()}`;
  const path = `enquiries/${id}`;
  try {
    await setDoc(doc(db, 'enquiries', id), {
      name: data.name.slice(0, 100),
      email: data.email.slice(0, 160),
      topic: data.topic.slice(0, 80),
      message: data.message.slice(0, 1500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchEnquiriesAdmin(): Promise<EnquiryRecord[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EnquiryRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(id: string, status: 'new' | 'reviewed' | 'resolved'): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function fetchUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchAdminLogs(): Promise<AdminLog[]> {
  try {
    const q = query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminLog, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'adminLogs');
  }
}

export async function fetchUserWorkspace(uid: string): Promise<{
  savedComparisons: SavedComparison[];
  favourites: FavouriteItem[];
  watchlist: WatchlistEntry[];
  watchHistory: WatchHistoryEntry[];
  recentlyViewed: RecentlyViewedEntry[];
}> {
  try {
    const [cmpSnap, favSnap, wlSnap, whSnap, rvSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'savedComparisons'), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, 'users', uid, 'favourites'), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, 'users', uid, 'watchlist'), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, 'users', uid, 'watchHistory'), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, 'users', uid, 'recentlyViewed'), where('ownerId', '==', uid), limit(30))),
    ]);

    return {
      savedComparisons: cmpSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedComparison, 'id'>) })),
      favourites: favSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FavouriteItem, 'id'>) })),
      watchlist: wlSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WatchlistEntry, 'id'>) })),
      watchHistory: whSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WatchHistoryEntry, 'id'>) })),
      recentlyViewed: rvSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecentlyViewedEntry, 'id'>) })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

export async function saveComparisonDoc(uid: string, categorySlug: string, title: string, items: CatalogItem[]): Promise<string> {
  const id = `cmp-${Date.now()}-${shortRandId()}`;
  const path = `users/${uid}/savedComparisons/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'savedComparisons', id), {
      ownerId: uid,
      categorySlug,
      title: title.slice(0, 140),
      itemIds: items.slice(0, 4).map((i) => i.id),
      itemTitles: items.slice(0, 4).map((i) => i.title.slice(0, 100)),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeSavedComparison(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedComparisons', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/savedComparisons/${id}`);
  }
}

export async function addFavouriteDoc(uid: string, item: CatalogItem): Promise<void> {
  const path = `users/${uid}/favourites/${item.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'favourites', item.id), {
      ownerId: uid,
      itemId: item.id,
      categorySlug: item.categorySlug,
      title: item.title.slice(0, 140),
      brandOrProvider: item.brandOrProvider.slice(0, 80),
      priceInr: Number(item.priceInr) || 0,
      isDemo: Boolean(item.isDemo),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeFavouriteDoc(uid: string, itemId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'favourites', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/favourites/${itemId}`);
  }
}

export async function addWatchlistDoc(uid: string, title: OttTitle): Promise<void> {
  const path = `users/${uid}/watchlist/${title.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'watchlist', title.id), {
      ownerId: uid,
      titleId: title.id,
      title: title.title.slice(0, 140),
      type: title.type,
      language: title.language.slice(0, 60),
      releaseYear: title.releaseYear,
      posterUrl: (title.posterUrl ?? '').slice(0, 500),
      posterTheme: (title.posterTheme ?? 'slate').slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeWatchlistDoc(uid: string, titleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'watchlist', titleId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/watchlist/${titleId}`);
  }
}

export async function upsertWatchHistoryDoc(
  uid: string,
  title: OttTitle,
  progressSeconds: number,
  durationSeconds: number,
  episodeLabel?: string,
  knownExists = false
): Promise<void> {
  const path = `users/${uid}/watchHistory/${title.id}`;
  const ref = doc(db, 'users', uid, 'watchHistory', title.id);
  const updatePayload = {
    progressSeconds: Math.max(0, Math.round(progressSeconds)),
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    episodeLabel: (episodeLabel ?? '').slice(0, 80),
    updatedAt: serverTimestamp(),
  };
  const createPayload = {
    ownerId: uid,
    titleId: title.id,
    title: title.title.slice(0, 140),
    type: title.type,
    posterUrl: (title.posterUrl ?? '').slice(0, 500),
    posterTheme: (title.posterTheme ?? 'slate').slice(0, 40),
    ...updatePayload,
  };
  try {
    if (knownExists) {
      try {
        await updateDoc(ref, updatePayload);
        return;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== 'not-found') throw err;
      }
      await setDoc(ref, createPayload);
    } else {
      await setDoc(ref, createPayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function recordRecentlyViewedDoc(
  uid: string,
  item: CatalogItem,
  knownExists = false
): Promise<void> {
  const path = `users/${uid}/recentlyViewed/${item.id}`;
  const ref = doc(db, 'users', uid, 'recentlyViewed', item.id);
  const updatePayload = {
    viewedAt: serverTimestamp(),
    priceInr: Number(item.priceInr) || 0,
  };
  const createPayload = {
    ownerId: uid,
    itemId: item.id,
    categorySlug: item.categorySlug,
    title: item.title.slice(0, 140),
    brandOrProvider: item.brandOrProvider.slice(0, 80),
    priceInr: Number(item.priceInr) || 0,
    viewedAt: serverTimestamp(),
  };
  try {
    if (knownExists) {
      try {
        await updateDoc(ref, updatePayload);
        return;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== 'not-found') throw err;
      }
      await setDoc(ref, createPayload);
    } else {
      await setDoc(ref, createPayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
