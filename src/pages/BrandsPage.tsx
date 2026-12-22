import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { CATEGORIES, getCategoryBySlug } from '../data/categories';
import { BrandMark, POPULAR_BRANDS } from '../components/BrandMark';
import { Breadcrumbs } from '../components/MotionPrimitives';
import type { CategorySlug } from '../types';

interface AggregatedBrand {
  name: string;
  count: number;
  categories: CategorySlug[];
  isDemoOnly: boolean;
  isPopular: boolean;
}

export const BrandsPage: React.FC = () => {
  const { catalogItems, navigate } = usePlatform();
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'featured' | 'demo'>('all');

  const popularNames = useMemo(() => new Set(POPULAR_BRANDS.map((b) => b.name.toLowerCase())), []);

  const allBrands = useMemo<AggregatedBrand[]>(() => {
    const map = new Map<string, { name: string; count: number; cats: Set<CategorySlug>; hasReal: boolean }>();
    for (const item of catalogItems) {
      const key = item.brandOrProvider.trim().toLowerCase();
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.cats.add(item.categorySlug);
        if (!item.isDemo) existing.hasReal = true;
      } else {
        map.set(key, {
          name: item.brandOrProvider.trim(),
          count: 1,
          cats: new Set([item.categorySlug]),
          hasReal: !item.isDemo,
        });
      }
    }

    return Array.from(map.values())
      .map((b) => ({
        name: b.name,
        count: b.count,
        categories: Array.from(b.cats),
        isDemoOnly: !b.hasReal && !popularNames.has(b.name.toLowerCase()),
        isPopular: popularNames.has(b.name.toLowerCase()),
      }))
      .sort((a, b) => Number(b.isPopular) - Number(a.isPopular) || b.count - a.count || a.name.localeCompare(b.name));
  }, [catalogItems, popularNames]);

  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allBrands.filter((b) => {
      if (filterMode === 'featured' && !b.isPopular) return false;
      if (filterMode === 'demo' && b.isPopular) return false;
      if (!q) return true;
      const catNames = b.categories.map((slug) => getCategoryBySlug(slug).name).join(' ');
      return `${b.name} ${catNames}`.toLowerCase().includes(q);
    });
  }, [allBrands, filterMode, query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Brand Directory' },
        ]}
      />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
            Brand &amp; Provider Discovery
          </p>
          <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
            Brands &amp; Providers Directory
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 leading-relaxed">
            Explore {allBrands.length} brands, telecom operators, banks, OTT platforms, and synthetic demo providers indexed across all {CATEGORIES.length} comparison categories.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search brand or category..."
            aria-label="Search brands and providers"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Featured Brands Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
          Featured Brands &amp; Operators ({POPULAR_BRANDS.length})
        </h2>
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
      </section>

      {/* Filter Bar for Complete Directory */}
      <section className="space-y-4 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            All Indexed Providers ({filteredBrands.length})
          </h2>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-subtle">
            {([
              { id: 'all', label: 'All' },
              { id: 'featured', label: 'Featured' },
              { id: 'demo', label: 'Other / Demo Providers' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border ${
                  filterMode === tab.id
                    ? 'bg-[#172554] dark:bg-blue-600 text-white border-[#172554] dark:border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#64748B] dark:text-slate-400">
          Real brand marks appear only for verified logo entries in our brand library. Synthetic demo providers use a neutral building emblem and never imply official trademark affiliation.
        </p>

        {filteredBrands.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
            No brands match your filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBrands.map((brand) => {
              const primaryCat = brand.categories[0];
              return (
                <div
                  key={brand.name}
                  className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <BrandMark name={brand.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0F172A] dark:text-white truncate">{brand.name}</p>
                      <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                        {brand.count} {brand.count === 1 ? 'listing' : 'listings'}
                        {brand.isDemoOnly ? ' · Demo Provider' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {brand.categories.slice(0, 4).map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => navigate('compare', { category: slug, brand: brand.name })}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#334155] dark:text-slate-200 hover:border-[#2563EB]/50 hover:text-[#2563EB] dark:hover:text-blue-400 cursor-pointer"
                      >
                        {getCategoryBySlug(slug).shortName}
                      </button>
                    ))}
                    {brand.categories.length > 4 && (
                      <span className="px-2 py-1 text-[11px] text-[#64748B] dark:text-slate-400">
                        +{brand.categories.length - 4} more
                      </span>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => navigate('compare', { category: primaryCat, brand: brand.name })}
                      className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <span>View in {getCategoryBySlug(primaryCat).shortName}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('search', { query: brand.name })}
                      className="text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                    >
                      Search all
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
