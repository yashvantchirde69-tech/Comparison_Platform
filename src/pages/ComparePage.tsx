import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Scale,
  Heart,
  Share2,
  Bookmark,
  Check,
  AlertCircle,
  X,
  RotateCcw,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { CATEGORIES, CATEGORY_SECTIONS, getCategoriesBySection, getCategoryBySlug } from '../data/categories';
import { canShowValueWinner, getCategoryDisclaimer } from '../data/disclaimers';
import { formatINR, formatSpecValue } from '../lib/formatters';
import { getFriendlyErrorMessage } from '../lib/firestoreErrors';
import { CategoryIcon } from '../components/CategoryIcon';
import { ProductVisual } from '../components/ProductVisual';
import { BrandMark } from '../components/BrandMark';
import { Breadcrumbs, SkeletonCard } from '../components/MotionPrimitives';
import type { CategorySection, CategorySlug } from '../types';

export const ComparePage: React.FC = () => {
  const {
    catalogItems,
    catalogLoading,
    activeCategory,
    setActiveCategory,
    brandFilterHint,
    setBrandFilterHint,
    compareIds,
    toggleCompare,
    setCompareIdsDirect,
    removeCompare,
    clearCompare,
    favourites,
    toggleFavourite,
    openItemDetail,
    saveCurrentComparison,
    savedComparisons,
    deleteComparison,
    recentlyViewed,
    recentComparisons,
    recordRecentComparison,
    navigate,
    showToast,
  } = usePlatform();

  const { isAdmin } = useAuth();
  const [sectionFilter, setSectionFilter] = useState<'all' | CategorySection>('all');
  const [searchText, setSearchText] = useState('');
  const [brandFilter, setBrandFilter] = useState('all');
  const [attrFilterKey, setAttrFilterKey] = useState('');
  const [attrFilterValue, setAttrFilterValue] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc'>('popular');
  const [diffOnly, setDiffOnly] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (brandFilterHint && brandFilterHint !== 'all') {
      setBrandFilter(brandFilterHint);
      setBrandFilterHint('all');
    }
  }, [brandFilterHint, setBrandFilterHint]);

  const category = getCategoryBySlug(activeCategory);

  const visibleCategories = useMemo(
    () => getCategoriesBySection(sectionFilter),
    [sectionFilter]
  );

  const categoryItems = useMemo(
    () => catalogItems.filter((item) => item.categorySlug === activeCategory),
    [catalogItems, activeCategory]
  );

  const brands = useMemo(
    () => Array.from(new Set(categoryItems.map((i) => i.brandOrProvider))).sort(),
    [categoryItems]
  );

  const categoryMaxPrice = useMemo(() => {
    if (!categoryItems.length) return 100000;
    return Math.max(...categoryItems.map((i) => i.priceInr));
  }, [categoryItems]);

  const filterableSpec = useMemo(
    () => category.specFields.find((f) => f.filterable) || null,
    [category]
  );

  const attrOptions = useMemo(() => {
    const key = attrFilterKey || filterableSpec?.key;
    if (!key) return [];
    const values = categoryItems
      .map((i) => i.specs[key])
      .filter((v) => v !== undefined && v !== '')
      .map((v) => String(v));
    return Array.from(new Set(values)).sort();
  }, [categoryItems, attrFilterKey, filterableSpec]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const specKey = attrFilterKey || filterableSpec?.key || '';
    const cap = maxPrice > 0 ? maxPrice : Infinity;

    const list = categoryItems.filter((item) => {
      if (brandFilter !== 'all' && item.brandOrProvider !== brandFilter) return false;
      if (item.priceInr > cap) return false;
      if (specKey && attrFilterValue !== 'all' && String(item.specs[specKey] ?? '') !== attrFilterValue) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.brandOrProvider} ${item.summary} ${Object.values(item.specs).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceInr - a.priceInr);
    return [...list].sort((a, b) => b.popularity - a.popularity);
  }, [categoryItems, searchText, brandFilter, maxPrice, attrFilterKey, attrFilterValue, filterableSpec, sortBy]);

  const comparedItems = useMemo(() => {
    return compareIds
      .map((id) => catalogItems.find((i) => i.id === id))
      .filter((i): i is NonNullable<typeof i> => Boolean(i && i.categorySlug === activeCategory));
  }, [compareIds, catalogItems, activeCategory]);

  const lowestPrice = useMemo(() => {
    if (comparedItems.length < 2) return null;
    return Math.min(...comparedItems.map((i) => i.priceInr));
  }, [comparedItems]);

  const allowValueWinner = canShowValueWinner(activeCategory);

  const bestValueItemId = useMemo(() => {
    if (!allowValueWinner || comparedItems.length < 2) return null;
    const minP = Math.max(1, Math.min(...comparedItems.map((i) => i.priceInr)));
    let winner = comparedItems[0];
    let bestScore = -1;
    for (const item of comparedItems) {
      const priceFactor = minP / Math.max(1, item.priceInr);
      const prosCount = Math.max(1, item.pros.length);
      const score = priceFactor * 0.65 + (prosCount / 4) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        winner = item;
      }
    }
    return winner.id;
  }, [comparedItems, allowValueWinner]);

  const comparisonSummary = useMemo(() => {
    if (comparedItems.length < 2) return null;
    const prices = comparedItems.map((i) => i.priceInr);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    let diffSpecs = 0;
    let sameSpecs = 0;
    for (const field of category.specFields) {
      const vals = comparedItems.map((i) => formatSpecValue(i.specs[field.key]));
      if (vals.every((v) => v === vals[0])) sameSpecs += 1;
      else diffSpecs += 1;
    }
    return {
      minPrice,
      maxPrice,
      spread: maxPrice - minPrice,
      diffSpecs,
      sameSpecs,
    };
  }, [comparedItems, category.specFields]);

  useEffect(() => {
    if (comparedItems.length >= 2) {
      recordRecentComparison(activeCategory, comparedItems);
    }
  }, [activeCategory, comparedItems, recordRecentComparison]);

  const handleCategorySwitch = (slug: typeof activeCategory, syncSection = false) => {
    setActiveCategory(slug);
    if (syncSection) {
      const nextSec = getCategoryBySlug(slug).section;
      setSectionFilter((prev) => (prev === 'all' || prev === nextSec ? prev : nextSec));
    }
    setBrandFilter('all');
    setAttrFilterKey('');
    setAttrFilterValue('all');
    setMaxPrice(0);
    setSearchText('');
  };

  const resetFilters = () => {
    setSearchText('');
    setBrandFilter('all');
    setAttrFilterValue('all');
    setMaxPrice(0);
    setSortBy('popular');
  };

  const handleShare = async () => {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('page', 'compare');
    url.searchParams.set('category', activeCategory);
    if (comparedItems.length) {
      url.searchParams.set('compare', comparedItems.map((i) => i.id).join(','));
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      showToast('Comparison link copied to clipboard.');
    } catch {
      showToast('Could not copy link automatically. Copy from your browser address bar.');
    }
  };

  const handleSave = async () => {
    if (comparedItems.length === 0) return;
    setSaving(true);
    try {
      const label = saveLabel.trim() || `${category.shortName}: ${comparedItems.map((i) => i.brandOrProvider).join(' vs ')}`;
      await saveCurrentComparison(label, comparedItems);
      setSaveLabel('');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Could not save comparison.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'ComparePlan' },
          { label: category.name },
        ]}
      />

      {/* Header & Section Switcher */}
      <div className="space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400 mb-1">
              ComparePlan Engine · {CATEGORIES.length} Categories
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white">{category.name}</h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 max-w-2xl">{category.description}</p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 self-start xl:self-end w-full xl:w-auto">
            <select
              value={activeCategory}
              onChange={(e) => handleCategorySwitch(e.target.value as CategorySlug, true)}
              aria-label="Quick jump to any comparison category"
              className="px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB] w-full sm:w-56 shrink-0"
            >
              {CATEGORY_SECTIONS.filter((s) => s.id !== 'all').map((sec) => (
                <optgroup key={sec.id} label={sec.label}>
                  {getCategoriesBySection(sec.id).map((c) => {
                    const cCount = catalogItems.filter((i) => i.categorySlug === c.slug).length;
                    return (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({cCount})
                      </option>
                    );
                  })}
                </optgroup>
              ))}
            </select>
            <div className="flex flex-wrap gap-1 p-1 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
              {CATEGORY_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSectionFilter(sec.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    sectionFilter === sec.id
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {sec.shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Horizontal Category Bar (filtered by selected section) */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-subtle">
          {visibleCategories.map((cat) => {
            const active = cat.slug === activeCategory;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => handleCategorySwitch(cat.slug)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#DBEAFE] dark:bg-blue-950/70 border-[#93C5FD] dark:border-blue-600 text-[#1D4ED8] dark:text-blue-300'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#CBD5E1] dark:hover:border-slate-600'
                }`}
              >
                <CategoryIcon name={cat.iconName} className="h-3.5 w-3.5" />
                <span>{cat.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Brand / Operator Strip for instant visual recognition (especially Jio/Airtel/Vi/BSNL) */}
      {brands.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-subtle">
          <button
            type="button"
            onClick={() => setBrandFilter('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              brandFilter === 'all'
                ? 'bg-[#172554] dark:bg-white text-white dark:text-[#0F172A] border-transparent'
                : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#2563EB]/50'
            }`}
          >
            All ({categoryItems.length})
          </button>
          {brands.map((b) => {
            const active = brandFilter === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => setBrandFilter(active ? 'all' : b)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#DBEAFE] dark:bg-blue-950/70 border-[#2563EB] text-[#1D4ED8] dark:text-blue-300'
                    : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-800 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/45'
                }`}
              >
                <BrandMark name={b} size="xs" />
                <span>{b}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Unified Single Disclaimer Banner (General Demo or Insurance-Specific) */}
      {categoryItems.length > 0 && categoryItems.some((i) => i.isDemo) && (() => {
        const disclaimer = getCategoryDisclaimer(activeCategory);
        const isInsurance = disclaimer.kind === 'insurance';
        return (
          <div
            role="note"
            className={`flex items-start gap-3 px-4 py-3 rounded-xl text-xs leading-relaxed border ${
              isInsurance
                ? 'bg-[#FFFBEB] dark:bg-amber-950/35 border-[#FDE68A] dark:border-amber-900/60 text-[#92400E] dark:text-amber-200'
                : 'bg-[#F1F5F9] dark:bg-slate-800/70 border-[#CBD5E1] dark:border-slate-700 text-[#334155] dark:text-slate-300'
            }`}
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{disclaimer.body}</p>
          </div>
        );
      })()}

      {/* Side-by-Side Comparison Matrix */}
      {(catalogLoading || categoryItems.length > 0) && (
      <section id="comparison-matrix" className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Side-by-Side Comparison ({comparedItems.length}/4)
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Select up to four {category.name.toLowerCase()} below to inspect specification differences.
            </p>
          </div>
          {comparedItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs text-[#475569] dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={diffOnly}
                  onChange={(e) => setDiffOnly(e.target.checked)}
                  className="rounded border-[#CBD5E1] accent-[#2563EB]"
                />
                <span>Highlight differences only</span>
              </label>
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share Link</span>
              </button>
              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <input
                  type="text"
                  value={saveLabel}
                  onChange={(e) => setSaveLabel(e.target.value)}
                  maxLength={140}
                  aria-label="Optional saved comparison title"
                  placeholder="Optional title"
                  className="flex-1 sm:flex-none sm:w-32 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] px-2 py-1 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {comparedItems.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              No items selected in {category.name} yet. Click “Compare” on any card below, or load a quick comparison.
            </p>
            {categoryItems.length >= 2 && (
              <button
                type="button"
                onClick={() => setCompareIdsDirect(categoryItems.slice(0, Math.min(3, categoryItems.length)).map((i) => i.id))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#2563EB] dark:text-blue-300 bg-[#DBEAFE] dark:bg-blue-950/70 hover:bg-[#BFDBFE] dark:hover:bg-blue-900/70 rounded-lg cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5" />
                <span>Load Sample {category.shortName} Comparison</span>
              </button>
            )}
          </div>
        ) : (
          <>
          {comparisonSummary && (
            <div className="px-6 py-3 bg-[#F8FAFC] dark:bg-slate-800/40 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-[#475569] dark:text-slate-300">
              <span>
                Price spread:{' '}
                <strong className="font-mono tabular-nums text-[#0F172A] dark:text-white">
                  {formatINR(comparisonSummary.minPrice)} – {formatINR(comparisonSummary.maxPrice)}
                </strong>
                {comparisonSummary.spread > 0 && (
                  <span className="text-[#64748B] dark:text-slate-400">
                    {' '}(Δ {formatINR(comparisonSummary.spread)})
                  </span>
                )}
              </span>
              <span>
                Differing specs:{' '}
                <strong className="font-mono tabular-nums text-[#2563EB] dark:text-blue-400">
                  {comparisonSummary.diffSpecs}
                </strong>
              </span>
              <span>
                Identical specs:{' '}
                <strong className="font-mono tabular-nums text-[#0F172A] dark:text-white">
                  {comparisonSummary.sameSpecs}
                </strong>
              </span>
              <span className="text-[11px] text-[#64748B] dark:text-slate-400 sm:ml-auto">
                Factual differences only — no opaque ratings
              </span>
            </div>
          )}
          <div className="overflow-x-auto scrollbar-subtle">
            <table className="w-full min-w-[660px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/70">
                  <th className="sticky left-0 z-10 bg-[#F8FAFC] dark:bg-slate-800 text-left p-4 text-xs font-semibold text-[#64748B] dark:text-slate-400 w-44 sm:w-48 border-r border-[#E2E8F0]/70 dark:border-slate-700/70">
                    Specification
                  </th>
                  {comparedItems.map((item) => {
                    const isLowest = lowestPrice !== null && item.priceInr === lowestPrice;
                    const isBestVal = bestValueItemId === item.id;
                    return (
                      <th key={item.id} className="text-left p-4 align-top min-w-[205px]">
                        <div className="mb-3">
                          <button
                            type="button"
                            onClick={() => openItemDetail(item)}
                            className="group block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
                          >
                            <ProductVisual item={item} className="h-28" zoomOnHover={true} />
                          </button>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0">
                            <BrandMark name={item.brandOrProvider} size="xs" showLabel />
                            <button
                              type="button"
                              onClick={() => openItemDetail(item)}
                              className="block text-sm font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 text-left cursor-pointer leading-snug"
                            >
                              {item.title}
                            </button>
                            {isBestVal && (
                              <span className="block text-[11px] font-medium text-[#2563EB] dark:text-blue-400">
                                Better value indicator (price/pros ratio)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCompare(item.id)}
                            aria-label={`Remove ${item.title}`}
                            className="text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] p-1 cursor-pointer shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2.5">
                          <span className={`font-mono text-base font-bold tabular-nums ${isLowest && allowValueWinner ? 'text-[#16A34A] dark:text-emerald-400' : 'text-[#0F172A] dark:text-white'}`}>
                            {formatINR(item.priceInr, item.priceUnit)}
                          </span>
                          {isLowest && allowValueWinner && (
                            <span className="block text-[11px] font-medium text-[#16A34A] dark:text-emerald-400 mt-0.5">
                              Lowest listed price in set
                            </span>
                          )}
                          {isLowest && !allowValueWinner && (
                            <span className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400 mt-0.5">
                              Lowest illustrative figure
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {category.specFields.map((field) => {
                  const vals = comparedItems.map((i) => formatSpecValue(i.specs[field.key]));
                  const allSame = vals.every((v) => v === vals[0]);
                  if (diffOnly && allSame) return null;
                  const rowDiff = !allSame && comparedItems.length > 1;
                  return (
                    <tr
                      key={field.key}
                      className={`mp-compare-row ${rowDiff ? 'bg-[#EFF6FF]/55 dark:bg-blue-950/25' : ''}`}
                    >
                      <td
                        className={`sticky left-0 z-10 p-4 text-xs font-semibold border-r border-[#E2E8F0]/70 dark:border-slate-800 ${
                          rowDiff
                            ? 'bg-[#EFF6FF] dark:bg-[#10203A] text-[#1D4ED8] dark:text-blue-300'
                            : 'bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300'
                        }`}
                      >
                        {field.label}
                        {rowDiff && (
                          <span className="block text-[10px] font-normal text-[#2563EB]/80 dark:text-blue-400/80 mt-0.5">
                            Differs
                          </span>
                        )}
                      </td>
                      {vals.map((val, idx) => (
                        <td key={comparedItems[idx].id} className="p-4 text-xs font-mono tabular-nums text-[#0F172A] dark:text-slate-100">
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                <tr>
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-[#E2E8F0]/70 dark:border-slate-800 p-4 text-xs font-semibold text-[#475569] dark:text-slate-300">
                    Pros
                  </td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="p-4 text-xs text-[#334155] dark:text-slate-300 align-top">
                      <ul className="space-y-1">
                        {item.pros.slice(0, 3).map((p, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Check className="h-3.5 w-3.5 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>{p}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 border-r border-[#E2E8F0]/70 dark:border-slate-800 p-4 text-xs font-semibold text-[#475569] dark:text-slate-300">
                    Source & Status
                  </td>
                  {comparedItems.map((item) => (
                    <td key={item.id} className="p-4 text-xs text-[#64748B] dark:text-slate-400">
                      {item.verificationStatus === 'verified' ? 'Verified' : 'Demo Data'} · {item.lastVerifiedDate || '—'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
      )}

      {/* Saved Comparisons Quick Access Strip */}
      {savedComparisons.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Your Saved Comparisons ({savedComparisons.length})
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Reload any saved side-by-side matrix instantly into the table above.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('account')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
            >
              <span>Manage all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-subtle">
            {savedComparisons.slice(0, 6).map((cmp) => {
              const cat = getCategoryBySlug(cmp.categorySlug);
              return (
                <div
                  key={cmp.id}
                  className="min-w-[230px] max-w-[270px] bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3.5 flex flex-col justify-between gap-2.5 shrink-0"
                >
                  <div>
                    <p className="text-[11px] font-medium text-[#2563EB] dark:text-blue-400">{cat.shortName}</p>
                    <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">{cmp.title}</p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate mt-0.5">
                      {cmp.itemTitles.join(' vs ')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory(cmp.categorySlug);
                        setCompareIdsDirect(cmp.itemIds);
                        showToast(`Loaded "${cmp.title}".`);
                        const el = document.getElementById('comparison-matrix');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Load matrix
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteComparison(cmp.id).catch((e) => showToast(getFriendlyErrorMessage(e)))}
                      aria-label={`Delete ${cmp.title}`}
                      className="text-[#64748B] hover:text-[#DC2626] dark:hover:text-red-400 p-0.5 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recently Viewed Comparisons Strip */}
      {recentComparisons.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Recently Viewed Comparisons ({recentComparisons.length})
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Jump straight back into matrices you opened in this browser.
            </p>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-subtle">
            {recentComparisons.slice(0, 6).map((rc) => {
              const cat = getCategoryBySlug(rc.categorySlug);
              return (
                <button
                  key={rc.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(rc.categorySlug);
                    setCompareIdsDirect(rc.itemIds);
                    const el = document.getElementById('comparison-matrix');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left min-w-[220px] max-w-[270px] bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50 rounded-lg p-3 shrink-0 cursor-pointer"
                >
                  <p className="text-[11px] font-medium text-[#2563EB] dark:text-blue-400">{cat.shortName}</p>
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">
                    {rc.itemTitles.join(' vs ')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters Toolbar */}
      {(catalogLoading || categoryItems.length > 0) && (
      <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Search ${category.name.toLowerCase()}...`}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            aria-label="Filter by brand or provider"
            className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="all">All Brands / Providers</option>
            {brands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          {filterableSpec && attrOptions.length > 0 ? (
            <select
              value={attrFilterValue}
              onChange={(e) => {
                setAttrFilterKey(filterableSpec.key);
                setAttrFilterValue(e.target.value);
              }}
              aria-label={`Filter by ${filterableSpec.label}`}
              className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]"
            >
              <option value="all">All {filterableSpec.label}</option>
              {attrOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <div className="text-xs text-[#64748B] dark:text-slate-400 flex items-center px-2">
              {filteredItems.length} results
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort results"
            className="px-3 py-2 text-sm border border-[#E2E8F0] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="popular">Sort: Popularity</option>
            <option value="price-asc">Sort: Price Low to High</option>
            <option value="price-desc">Sort: Price High to Low</option>
          </select>
        </div>

        <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {categoryMaxPrice > 0 ? (
            <div className="flex items-center gap-3 text-xs text-[#64748B] dark:text-slate-400">
              <label htmlFor="price-cap" className="whitespace-nowrap">
                Max Price:{' '}
                <span className="font-mono tabular-nums font-semibold text-[#0F172A] dark:text-white">
                  {maxPrice > 0 ? formatINR(maxPrice) : 'Any'}
                </span>
              </label>
              <input
                id="price-cap"
                type="range"
                min={0}
                max={categoryMaxPrice}
                step={Math.max(100, Math.round(categoryMaxPrice / 40))}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="flex-1 sm:flex-none sm:w-40 min-w-0 accent-[#2563EB]"
              />
            </div>
          ) : (
            <div className="text-xs text-[#64748B] dark:text-slate-400">
              No upfront price cap applies to listings in this category.
            </div>
          )}
          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#64748B] dark:text-slate-400 font-mono tabular-nums">
              Showing {filteredItems.length} of {categoryItems.length}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          </div>
        </div>
      </section>
      )}

      {/* Product / Plan Cards */}
      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => <SkeletonCard key={n} className="h-80" />)}
        </div>
      ) : categoryItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 sm:p-12 text-center space-y-5">
          <div className="h-12 w-12 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
            <CategoryIcon name={category.iconName} className="h-6 w-6" />
          </div>
          <div className="max-w-xl mx-auto space-y-2">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              No verified {category.name.toLowerCase()} listings published yet
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              This category is fully integrated into ComparePlan, Global Search, and the Admin Console. To keep MyPlatform accurate and transparent, placeholder prices, interest rates, or unverified offers are never fabricated.
            </p>
          </div>
          <div className="max-w-2xl mx-auto bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700/70 rounded-xl p-4 text-left space-y-2.5">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-200">
              Configured Side-by-Side Specification Schema ({category.specFields.length} fields)
            </p>
            <div className="flex flex-wrap gap-2">
              {category.specFields.map((field) => (
                <span
                  key={field.key}
                  className="px-2.5 py-1 text-xs font-medium bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-200 rounded-md"
                >
                  {field.label}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Add Listing in Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="px-4 py-2 bg-[#172554] dark:bg-white hover:bg-[#1E3A8A] dark:hover:bg-slate-100 text-white dark:text-[#0F172A] text-sm font-semibold rounded-lg cursor-pointer"
            >
              Submit Official Listing
            </button>
            <button
              type="button"
              onClick={() => handleCategorySwitch('smartphones')}
              className="px-4 py-2 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-sm font-medium rounded-lg cursor-pointer"
            >
              Explore Smartphones
            </button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-[#0F172A] dark:text-white">No listings match your filters</p>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1">Try adjusting your search query, brand, or price range.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 px-4 py-2 bg-[#2563EB] text-white text-sm font-medium rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div key={activeCategory} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-tab-in">
          {filteredItems.map((item) => {
            const inCompare = compareIds.includes(item.id);
            const isFav = favourites.some((f) => f.itemId === item.id);
            return (
              <article
                key={item.id}
                className={`group bg-white dark:bg-slate-900 rounded-xl p-5 flex flex-col justify-between mp-card-interactive border ${
                  inCompare
                    ? 'border-[#2563EB]/60 dark:border-blue-500/60 ring-1 ring-[#2563EB]/20'
                    : 'border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 dark:hover:border-blue-500/50'
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openItemDetail(item)}
                    aria-label={`View details for ${item.title}`}
                    className="block w-full text-left cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <ProductVisual item={item} className="h-40 mb-4" />
                  </button>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#64748B] dark:text-slate-400">
                        {item.brandOrProvider}
                        {item.isDemo ? ' · Demo Data' : ' · Verified'}
                      </p>
                      <button
                        type="button"
                        onClick={() => openItemDetail(item)}
                        className="text-left text-base font-semibold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 mt-0.5 leading-snug cursor-pointer"
                      >
                        {item.title}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleFavourite(item)}
                      aria-label={isFav ? `Remove ${item.title} from favourites` : `Favourite ${item.title}`}
                      className={`p-1.5 rounded-lg border mp-btn-press cursor-pointer shrink-0 ${
                        isFav
                          ? 'border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/50 text-[#DC2626] dark:text-red-400'
                          : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] hover:border-[#FECACA]'
                      }`}
                    >
                      <Heart key={isFav ? 'fav-on' : 'fav-off'} className={`h-4 w-4 ${isFav ? 'fill-current animate-heart-pop' : ''}`} />
                    </button>
                  </div>

                  <p className="font-mono text-xl font-bold text-[#0F172A] dark:text-white tabular-nums mt-3">
                    {formatINR(item.priceInr, item.priceUnit)}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-2 leading-relaxed line-clamp-2">{item.summary}</p>

                  <dl className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-1.5 text-xs">
                    {category.specFields.slice(0, 4).map((field) => (
                      <div key={field.key} className="flex items-center justify-between gap-3">
                        <dt className="text-[#64748B] dark:text-slate-400 shrink-0">{field.label}</dt>
                        <dd className="text-[#0F172A] dark:text-slate-100 font-mono tabular-nums truncate text-right">
                          {formatSpecValue(item.specs[field.key])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCompare(item.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold mp-btn-press cursor-pointer ${
                      inCompare
                        ? 'bg-[#DBEAFE] dark:bg-blue-950 text-[#1D4ED8] dark:text-blue-300'
                        : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs'
                    }`}
                  >
                    <Scale className={`h-3.5 w-3.5 ${inCompare ? 'animate-bookmark-pop' : ''}`} />
                    <span>{inCompare ? 'Selected' : 'Compare'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openItemDetail(item)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 mp-btn-press cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recently Viewed strip */}
      {recentlyViewed.length > 0 && (
        <section className="pt-8 border-t border-[#E2E8F0] dark:border-slate-800">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white mb-4">Recently Viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentlyViewed.slice(0, 4).map((rv) => {
              const found = catalogItems.find((i) => i.id === rv.itemId);
              return (
                <button
                  key={rv.itemId}
                  type="button"
                  onClick={() => {
                    if (found) openItemDetail(found);
                  }}
                  className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 rounded-lg p-3 cursor-pointer flex items-center gap-3 mp-card-interactive"
                >
                  {found ? (
                    <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md">
                      <ProductVisual item={found} className="h-full" showBrandBadge={false} zoomOnHover={true} compact />
                    </div>
                  ) : (
                    <BrandMark name={rv.brandOrProvider} size="sm" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">{rv.title}</p>
                    <p className="text-xs font-mono tabular-nums text-[#2563EB] dark:text-blue-400 mt-0.5">{formatINR(rv.priceInr)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
