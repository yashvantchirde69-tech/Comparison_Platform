import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Plus,
  Pencil,
  Trash2,
  Download,
  Upload,
  Database,
  RefreshCw,
  X,
  ShieldAlert,
  LayoutDashboard,
  Package,
  Building2,
  Film,
  Users,
  MessageSquare,
  ScrollText,
  Settings,
  ImageIcon,
  BookOpen,
  Bot,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { useTheme } from '../context/ThemeContext';
import { CATEGORIES, CATEGORY_SECTIONS, getCategoriesBySection, getCategoryBySlug } from '../data/categories';
import { formatINR, formatRelativeTime, exportToCsv, toTimestampMillis } from '../lib/formatters';
import { getFriendlyErrorMessage } from '../lib/firestoreErrors';
import { sanitizeUrl, catalogItemSchema, ottTitleSchema, providerSchema, siteSettingsSchema } from '../lib/validation';
import { BrandMark } from '../components/BrandMark';
import { AdminContentManager } from '../components/AdminContentManager';
import { AdminAiToolsManager } from '../components/AdminAiToolsManager';
import { AnimatedCounter, Breadcrumbs } from '../components/MotionPrimitives';
import { BrandedLoader } from '../components/BrandedLoader';
import {
  initializeDemoCatalogInFirestore,
  fetchAllCatalogForAdmin,
  fetchAllOttForAdmin,
  fetchProviders,
  fetchEnquiriesAdmin,
  fetchUsersAdmin,
  fetchAdminLogs,
  upsertCatalogItem,
  deleteCatalogItem,
  upsertOttTitle,
  deleteOttTitle,
  upsertProvider,
  deleteProvider,
  updateEnquiryStatus,
  saveSiteSettings,
} from '../services/firestoreService';
import type {
  AdminLog,
  CatalogItem,
  CategorySlug,
  EnquiryRecord,
  OttTitle,
  ProviderRecord,
  ProviderType,
  SiteSettings,
  UserProfile,
} from '../types';

type AdminTab = 'overview' | 'catalog' | 'providers' | 'ott' | 'ai-tools' | 'content' | 'users' | 'enquiries' | 'logs' | 'settings';

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export const AdminDashboard: React.FC = () => {
  const { user, isAdmin, authReady } = useAuth();
  const { theme } = useTheme();
  const {
    catalogSource,
    ottSource,
    siteSettings,
    refreshCatalog,
    navigate,
    setAuthModalOpen,
    showToast,
  } = usePlatform();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [busyInit, setBusyInit] = useState(false);
  const [error, setError] = useState('');

  const [items, setItems] = useState<CatalogItem[]>([]);
  const [ottList, setOttList] = useState<OttTitle[]>([]);
  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);

  const [catFilter, setCatFilter] = useState<string>('all');
  const [searchItem, setSearchItem] = useState('');
  const [dateRange, setDateRange] = useState<'all' | '30d' | '7d'>('all');

  const [editingItem, setEditingItem] = useState<{ item: CatalogItem; isNew: boolean } | null>(null);
  const [editingOtt, setEditingOtt] = useState<{ entry: OttTitle; isNew: boolean } | null>(null);
  const [editingProvider, setEditingProvider] = useState<{ provider: ProviderRecord; isNew: boolean } | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [c, o, p, u, e, l] = await Promise.all([
        fetchAllCatalogForAdmin(),
        fetchAllOttForAdmin(),
        fetchProviders(true),
        fetchUsersAdmin(),
        fetchEnquiriesAdmin(),
        fetchAdminLogs(),
      ]);
      setItems(c);
      setOttList(o);
      setProviders(p);
      setUsers(u);
      setEnquiries(e);
      setLogs(l);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (user && isAdmin) {
      void loadAdminData();
    }
  }, [user, isAdmin, loadAdminData]);

  const chartData = useMemo(() => {
    const allCounts = CATEGORIES.map((c) => ({
      name: c.shortName,
      count: items.filter((i) => i.categorySlug === c.slug).length,
    }));
    const populated = allCounts.filter((c) => c.count > 0);
    return populated.length > 0 ? populated : allCounts.slice(0, 12);
  }, [items]);

  const ottGenreData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of ottList) {
      for (const g of entry.genres || []) {
        counts.set(g, (counts.get(g) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [ottList]);

  const popularProducts = useMemo(() => {
    return [...items]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 5);
  }, [items]);

  const featuredOtt = useMemo(() => {
    return [...ottList]
      .sort((a, b) => {
        const score = (x: OttTitle) => (x.isTrending ? 4 : 0) + (x.isPopular ? 2 : 0) + (x.isLatest ? 1 : 0);
        return score(b) - score(a);
      })
      .slice(0, 5);
  }, [ottList]);

  const rangeCutoffMs = useMemo(() => {
    if (dateRange === 'all') return null;
    const days = dateRange === '7d' ? 7 : 30;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [dateRange]);

  const usersInRange = useMemo(() => {
    if (rangeCutoffMs === null) return users;
    return users.filter((u) => {
      const ms = toTimestampMillis(u.createdAt);
      return ms !== null && ms >= rangeCutoffMs;
    });
  }, [users, rangeCutoffMs]);

  const enquiriesInRange = useMemo(() => {
    if (rangeCutoffMs === null) return enquiries;
    return enquiries.filter((e) => {
      const ms = toTimestampMillis(e.createdAt);
      return ms !== null && ms >= rangeCutoffMs;
    });
  }, [enquiries, rangeCutoffMs]);

  const logsInRange = useMemo(() => {
    if (rangeCutoffMs === null) return logs;
    return logs.filter((l) => {
      const ms = toTimestampMillis(l.createdAt);
      return ms !== null && ms >= rangeCutoffMs;
    });
  }, [logs, rangeCutoffMs]);

  const enquiryBreakdown = useMemo(() => {
    const newCount = enquiriesInRange.filter((e) => e.status === 'new').length;
    const reviewedCount = enquiriesInRange.filter((e) => e.status === 'reviewed').length;
    const resolvedCount = enquiriesInRange.filter((e) => e.status === 'resolved').length;
    return { newCount, reviewedCount, resolvedCount };
  }, [enquiriesInRange]);

  const filteredItems = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    return items.filter((item) => {
      if (catFilter !== 'all' && item.categorySlug !== catFilter) return false;
      if (q && !`${item.title} ${item.brandOrProvider} ${item.categorySlug}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, catFilter, searchItem]);

  if (!authReady) {
    return <BrandedLoader mode="page" label="Verifying workspace access…" />;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShieldAlert className="h-10 w-10 text-[#2563EB] dark:text-blue-400 mx-auto" />
        <h1 className="text-2xl font-bold text-[#0F172A] dark:text-white">Admin sign-in required</h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Administrative tools are protected by verified Firebase Authentication and Firestore security rules.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-3">
        <ShieldAlert className="h-10 w-10 text-[#DC2626] dark:text-red-400 mx-auto" />
        <h1 className="text-2xl font-bold text-[#0F172A] dark:text-white">Access restricted</h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400">
          Your account ({user.email}) does not hold verified administrator privileges on this project.
        </p>
      </div>
    );
  }

  const handleInitFirestore = async () => {
    setBusyInit(true);
    setError('');
    try {
      const res = await initializeDemoCatalogInFirestore(user.uid, user.email || 'admin');
      showToast(`Initialized ${res.items} catalog items & ${res.ott} OTT titles in Firestore.`);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusyInit(false);
    }
  };

  const handleSaveCatalogItem = async (item: CatalogItem, isNew: boolean) => {
    setError('');
    try {
      await upsertCatalogItem(item, isNew, user.uid, user.email || 'admin');
      showToast(isNew ? 'Listing created in Firestore.' : 'Listing updated in Firestore.');
      setEditingItem(null);
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      const msg = getFriendlyErrorMessage(err);
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleDeleteItem = async (item: CatalogItem) => {
    setError('');
    try {
      await deleteCatalogItem(item.id, item.title, user.uid, user.email || 'admin');
      setConfirmDeleteKey(null);
      showToast('Listing deleted.');
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    }
  };

  const handleDeleteProvider = async (p: ProviderRecord) => {
    setError('');
    try {
      await deleteProvider(p.id, p.name, user.uid, user.email || 'admin');
      setConfirmDeleteKey(null);
      showToast('Provider deleted.');
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    }
  };

  const handleDeleteOtt = async (o: OttTitle) => {
    setError('');
    try {
      await deleteOttTitle(o.id, o.title, user.uid, user.email || 'admin');
      setConfirmDeleteKey(null);
      showToast('OTT title deleted.');
      await Promise.all([loadAdminData(), refreshCatalog()]);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      'myplatform-catalog.csv',
      ['categorySlug', 'title', 'brandOrProvider', 'priceInr', 'priceUnit', 'verificationStatus', 'isPublished', 'sourceName', 'summary'],
      filteredItems.map((i) => [
        i.categorySlug,
        i.title,
        i.brandOrProvider,
        i.priceInr,
        i.priceUnit || '',
        i.verificationStatus,
        i.isPublished,
        i.sourceName || '',
        i.summary,
      ])
    );
    showToast('Catalog exported as CSV.');
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        setError('CSV must include a header row and at least one data row.');
        return;
      }
      const rows = lines.slice(1).slice(0, 20);
      let imported = 0;
      let skipped = 0;
      for (const row of rows) {
        const cols = parseCsvLine(row).map((c) => c.trim());
        if (cols.length < 4) {
          skipped++;
          continue;
        }
        const rawCategory = cols[0] || 'smartphones';
        const categorySlug = (CATEGORIES.some((c) => c.slug === rawCategory) ? rawCategory : 'smartphones') as CategorySlug;
        const rawPrice = Number(cols[3]);
        const statusRaw = cols[5] === 'verified' ? 'verified' : cols[5] === 'pending' ? 'pending' : 'demo';
        const candidate = {
          categorySlug,
          title: cols[1] || '',
          brandOrProvider: cols[2] || '',
          priceInr: Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : -1,
          priceUnit: cols[4] || '',
          summary: cols[8] || `${cols[2] || ''} ${cols[1] || ''}`.trim(),
          pros: [] as string[],
          cons: [] as string[],
          tags: ['CSV Import'],
          sourceName: cols[7] || 'Admin CSV Import',
          lastVerifiedDate: new Date().toISOString().slice(0, 10),
          applicableLocation: 'Pan India',
          verificationStatus: statusRaw as 'demo' | 'verified' | 'pending',
          isDemo: statusRaw !== 'verified',
          isPublished: cols[6] !== 'false',
          popularity: 50,
        };
        const parsed = catalogItemSchema.safeParse(candidate);
        if (!parsed.success) {
          skipped++;
          continue;
        }
        await upsertCatalogItem(
          {
            ...parsed.data,
            id: '',
            categorySlug,
            specs: {},
            createdBy: user.uid,
          },
          true,
          user.uid,
          user.email || 'admin'
        );
        imported++;
      }
      if (imported === 0 && skipped > 0) {
        setError(`No valid rows imported (${skipped} row${skipped === 1 ? '' : 's'} skipped). Check required columns: categorySlug, title, brandOrProvider, priceInr.`);
      } else {
        showToast(
          skipped > 0
            ? `Imported ${imported} listing${imported === 1 ? '' : 's'} (${skipped} invalid skipped).`
            : `Imported ${imported} listing${imported === 1 ? '' : 's'} into Firestore.`
        );
      }
      if (imported > 0) {
        await Promise.all([loadAdminData(), refreshCatalog()]);
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      e.target.value = '';
    }
  };

  const navItems: { id: AdminTab; label: string; count?: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview & Reports', icon: LayoutDashboard },
    { id: 'catalog', label: 'Products & Plans', count: items.length, icon: Package },
    { id: 'providers', label: 'Providers', count: providers.length, icon: Building2 },
    { id: 'ott', label: 'OTT Content', count: ottList.length, icon: Film },
    { id: 'ai-tools', label: 'AI Tools', icon: Bot },
    { id: 'content', label: 'Editorial & Deals', icon: BookOpen },
    { id: 'users', label: 'Users', count: users.length, icon: Users },
    { id: 'enquiries', label: 'Enquiries', count: enquiries.length, icon: MessageSquare },
    { id: 'logs', label: 'Audit Logs', count: logs.length, icon: ScrollText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isDark = theme === 'dark';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Admin Console' },
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
            Centralized Admin Console
          </p>
          <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
            MyPlatform Management
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">
            Catalog source: {catalogSource === 'firestore' ? 'Cloud Firestore Live' : 'Local Demo Fallback'} · OTT source: {ottSource === 'firestore' ? 'Cloud Firestore Live' : 'Local Demo Fallback'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busyInit}
            onClick={handleInitFirestore}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#172554] dark:bg-blue-600 hover:bg-[#1E3A8A] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Database className="h-3.5 w-3.5" />
            <span>{busyInit ? 'Initializing...' : 'Initialize Demo Catalog in Firestore'}</span>
          </button>
          <button
            type="button"
            onClick={() => void loadAdminData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-200 text-xs font-medium rounded-lg mp-btn-press cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 text-[#DC2626] dark:text-red-400 text-sm rounded-xl">
          {error}
        </div>
      )}

      {/* Modern Sidebar Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-24">
          <nav
            aria-label="Admin sections"
            className="flex lg:flex-col gap-1 overflow-x-auto scrollbar-subtle bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-2 shadow-xs"
          >
            {navItems.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setTab(t.id);
                    setConfirmDeleteKey(null);
                  }}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#DBEAFE] dark:bg-blue-900/40 text-[#1D4ED8] dark:text-blue-300'
                      : 'text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 hover:text-[#0F172A] dark:hover:text-slate-200'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.label}</span>
                  </span>
                  {typeof t.count === 'number' && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active ? 'text-[#1D4ED8] dark:text-blue-300' : 'text-[#64748B] dark:text-slate-400'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section key={tab} className="flex-1 min-w-0 w-full space-y-6 animate-tab-in">
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Analytics Header & Date-Range Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-xs">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Business Analytics Overview
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Computed strictly from live Cloud Firestore documents — zero fabricated metrics.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 rounded-lg self-start">
                  {[
                    { id: 'all', label: 'All Time' },
                    { id: '30d', label: 'Last 30d' },
                    { id: '7d', label: 'Last 7d' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setDateRange(r.id as typeof dateRange)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                        dateRange === r.id
                          ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-xs'
                          : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-slate-200'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard label="Total Registered Users" value={users.length} />
                <StatCard
                  label={dateRange === 'all' ? 'Users With Timestamps' : `New Users (${dateRange})`}
                  value={dateRange === 'all' ? users.filter((u) => toTimestampMillis(u.createdAt) !== null).length : usersInRange.length}
                />
                <StatCard label="Catalog Listings" value={items.length} />
                <StatCard label="Verified Listings" value={items.filter((i) => i.verificationStatus === 'verified').length} />
                <StatCard label="Open Enquiries" value={enquiryBreakdown.newCount} />
                <StatCard label={dateRange === 'all' ? 'Admin Actions Logged' : `Admin Actions (${dateRange})`} value={logsInRange.length} />
                <StatCard label="Published Movies" value={ottList.filter((o) => o.type === 'movie' && o.isPublished).length} />
                <StatCard label="Published Series" value={ottList.filter((o) => o.type === 'series' && o.isPublished).length} />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-fade-up" style={{ animationDelay: '90ms' }}>
                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-white mb-1">
                    Catalog Distribution by Category
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mb-6">
                    Live count of documents stored in Cloud Firestore ({chartData.filter((d) => d.count > 0).length} populated of {CATEGORIES.length} configured categories).
                  </p>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                          interval={0}
                          angle={-25}
                          textAnchor="end"
                          height={64}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                          allowDecimals={false}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                            borderColor: isDark ? '#334155' : '#E2E8F0',
                            color: isDark ? '#F1F5F9' : '#0F172A',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="count" fill="#2563EB" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs">
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-white mb-1">
                    OTT Content by Genre
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mb-6">
                    Actual genre tags across published and draft movies and web series.
                  </p>
                  {ottGenreData.length === 0 ? (
                    <div className="h-72 flex items-center justify-center text-xs text-[#64748B] dark:text-slate-400">
                      No OTT titles loaded yet.
                    </div>
                  ) : (
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ottGenreData} layout="vertical" margin={{ left: 12 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#1E293B' : '#E2E8F0'} />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                            allowDecimals={false}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={84}
                            tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#64748B' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                              borderColor: isDark ? '#334155' : '#E2E8F0',
                              color: isDark ? '#F1F5F9' : '#0F172A',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="count" fill="#172554" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Ranked Real Catalog & OTT Highlights */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      Top Popular Products (Catalog Score)
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Ranked by the popularity field configured on each Firestore listing.
                    </p>
                  </div>
                  {popularProducts.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 py-4">No catalog listings available.</p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {popularProducts.map((p) => (
                        <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0 flex items-center gap-2.5">
                            <BrandMark name={p.brandOrProvider} size="xs" />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0F172A] dark:text-slate-100 truncate">{p.title}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {getCategoryBySlug(p.categorySlug).shortName} · {formatINR(p.priceInr)}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-[#2563EB] dark:text-blue-400 shrink-0 tabular-nums">
                            {p.popularity || 0}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      Featured OTT Titles
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Sorted by actual Trending, Popular, and Latest flags in Firestore.
                    </p>
                  </div>
                  {featuredOtt.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 py-4">No OTT titles available.</p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {featuredOtt.map((o) => {
                        const tags = [
                          o.isTrending ? 'Trending' : '',
                          o.isPopular ? 'Popular' : '',
                          o.isLatest ? 'Latest' : '',
                        ].filter(Boolean);
                        return (
                          <div key={o.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold text-[#0F172A] dark:text-slate-100 truncate">{o.title}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {o.type === 'series' ? 'Web Series' : 'Movie'} · {o.language} · {o.releaseYear}
                              </p>
                            </div>
                            <span className="text-[11px] font-medium text-[#2563EB] dark:text-blue-400 shrink-0">
                              {tags.join(' · ') || 'Standard'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Enquiry Status & Recent Activity + Honest Free-Tier Note */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Enquiries Breakdown ({dateRange === 'all' ? 'All Time' : dateRange})
                  </h3>
                  <div className="space-y-2.5 text-xs">
                    {[
                      { label: 'New / Open', value: enquiryBreakdown.newCount, color: 'bg-[#2563EB]' },
                      { label: 'Reviewed', value: enquiryBreakdown.reviewedCount, color: 'bg-[#172554] dark:bg-blue-400' },
                      { label: 'Resolved', value: enquiryBreakdown.resolvedCount, color: 'bg-[#16A34A]' },
                    ].map((row) => {
                      const total = Math.max(1, enquiriesInRange.length);
                      const pct = Math.round((row.value / total) * 100);
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="text-[#475569] dark:text-slate-300">{row.label}</span>
                            <span className="font-mono font-semibold text-[#0F172A] dark:text-white tabular-nums">
                              {row.value}
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                            <div className={`h-full ${row.color}`} style={{ width: `${enquiriesInRange.length ? pct : 0}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    Recent Platform Activity ({logsInRange.length})
                  </h3>
                  {logsInRange.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-slate-400 py-4">
                      No administrative actions logged in this date range.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {logsInRange.slice(0, 6).map((l) => (
                        <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                          <div className="min-w-0">
                            <span className="font-semibold text-[#0F172A] dark:text-slate-100">{l.action}</span>
                            <span className="text-[#64748B] dark:text-slate-400"> · {l.summary}</span>
                          </div>
                          <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400 shrink-0">
                            {formatRelativeTime(l.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      Category Architecture Directory ({CATEGORIES.length} Categories)
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                      Live Firestore counts only. Categories with 0 Firestore listings automatically display local DEMO DATA publicly until you publish a verified listing.
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  {CATEGORY_SECTIONS.filter((s) => s.id !== 'all').map((sec) => {
                    const secCats = getCategoriesBySection(sec.id);
                    return (
                      <div key={sec.id} className="space-y-2">
                        <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
                          {sec.label} ({secCats.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                          {secCats.map((cat) => {
                            const count = items.filter((i) => i.categorySlug === cat.slug).length;
                            return (
                              <div
                                key={cat.slug}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/70"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 truncate">
                                    {cat.name}
                                  </p>
                                  <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 tabular-nums">
                                    {count} {count === 1 ? 'listing' : 'listings'}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItem({
                                      isNew: true,
                                      item: {
                                        id: '',
                                        categorySlug: cat.slug,
                                        title: '',
                                        brandOrProvider: '',
                                        priceInr: 0,
                                        priceUnit: '',
                                        billingPeriod: 'One-time',
                                        summary: '',
                                        pros: [],
                                        cons: [],
                                        specs: {},
                                        tags: [],
                                        sourceName: '',
                                        lastVerifiedDate: new Date().toISOString().slice(0, 10),
                                        applicableLocation: 'Pan India',
                                        verificationStatus: 'pending',
                                        isDemo: false,
                                        isPublished: true,
                                        popularity: 50,
                                        imageUrl: '',
                                        createdBy: user.uid,
                                      },
                                    });
                                    setTab('catalog');
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-[#2563EB] dark:text-blue-400 hover:bg-[#DBEAFE] dark:hover:bg-blue-950/70 rounded cursor-pointer shrink-0"
                                >
                                  + Add
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#F8FAFC] dark:bg-slate-900/60 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
                <span className="font-semibold text-[#0F172A] dark:text-slate-200">Search & Category View Analytics: </span>
                Cross-user search-query logging and real-time clickstream view counters are intentionally not written on every visitor interaction so MyPlatform stays within the Firebase free Starter Tier write quota. All KPIs above reflect genuine Firestore records only.
              </div>
            </div>
          )}

          {tab === 'catalog' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 shadow-xs">
                <div className="flex flex-wrap gap-2.5">
                  <select
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                    aria-label="Filter listings by category"
                    className="px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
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
                  <input
                    type="text"
                    value={searchItem}
                    onChange={(e) => setSearchItem(e.target.value)}
                    aria-label="Search catalog listings"
                    placeholder="Search title or brand..."
                    className="px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg w-52"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Import CSV</span>
                    <input type="file" accept=".csv" className="hidden" onChange={handleImportCsv} />
                  </label>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingItem({
                        isNew: true,
                        item: {
                          id: '',
                          categorySlug: (catFilter === 'all' ? 'smartphones' : catFilter) as CategorySlug,
                          title: '',
                          brandOrProvider: '',
                          priceInr: 0,
                          priceUnit: '',
                          billingPeriod: 'One-time',
                          summary: '',
                          pros: [],
                          cons: [],
                          specs: {},
                          tags: [],
                          sourceName: '',
                          lastVerifiedDate: new Date().toISOString().slice(0, 10),
                          applicableLocation: 'Pan India',
                          verificationStatus: 'pending',
                          isDemo: false,
                          isPublished: true,
                          popularity: 50,
                          imageUrl: '',
                          createdBy: user.uid,
                        },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Listing</span>
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                    <tr>
                      <th className="p-3.5 font-semibold">Title</th>
                      <th className="p-3.5 font-semibold">Category</th>
                      <th className="p-3.5 font-semibold">Brand / Provider</th>
                      <th className="p-3.5 font-semibold text-right">Price (INR)</th>
                      <th className="p-3.5 font-semibold">Status</th>
                      <th className="p-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-[#64748B] dark:text-slate-400">
                          No Firestore listings found. Click “Initialize Demo Catalog in Firestore” above or add a new listing.
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                          <td className="p-3.5 font-medium text-[#0F172A] dark:text-slate-100">{item.title}</td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400">
                            {getCategoryBySlug(item.categorySlug).shortName}
                          </td>
                          <td className="p-3.5">
                            <BrandMark name={item.brandOrProvider} size="xs" showLabel />
                          </td>
                          <td className="p-3.5 text-right font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                            {formatINR(item.priceInr)}
                          </td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400">
                            {item.isPublished ? 'Published' : 'Hidden'} · {item.verificationStatus}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap space-x-2.5">
                            <button
                              type="button"
                              onClick={() => setEditingItem({ item, isNew: false })}
                              className="text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                              aria-label={`Edit ${item.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5 inline" />
                            </button>
                            {confirmDeleteKey === `item:${item.id}` ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteItem(item)}
                                  className="px-2 py-0.5 text-[11px] font-semibold bg-[#DC2626] text-white rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-1.5 py-0.5 text-[11px] text-[#64748B] dark:text-slate-300 hover:underline cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(`item:${item.id}`)}
                                className="text-[#DC2626] dark:text-red-400 hover:underline cursor-pointer"
                                aria-label={`Delete ${item.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 inline" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'providers' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setEditingProvider({
                      isNew: true,
                      provider: { id: '', name: '', providerType: 'brand', websiteUrl: '', isActive: true },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Provider</span>
                </button>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                    <tr>
                      <th className="p-3.5 font-semibold">Name</th>
                      <th className="p-3.5 font-semibold">Type</th>
                      <th className="p-3.5 font-semibold">Website</th>
                      <th className="p-3.5 font-semibold">Status</th>
                      <th className="p-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {providers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-[#64748B] dark:text-slate-400">
                          No providers found in Firestore yet.
                        </td>
                      </tr>
                    ) : (
                      providers.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                          <td className="p-3.5">
                            <BrandMark name={p.name} size="xs" showLabel />
                          </td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400 capitalize">{p.providerType}</td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400 truncate max-w-[200px]">{p.websiteUrl || '—'}</td>
                          <td className="p-3.5 text-[#475569] dark:text-slate-300">{p.isActive ? 'Active' : 'Inactive'}</td>
                          <td className="p-3.5 text-right whitespace-nowrap space-x-2.5">
                            <button
                              type="button"
                              onClick={() => setEditingProvider({ provider: p, isNew: false })}
                              className="text-[#2563EB] dark:text-blue-400 cursor-pointer"
                              aria-label={`Edit ${p.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5 inline" />
                            </button>
                            {confirmDeleteKey === `prov:${p.id}` ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProvider(p)}
                                  className="px-2 py-0.5 text-[11px] font-semibold bg-[#DC2626] text-white rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-1.5 py-0.5 text-[11px] text-[#64748B] dark:text-slate-300 hover:underline cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(`prov:${p.id}`)}
                                className="text-[#DC2626] dark:text-red-400 cursor-pointer"
                                aria-label={`Delete ${p.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 inline" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'ott' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setEditingOtt({
                      isNew: true,
                      entry: {
                        id: '',
                        type: 'movie',
                        title: '',
                        synopsis: '',
                        genres: ['Drama'],
                        language: 'Hindi',
                        releaseYear: 2026,
                        runtimeMinutes: 110,
                        ratingLabel: 'U/A 13+ · Demo',
                        isDemo: true,
                        posterTheme: 'slate',
                        videoUrl: '',
                        posterUrl: '',
                        isPublished: true,
                        isTrending: false,
                        isPopular: false,
                        isLatest: true,
                        sourceName: 'Authorized Demo Library',
                        createdBy: user.uid,
                      },
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Movie / Series</span>
                </button>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                    <tr>
                      <th className="p-3.5 font-semibold">Title</th>
                      <th className="p-3.5 font-semibold">Type</th>
                      <th className="p-3.5 font-semibold">Language</th>
                      <th className="p-3.5 font-semibold">Year</th>
                      <th className="p-3.5 font-semibold">Status</th>
                      <th className="p-3.5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                    {ottList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-[#64748B] dark:text-slate-400">
                          No OTT titles found in Firestore yet.
                        </td>
                      </tr>
                    ) : (
                      ottList.map((o) => (
                        <tr key={o.id} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                          <td className="p-3.5 font-medium text-[#0F172A] dark:text-slate-100">{o.title}</td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400 capitalize">{o.type}</td>
                          <td className="p-3.5 text-[#475569] dark:text-slate-300">{o.language}</td>
                          <td className="p-3.5 font-mono tabular-nums text-[#0F172A] dark:text-slate-100">{o.releaseYear}</td>
                          <td className="p-3.5 text-[#64748B] dark:text-slate-400">{o.isPublished ? 'Published' : 'Hidden'}</td>
                          <td className="p-3.5 text-right whitespace-nowrap space-x-2.5">
                            <button
                              type="button"
                              onClick={() => setEditingOtt({ entry: o, isNew: false })}
                              className="text-[#2563EB] dark:text-blue-400 cursor-pointer"
                              aria-label={`Edit ${o.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5 inline" />
                            </button>
                            {confirmDeleteKey === `ott:${o.id}` ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteOtt(o)}
                                  className="px-2 py-0.5 text-[11px] font-semibold bg-[#DC2626] text-white rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-1.5 py-0.5 text-[11px] text-[#64748B] dark:text-slate-300 hover:underline cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(`ott:${o.id}`)}
                                className="text-[#DC2626] dark:text-red-400 cursor-pointer"
                                aria-label={`Delete ${o.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5 inline" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-x-auto shadow-xs">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-[#F8FAFC] dark:bg-slate-800/70 border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                  <tr>
                    <th className="p-3.5 font-semibold">Name</th>
                    <th className="p-3.5 font-semibold">Email</th>
                    <th className="p-3.5 font-semibold">City</th>
                    <th className="p-3.5 font-semibold">Language</th>
                    <th className="p-3.5 font-semibold">Joined</th>
                    <th className="p-3.5 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[#64748B] dark:text-slate-400">
                        No registered user profiles found yet.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.uid} className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40">
                        <td className="p-3.5 font-medium text-[#0F172A] dark:text-slate-100">{u.displayName}</td>
                        <td className="p-3.5 text-[#475569] dark:text-slate-300">{u.email}</td>
                        <td className="p-3.5 text-[#64748B] dark:text-slate-400">{u.preferredCity || '—'}</td>
                        <td className="p-3.5 text-[#64748B] dark:text-slate-400">{u.preferredLanguage || 'English'}</td>
                        <td className="p-3.5 text-[#64748B] dark:text-slate-400 font-mono whitespace-nowrap">
                          {formatRelativeTime(u.createdAt)}
                        </td>
                        <td className="p-3.5 text-[#64748B] dark:text-slate-400 capitalize">{u.role}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-3">
              {enquiries.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-slate-400 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 text-center shadow-xs">
                  No enquiries submitted yet.
                </p>
              ) : (
                enquiries.map((enq) => (
                  <div
                    key={enq.id}
                    className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {enq.topic} · {enq.name} ({enq.email})
                      </p>
                      <p className="text-sm text-[#0F172A] dark:text-slate-100 leading-relaxed">{enq.message}</p>
                    </div>
                    <select
                      value={enq.status}
                      aria-label={`Status for enquiry from ${enq.name}`}
                      onChange={async (e) => {
                        const next = e.target.value as 'new' | 'reviewed' | 'resolved';
                        setError('');
                        try {
                          await updateEnquiryStatus(enq.id, next);
                          setEnquiries((prev) => prev.map((x) => (x.id === enq.id ? { ...x, status: next } : x)));
                          showToast('Enquiry status updated.');
                        } catch (err) {
                          setError(getFriendlyErrorMessage(err));
                        }
                      }}
                      className="px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg shrink-0"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'logs' && (
            <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl divide-y divide-[#E2E8F0] dark:divide-slate-800 shadow-xs">
              {logs.length === 0 ? (
                <p className="p-8 text-center text-sm text-[#64748B] dark:text-slate-400">No admin logs yet.</p>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#0F172A] dark:text-slate-100">{l.action}</span>
                      <span className="text-[#64748B] dark:text-slate-400"> · {l.summary}</span>
                    </div>
                    <span className="text-[#64748B] dark:text-slate-400 font-mono">{l.adminEmail}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'ai-tools' && <AdminAiToolsManager />}

          {tab === 'content' && <AdminContentManager />}

          {tab === 'settings' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError('');
                const parsed = siteSettingsSchema.safeParse({
                  siteName: settingsDraft.siteName,
                  tagline: settingsDraft.tagline,
                  supportEmail: settingsDraft.supportEmail,
                  currency: settingsDraft.currency,
                  demoNotice: settingsDraft.demoNotice || '',
                  insuranceDisclaimer: settingsDraft.insuranceDisclaimer || '',
                  creditCardDisclaimer: settingsDraft.creditCardDisclaimer || '',
                });
                if (!parsed.success) {
                  setError(parsed.error.issues[0]?.message || 'Please check your settings values.');
                  return;
                }
                try {
                  await saveSiteSettings(parsed.data);
                  showToast('Website settings saved to Firestore.');
                  await refreshCatalog();
                } catch (err) {
                  setError(getFriendlyErrorMessage(err));
                }
              }}
              className="max-w-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Website Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField label="Site Name" value={settingsDraft.siteName} onChange={(v) => setSettingsDraft({ ...settingsDraft, siteName: v })} />
                <InputField label="Currency" value={settingsDraft.currency} onChange={(v) => setSettingsDraft({ ...settingsDraft, currency: v })} />
              </div>
              <InputField label="Tagline" value={settingsDraft.tagline} onChange={(v) => setSettingsDraft({ ...settingsDraft, tagline: v })} />
              <InputField label="Support Email" value={settingsDraft.supportEmail} onChange={(v) => setSettingsDraft({ ...settingsDraft, supportEmail: v })} />
              <TextareaField label="Demo Notice" value={settingsDraft.demoNotice || ''} onChange={(v) => setSettingsDraft({ ...settingsDraft, demoNotice: v })} />
              <TextareaField label="Insurance Disclaimer" value={settingsDraft.insuranceDisclaimer || ''} onChange={(v) => setSettingsDraft({ ...settingsDraft, insuranceDisclaimer: v })} />
              <TextareaField label="Credit Card Disclaimer" value={settingsDraft.creditCardDisclaimer || ''} onChange={(v) => setSettingsDraft({ ...settingsDraft, creditCardDisclaimer: v })} />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Save Settings
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Catalog Item Editor Modal */}
      {editingItem && (
        <CatalogEditorModal
          initial={editingItem.item}
          isNew={editingItem.isNew}
          onClose={() => setEditingItem(null)}
          onSave={handleSaveCatalogItem}
        />
      )}

      {/* Provider Editor Modal */}
      {editingProvider && (
        <ProviderEditorModal
          initial={editingProvider.provider}
          isNew={editingProvider.isNew}
          onClose={() => setEditingProvider(null)}
          onSave={async (prov, isNew) => {
            setError('');
            try {
              await upsertProvider(prov, isNew, user.uid, user.email || 'admin');
              setEditingProvider(null);
              showToast('Provider saved.');
              await Promise.all([loadAdminData(), refreshCatalog()]);
            } catch (err) {
              const msg = getFriendlyErrorMessage(err);
              setError(msg);
              throw new Error(msg);
            }
          }}
        />
      )}

      {/* OTT Editor Modal */}
      {editingOtt && (
        <OttEditorModal
          initial={editingOtt.entry}
          isNew={editingOtt.isNew}
          onClose={() => setEditingOtt(null)}
          onSave={async (entry, isNew) => {
            setError('');
            try {
              await upsertOttTitle(entry, isNew, user.uid, user.email || 'admin');
              setEditingOtt(null);
              showToast('OTT title saved.');
              await Promise.all([loadAdminData(), refreshCatalog()]);
            } catch (err) {
              const msg = getFriendlyErrorMessage(err);
              setError(msg);
              throw new Error(msg);
            }
          }}
        />
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/40 dark:hover:border-blue-500/40 rounded-xl p-5 mp-card-interactive shadow-xs">
    <p className="text-xs text-[#64748B] dark:text-slate-400">{label}</p>
    <p className="font-mono text-2xl font-bold tabular-nums text-[#0F172A] dark:text-white mt-1">
      <AnimatedCounter value={value} />
    </p>
  </div>
);

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}> = ({ label, value, onChange, type = 'text', placeholder }) => {
  const id = React.useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
      />
    </div>
  );
};

const TextareaField: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({
  label,
  value,
  onChange,
}) => {
  const id = React.useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] dark:focus:border-blue-500"
      />
    </div>
  );
};

const SafeImagePreview: React.FC<{ url?: string; label: string; aspect?: string }> = ({
  url,
  label,
  aspect = 'h-32',
}) => {
  const [failed, setFailed] = useState(false);
  const safe = sanitizeUrl(url);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!safe || failed) {
    return (
      <div className={`w-full ${aspect} rounded-lg border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/50 flex flex-col items-center justify-center text-xs text-[#64748B] dark:text-slate-400 gap-1`}>
        <ImageIcon className="h-5 w-5 opacity-60" />
        <span>{safe && failed ? 'Could not load image preview' : `No ${label.toLowerCase()} preview`}</span>
      </div>
    );
  }

  return (
    <div className={`w-full ${aspect} rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F1F5F9] dark:bg-slate-800`}>
      <img
        src={safe}
        alt={`${label} preview`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};

const CatalogEditorModal: React.FC<{
  initial: CatalogItem;
  isNew: boolean;
  onClose: () => void;
  onSave: (item: CatalogItem, isNew: boolean) => Promise<void>;
}> = ({ initial, isNew, onClose, onSave }) => {
  const [draft, setDraft] = useState<CatalogItem>(initial);
  const [prosText, setProsText] = useState((initial.pros || []).join('\n'));
  const [consText, setConsText] = useState((initial.cons || []).join('\n'));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const categorySelectId = React.useId();
  const verificationSelectId = React.useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const cat = getCategoryBySlug(draft.categorySlug);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Add listing' : 'Edit listing'}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setFormError('');
          const allowedKeys = new Set(cat.specFields.map((f) => f.key));
          const cleanSpecs: Record<string, string | number | boolean> = {};
          for (const [k, v] of Object.entries(draft.specs || {})) {
            if (isNew && !allowedKeys.has(k)) continue;
            if (typeof v === 'string') {
              const trimmed = v.trim();
              if (trimmed !== '') cleanSpecs[k] = trimmed;
            } else if (v !== undefined && v !== null) {
              cleanSpecs[k] = v;
            }
          }
          const candidate = {
            ...draft,
            specs: cleanSpecs,
            pros: prosText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10),
            cons: consText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10),
          };
          const parsed = catalogItemSchema.safeParse(candidate);
          if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message || 'Please check the listing fields.');
            return;
          }
          setSaving(true);
          try {
            await onSave(candidate, isNew);
          } catch (err) {
            setFormError(err instanceof Error ? err.message : getFriendlyErrorMessage(err));
          } finally {
            setSaving(false);
          }
        }}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xl animate-modal-in"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
            {isNew ? 'Add Listing' : 'Edit Listing'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close listing editor" className="p-1 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer">
            <X className="h-5 w-5 text-[#64748B] dark:text-slate-400" />
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-xs text-[#DC2626] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor={categorySelectId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
              Category
            </label>
            <select
              id={categorySelectId}
              value={draft.categorySlug}
              onChange={(e) => {
                const nextSlug = e.target.value as CategorySlug;
                setDraft({
                  ...draft,
                  categorySlug: nextSlug,
                  specs: isNew ? {} : draft.specs,
                });
              }}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
            >
              {CATEGORY_SECTIONS.filter((s) => s.id !== 'all').map((sec) => (
                <optgroup key={sec.id} label={sec.label}>
                  {getCategoriesBySection(sec.id).map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <InputField label="Brand / Provider" value={draft.brandOrProvider} onChange={(v) => setDraft({ ...draft, brandOrProvider: v })} />
        </div>
        <InputField label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <InputField label="Price (INR)" type="number" value={String(draft.priceInr)} onChange={(v) => setDraft({ ...draft, priceInr: Number(v) || 0 })} />
          <InputField label="Price Unit (e.g. /month)" value={draft.priceUnit || ''} onChange={(v) => setDraft({ ...draft, priceUnit: v })} />
          <div>
            <label htmlFor={verificationSelectId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
              Verification
            </label>
            <select
              id={verificationSelectId}
              value={draft.verificationStatus}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  verificationStatus: e.target.value as 'demo' | 'verified' | 'pending',
                  isDemo: e.target.value === 'demo',
                })
              }
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
            >
              <option value="demo">Demo Data</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-3.5 items-end">
          <InputField
            label="Product Image URL (optional, https://)"
            placeholder="https://example.com/product.jpg"
            value={draft.imageUrl || ''}
            onChange={(v) => setDraft({ ...draft, imageUrl: v })}
          />
          <SafeImagePreview url={draft.imageUrl} label="Product image" aspect="h-20" />
        </div>
        <TextareaField label="Summary" value={draft.summary} onChange={(v) => setDraft({ ...draft, summary: v })} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cat.specFields.map((f) => (
            <InputField
              key={f.key}
              label={f.label}
              value={String(draft.specs[f.key] ?? '')}
              onChange={(v) => setDraft({ ...draft, specs: { ...draft.specs, [f.key]: v } })}
            />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextareaField label="Pros (one per line)" value={prosText} onChange={setProsText} />
          <TextareaField label="Cons (one per line)" value={consText} onChange={setConsText} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InputField label="Source Name" value={draft.sourceName || ''} onChange={(v) => setDraft({ ...draft, sourceName: v })} />
          <InputField label="Source URL" value={draft.sourceUrl || ''} onChange={(v) => setDraft({ ...draft, sourceUrl: v })} />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] dark:text-slate-200">
          <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })} />
          <span>Published (visible publicly)</span>
        </label>
        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Listing'}
          </button>
        </div>
      </form>
    </div>
  );
};

const ProviderEditorModal: React.FC<{
  initial: ProviderRecord;
  isNew: boolean;
  onClose: () => void;
  onSave: (p: ProviderRecord, isNew: boolean) => Promise<void>;
}> = ({ initial, isNew, onClose, onSave }) => {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const typeSelectId = React.useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Add provider' : 'Edit provider'}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setFormError('');
          const parsed = providerSchema.safeParse({
            name: draft.name,
            providerType: draft.providerType,
            websiteUrl: draft.websiteUrl?.trim() ? draft.websiteUrl.trim() : '',
            isActive: draft.isActive,
          });
          if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message || 'Please check the provider details.');
            return;
          }
          setSaving(true);
          try {
            await onSave(
              {
                ...draft,
                name: parsed.data.name,
                providerType: parsed.data.providerType,
                websiteUrl: sanitizeUrl(parsed.data.websiteUrl),
                isActive: parsed.data.isActive,
              },
              isNew
            );
          } catch (err) {
            setFormError(err instanceof Error ? err.message : getFriendlyErrorMessage(err));
          } finally {
            setSaving(false);
          }
        }}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xl animate-modal-in"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
            {isNew ? 'Add Provider' : 'Edit Provider'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close provider editor" className="p-1 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer">
            <X className="h-5 w-5 text-[#64748B] dark:text-slate-400" />
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-xs text-[#DC2626] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700">
          <BrandMark name={draft.name || 'Brand'} size="md" showLabel />
        </div>
        <InputField label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
        <div>
          <label htmlFor={typeSelectId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
            Provider Type
          </label>
          <select
            id={typeSelectId}
            value={draft.providerType}
            onChange={(e) => setDraft({ ...draft, providerType: e.target.value as ProviderType })}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
          >
            {['brand', 'telecom', 'ott', 'insurance', 'bank', 'broadband', 'dth'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <InputField label="Official Website URL" value={draft.websiteUrl || ''} onChange={(v) => setDraft({ ...draft, websiteUrl: v })} />
        <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] dark:text-slate-200">
          <input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} />
          <span>Active</span>
        </label>
        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

const OttEditorModal: React.FC<{
  initial: OttTitle;
  isNew: boolean;
  onClose: () => void;
  onSave: (entry: OttTitle, isNew: boolean) => Promise<void>;
}> = ({ initial, isNew, onClose, onSave }) => {
  const [draft, setDraft] = useState(initial);
  const [genresText, setGenresText] = useState((initial.genres || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const typeSelectId = React.useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Add OTT title' : 'Edit OTT title'}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setFormError('');
          const candidate = {
            ...draft,
            genres: genresText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8),
          };
          const parsed = ottTitleSchema.safeParse(candidate);
          if (!parsed.success) {
            setFormError(parsed.error.issues[0]?.message || 'Please check the OTT title fields.');
            return;
          }
          setSaving(true);
          try {
            await onSave(candidate, isNew);
          } catch (err) {
            setFormError(err instanceof Error ? err.message : getFriendlyErrorMessage(err));
          } finally {
            setSaving(false);
          }
        }}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xl animate-modal-in"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
            {isNew ? 'Add OTT Title' : 'Edit OTT Title'}
          </h3>
          <button type="button" onClick={onClose} aria-label="Close OTT editor" className="p-1 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer">
            <X className="h-5 w-5 text-[#64748B] dark:text-slate-400" />
          </button>
        </div>
        {formError && (
          <p role="alert" className="text-xs text-[#DC2626] dark:text-red-400 bg-[#FEF2F2] dark:bg-red-950/40 border border-[#FECACA] dark:border-red-900 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={typeSelectId} className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1">
              Type
            </label>
            <select
              id={typeSelectId}
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value as 'movie' | 'series' })}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
            >
              <option value="movie">Movie</option>
              <option value="series">Web Series</option>
            </select>
          </div>
          <InputField label="Language" value={draft.language} onChange={(v) => setDraft({ ...draft, language: v })} />
        </div>
        <InputField label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
        <TextareaField label="Synopsis" value={draft.synopsis} onChange={(v) => setDraft({ ...draft, synopsis: v })} />
        <div className="grid grid-cols-3 gap-3">
          <InputField label="Release Year" type="number" value={String(draft.releaseYear)} onChange={(v) => setDraft({ ...draft, releaseYear: Number(v) || 2026 })} />
          <InputField label="Runtime (mins)" type="number" value={String(draft.runtimeMinutes)} onChange={(v) => setDraft({ ...draft, runtimeMinutes: Number(v) || 90 })} />
          <InputField label="Rating Label" value={draft.ratingLabel || ''} onChange={(v) => setDraft({ ...draft, ratingLabel: v })} />
        </div>
        <InputField label="Genres (comma-separated)" value={genresText} onChange={setGenresText} />
        <InputField label="Authorized Video Stream URL" value={draft.videoUrl || ''} onChange={(v) => setDraft({ ...draft, videoUrl: v })} />
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-3 items-end">
          <InputField
            label="Poster URL (optional, https://)"
            placeholder="https://example.com/poster.jpg"
            value={draft.posterUrl || ''}
            onChange={(v) => setDraft({ ...draft, posterUrl: v })}
          />
          <SafeImagePreview url={draft.posterUrl} label="Poster" aspect="h-24" />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-[#0F172A] dark:text-slate-200">
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })} />
            <span>Published</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={Boolean(draft.isTrending)} onChange={(e) => setDraft({ ...draft, isTrending: e.target.checked })} />
            <span>Trending</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={draft.isDemo} onChange={(e) => setDraft({ ...draft, isDemo: e.target.checked })} />
            <span>Demo Entry</span>
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm text-[#0F172A] dark:text-slate-200 border border-[#E2E8F0] dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer"
          >
            Save Title
          </button>
        </div>
      </form>
    </div>
  );
};
