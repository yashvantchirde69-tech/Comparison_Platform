import React, { useEffect, useState } from 'react';
import { BookOpen, Download, FileJson, LayoutList, LineChart, Plus, Tag, Trash2 } from 'lucide-react';
import { CATEGORIES, getCategoryBySlug } from '../data/categories';
import { EDITORIAL_ARTICLES } from '../data/editorialContent';
import { DEFAULT_FEATURED_SECTIONS, PRICE_HISTORY_BY_ITEM, VERIFIED_DEALS } from '../data/dealsAndAlerts';
import { usePlatform } from '../context/PlatformContext';
import type {
  CategorySlug,
  EditorialKind,
  FeaturedSectionConfig,
  PriceHistoryPoint,
  VerifiedDealRecord,
} from '../types';

interface DraftArticle {
  id: string;
  title: string;
  kind: EditorialKind;
  categorySlug: CategorySlug;
  summary: string;
  createdAt: string;
}

const DRAFTS_STORAGE_KEY = 'myplatform:admin-content-drafts:v1';

interface LocalDraftBundle {
  articles: DraftArticle[];
  deals: VerifiedDealRecord[];
  priceSnapshots: { itemId: string; point: PriceHistoryPoint }[];
  featuredSections: FeaturedSectionConfig[];
}

function loadDraftBundle(): LocalDraftBundle {
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalDraftBundle>;
      return {
        articles: Array.isArray(parsed.articles) ? parsed.articles : [],
        deals: Array.isArray(parsed.deals) ? parsed.deals : [],
        priceSnapshots: Array.isArray(parsed.priceSnapshots) ? parsed.priceSnapshots : [],
        featuredSections: Array.isArray(parsed.featuredSections) && parsed.featuredSections.length > 0
          ? parsed.featuredSections
          : DEFAULT_FEATURED_SECTIONS,
      };
    }
  } catch {
    // Ignore storage read errors safely
  }
  return {
    articles: [],
    deals: [],
    priceSnapshots: [],
    featuredSections: DEFAULT_FEATURED_SECTIONS,
  };
}

function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AdminContentManager: React.FC = () => {
  const { showToast } = usePlatform();
  const [subTab, setSubTab] = useState<'editorial' | 'deals' | 'prices' | 'featured'>('editorial');
  const [bundle, setBundle] = useState<LocalDraftBundle>(() => loadDraftBundle());

  // Editorial draft form
  const [artTitle, setArtTitle] = useState('');
  const [artKind, setArtKind] = useState<EditorialKind>('buying-guide');
  const [artCat, setArtCat] = useState<CategorySlug>('smartphones');
  const [artSummary, setArtSummary] = useState('');

  // Deal draft form
  const [dealTitle, setDealTitle] = useState('');
  const [dealMerchant, setDealMerchant] = useState('');
  const [dealCat, setDealCat] = useState<CategorySlug>('smartphones');
  const [dealPrice, setDealPrice] = useState('');
  const [dealUrl, setDealUrl] = useState('');

  // Price history snapshot draft form
  const [snapItemId, setSnapItemId] = useState('');
  const [snapMerchant, setSnapMerchant] = useState('');
  const [snapPrice, setSnapPrice] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(bundle));
    } catch {
      // Ignore quota errors
    }
  }, [bundle]);

  const handleAddArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!artTitle.trim() || !artSummary.trim()) return;
    const entry: DraftArticle = {
      id: `draft-art-${Date.now()}`,
      title: artTitle.trim(),
      kind: artKind,
      categorySlug: artCat,
      summary: artSummary.trim(),
      createdAt: new Date().toISOString(),
    };
    setBundle((prev) => ({ ...prev, articles: [entry, ...prev.articles] }));
    setArtTitle('');
    setArtSummary('');
    showToast('Editorial draft saved locally.');
  };

  const handleAddDeal = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(dealPrice);
    if (!dealTitle.trim() || !dealMerchant.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    const entry: VerifiedDealRecord = {
      id: `draft-deal-${Date.now()}`,
      title: dealTitle.trim(),
      merchantName: dealMerchant.trim(),
      categorySlug: dealCat,
      listedPriceInr: Math.round(numeric),
      verifiedAt: new Date().toISOString().slice(0, 10),
      sourceUrl: dealUrl.trim() || 'https://example.com',
      termsNote: 'Admin local draft — verify before publishing.',
    };
    setBundle((prev) => ({ ...prev, deals: [entry, ...prev.deals] }));
    setDealTitle('');
    setDealMerchant('');
    setDealPrice('');
    setDealUrl('');
    showToast('Deal draft saved locally.');
  };

  const handleAddSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(snapPrice);
    if (!snapItemId.trim() || !snapMerchant.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    const entry = {
      itemId: snapItemId.trim(),
      point: {
        date: new Date().toISOString().slice(0, 10),
        priceInr: Math.round(numeric),
        merchantName: snapMerchant.trim(),
      },
    };
    setBundle((prev) => ({ ...prev, priceSnapshots: [entry, ...prev.priceSnapshots] }));
    setSnapItemId('');
    setSnapMerchant('');
    setSnapPrice('');
    showToast('Price snapshot draft saved locally.');
  };

  const toggleFeatured = (id: string) => {
    setBundle((prev) => ({
      ...prev,
      featuredSections: prev.featuredSections.map((sec) =>
        sec.id === id ? { ...sec, enabled: !sec.enabled } : sec
      ),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFBEB] dark:bg-amber-950/30 border border-[#FDE68A] dark:border-amber-900/60 rounded-xl p-4 text-xs text-[#92400E] dark:text-amber-200 leading-relaxed">
        <strong>Safe Draft Mode:</strong> This workspace drafts editorial guides, verified deals, price-history snapshots, and featured homepage sections in <strong>browser-local admin storage</strong> only. It never writes synthetic records to production Firestore or weakens <code className="font-mono">firestore.rules</code>. Export JSON when ready to integrate with an approved backend collection.
      </div>

      {/* Sub-navigation + Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-subtle">
          {([
            { id: 'editorial', label: 'Editorial & Guides', icon: BookOpen },
            { id: 'deals', label: 'Verified Deals', icon: Tag },
            { id: 'prices', label: 'Price History', icon: LineChart },
            { id: 'featured', label: 'Featured Sections', icon: LayoutList },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#172554] dark:bg-blue-600 text-white border-[#172554] dark:border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            downloadJson('myplatform-content-drafts.json', bundle);
            showToast('Exported content drafts JSON.');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg cursor-pointer shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Drafts JSON</span>
        </button>
      </div>

      {/* Editorial Tab */}
      {subTab === 'editorial' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Draft New Guide, Explainer, News, or Review
            </h3>
            <form onSubmit={handleAddArticle} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <input
                type="text"
                required
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                placeholder="Article title..."
                className="md:col-span-2 px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <select
                value={artKind}
                onChange={(e) => setArtKind(e.target.value as EditorialKind)}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              >
                <option value="buying-guide">Buying Guide</option>
                <option value="explainer">Explainer</option>
                <option value="news">Verified News</option>
                <option value="review">Hands-On Review</option>
              </select>
              <select
                value={artCat}
                onChange={(e) => setArtCat(e.target.value as CategorySlug)}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <textarea
                required
                rows={2}
                value={artSummary}
                onChange={(e) => setArtSummary(e.target.value)}
                placeholder="Concise factual summary..."
                className="md:col-span-2 px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Save Draft</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Active Bundled Templates ({EDITORIAL_ARTICLES.length}) &amp; Local Drafts ({bundle.articles.length})
            </h3>
            <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-xs">
              {bundle.articles.map((a) => (
                <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#0F172A] dark:text-white">{a.title}</p>
                    <p className="text-[#64748B] dark:text-slate-400 mt-0.5">
                      Draft · {a.kind} · {getCategoryBySlug(a.categorySlug).shortName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setBundle((prev) => ({
                        ...prev,
                        articles: prev.articles.filter((x) => x.id !== a.id),
                      }))
                    }
                    className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                    aria-label="Delete draft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {EDITORIAL_ARTICLES.map((a) => (
                <div key={a.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#0F172A] dark:text-white">{a.title}</p>
                    <p className="text-[#64748B] dark:text-slate-400 mt-0.5">
                      Bundled Template · {a.kind} · {getCategoryBySlug(a.categorySlug).shortName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Deals Tab */}
      {subTab === 'deals' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Stage Verified Deal Draft
              </h3>
              <span className="text-xs text-[#64748B] dark:text-slate-400">
                Live deals connected: {VERIFIED_DEALS.length}
              </span>
            </div>
            <form onSubmit={handleAddDeal} className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <input
                type="text"
                required
                value={dealTitle}
                onChange={(e) => setDealTitle(e.target.value)}
                placeholder="Offer title..."
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <input
                type="text"
                required
                value={dealMerchant}
                onChange={(e) => setDealMerchant(e.target.value)}
                placeholder="Verified merchant name..."
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <select
                value={dealCat}
                onChange={(e) => setDealCat(e.target.value as CategorySlug)}
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                value={dealPrice}
                onChange={(e) => setDealPrice(e.target.value)}
                placeholder="Verified price (INR)..."
                className="px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <input
                type="url"
                value={dealUrl}
                onChange={(e) => setDealUrl(e.target.value)}
                placeholder="Source URL (https://...)"
                className="md:col-span-2 px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Stage Deal Draft</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Staged Deal Drafts ({bundle.deals.length})
            </h3>
            {bundle.deals.length === 0 ? (
              <p className="text-[#64748B] dark:text-slate-400">
                No deal drafts staged yet. Live Deals page remains cleanly empty until verified offers are integrated.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {bundle.deals.map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[#0F172A] dark:text-white">{d.title}</p>
                      <p className="text-[#64748B] dark:text-slate-400">
                        {d.merchantName} · ₹{d.listedPriceInr.toLocaleString('en-IN')} · {d.verifiedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBundle((prev) => ({
                          ...prev,
                          deals: prev.deals.filter((x) => x.id !== d.id),
                        }))
                      }
                      className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      aria-label="Delete deal draft"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Price History Tab */}
      {subTab === 'prices' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Stage Timestamped Price Snapshot
              </h3>
              <span className="text-xs text-[#64748B] dark:text-slate-400">
                Live tracked items: {Object.keys(PRICE_HISTORY_BY_ITEM).length}
              </span>
            </div>
            <form onSubmit={handleAddSnapshot} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <input
                type="text"
                required
                value={snapItemId}
                onChange={(e) => setSnapItemId(e.target.value)}
                placeholder="Catalog Item ID..."
                className="px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <input
                type="text"
                required
                value={snapMerchant}
                onChange={(e) => setSnapMerchant(e.target.value)}
                placeholder="Merchant / Official Store..."
                className="px-3 py-2 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <input
                type="number"
                required
                min={1}
                value={snapPrice}
                onChange={(e) => setSnapPrice(e.target.value)}
                placeholder="Observed INR price..."
                className="px-3 py-2 text-xs font-mono bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg"
              />
              <div className="md:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Record Snapshot Draft</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Staged Snapshots ({bundle.priceSnapshots.length})
            </h3>
            {bundle.priceSnapshots.length === 0 ? (
              <p className="text-[#64748B] dark:text-slate-400">
                No historical snapshots staged. Historical charts remain unavailable until real feeds are connected.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {bundle.priceSnapshots.map((s, idx) => (
                  <div key={`${s.itemId}-${idx}`} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[#0F172A] dark:text-white">
                      {s.itemId} · {s.point.merchantName} · ₹{s.point.priceInr.toLocaleString('en-IN')} ({s.point.date})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setBundle((prev) => ({
                          ...prev,
                          priceSnapshots: prev.priceSnapshots.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                      aria-label="Delete snapshot draft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Featured Homepage Sections Tab */}
      {subTab === 'featured' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
            Homepage Featured Sections Draft Configuration
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Toggle planned homepage rows and export JSON for backend wiring. Live homepage layout stays stable until deployed.
          </p>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {bundle.featuredSections.map((sec) => (
              <label key={sec.id} className="py-3 flex items-center justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">{sec.label}</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {getCategoryBySlug(sec.categorySlug).name} · {sec.note}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={sec.enabled}
                  onChange={() => toggleFeatured(sec.id)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
