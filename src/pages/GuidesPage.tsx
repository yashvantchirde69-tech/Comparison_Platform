import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Newspaper,
  Scale,
  Search,
  Star,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { EDITORIAL_ARTICLES, EDITORIAL_EMPTY_NOTICES } from '../data/editorialContent';
import { getCategoryBySlug } from '../data/categories';
import { CategoryThumb } from '../components/CategoryThumb';
import { ProductVisual } from '../components/ProductVisual';
import { Breadcrumbs } from '../components/MotionPrimitives';
import { formatINR } from '../lib/formatters';
import type { EditorialArticle, EditorialKind } from '../types';

type FilterKind = 'all' | EditorialKind;

const FILTER_TABS: { id: FilterKind; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'All Editorial', icon: BookOpen },
  { id: 'buying-guide', label: 'Buying Guides', icon: BookOpen },
  { id: 'explainer', label: 'Explainers', icon: FileText },
  { id: 'news', label: 'News', icon: Newspaper },
  { id: 'review', label: 'Reviews', icon: Star },
];

export const GuidesPage: React.FC = () => {
  const { catalogItems, navigate, openItemDetail } = usePlatform();
  const [filter, setFilter] = useState<FilterKind>('all');
  const [query, setQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<EditorialArticle | null>(null);

  useEffect(() => {
    if (!activeArticle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeArticle]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EDITORIAL_ARTICLES.filter((a) => {
      if (filter !== 'all' && a.kind !== filter) return false;
      if (!q) return true;
      const cat = getCategoryBySlug(a.categorySlug);
      return `${a.title} ${a.summary} ${cat.name} ${a.keyTakeaways.join(' ')}`.toLowerCase().includes(q);
    });
  }, [filter, query]);

  const relatedItems = useMemo(() => {
    if (!activeArticle) return [];
    return catalogItems.filter((i) => i.categorySlug === activeArticle.categorySlug).slice(0, 3);
  }, [activeArticle, catalogItems]);

  const showEmptyNotice = filter === 'news' || filter === 'review';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Guides & Reviews' },
        ]}
      />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
            Editorial &amp; Buying Frameworks
          </p>
          <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
            Reviews, News &amp; Buying Guides
          </h1>
          <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 leading-relaxed">
            Evergreen checklists and specification explainers to help you compare devices, plans, and policies critically. Live news dispatches and hands-on product reviews appear here only when published from verified sources.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter guides by topic or category..."
            aria-label="Filter buying guides"
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-subtle">
        {FILTER_TABS.map((t) => {
          const Icon = t.icon;
          const active = filter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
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

      {/* Honest Editorial Disclosure */}
      <div className="bg-[#EFF6FF]/70 dark:bg-blue-950/30 border border-[#BFDBFE] dark:border-blue-900/60 rounded-xl p-4 text-xs text-[#1E3A8A] dark:text-blue-200 leading-relaxed">
        <strong>Transparency note:</strong> The buying guides and explainers below are reusable MyPlatform editorial templates with zero fabricated journalist profiles, fake news dates, or invented star ratings.
      </div>

      {/* Empty States for News / Reviews */}
      {showEmptyNotice ? (
        <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-10 sm:p-12 text-center space-y-4">
          <div className="h-12 w-12 rounded-xl bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-400 flex items-center justify-center mx-auto">
            {filter === 'news' ? <Newspaper className="h-6 w-6" /> : <Star className="h-6 w-6" />}
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              {EDITORIAL_EMPTY_NOTICES[filter].title}
            </h2>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              {EDITORIAL_EMPTY_NOTICES[filter].description}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setFilter('buying-guide')}
              className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Browse Buying Guides
            </button>
            <button
              type="button"
              onClick={() => navigate('compare', { category: 'smartphones' })}
              className="px-4 py-2 border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Open Compare Engine
            </button>
          </div>
        </section>
      ) : filteredArticles.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0F172A] dark:text-white">No guides match “{query}”</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            Reset search &amp; filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map((article) => {
            const cat = getCategoryBySlug(article.categorySlug);
            return (
              <article
                key={article.id}
                className="group bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/45 rounded-xl overflow-hidden flex flex-col justify-between mp-card-interactive"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setActiveArticle(article)}
                    className="block w-full h-40 overflow-hidden cursor-pointer"
                    aria-label={`Read guide: ${article.title}`}
                  >
                    <CategoryThumb
                      slug={article.categorySlug}
                      name={cat.name}
                      className="h-full w-full"
                      roundedClass="rounded-none"
                      zoomOnHover
                    />
                  </button>
                  <div className="p-5 space-y-2.5">
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      {article.kind === 'explainer' ? 'Explainer' : 'Buying Guide'} · {cat.shortName} · {article.readMinutes} min read
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveArticle(article)}
                      className="text-left text-base font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 leading-snug cursor-pointer"
                    >
                      {article.title}
                    </button>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed line-clamp-3">
                      {article.summary}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveArticle(article)}
                    className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <span>Read framework</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('compare', { category: article.categorySlug })}
                    className="text-[#475569] dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400 cursor-pointer"
                  >
                    Compare {cat.shortName}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Editorial-Ready Slots for News & Reviews when viewing All */}
      {filter === 'all' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4">
          <div className="bg-white dark:bg-slate-900 border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
              <Newspaper className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
              <span>Latest Tech &amp; Market News Feed</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              {EDITORIAL_EMPTY_NOTICES.news.description}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-xl p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
              <Star className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
              <span>Verified Expert &amp; Hands-On Reviews</span>
            </div>
            <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
              {EDITORIAL_EMPTY_NOTICES.review.description}
            </p>
          </div>
        </section>
      )}

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeArticle.title}
          onClick={() => setActiveArticle(null)}
          className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-2xl w-full max-w-3xl max-h-[88vh] overflow-y-auto shadow-2xl animate-modal-in"
          >
            <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 px-6 py-4 flex items-start justify-between gap-4 z-10">
              <div className="min-w-0">
                <p className="text-xs text-[#2563EB] dark:text-blue-400 font-semibold">
                  {activeArticle.statusLabel} · {activeArticle.readMinutes} min read
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-white mt-0.5 leading-snug">
                  {activeArticle.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close guide"
                className="p-1.5 rounded-lg text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
                {activeArticle.summary}
              </p>

              <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-white">
                  Key Takeaways
                </h3>
                <ul className="space-y-1.5 text-sm text-[#334155] dark:text-slate-300">
                  {activeArticle.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-5">
                {activeArticle.sections.map((section) => (
                  <div key={section.heading} className="space-y-2">
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white">{section.heading}</h3>
                    <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">{section.body}</p>
                    {section.checklist && (
                      <ul className="pt-1 space-y-1.5 text-xs text-[#334155] dark:text-slate-300 pl-4 list-disc">
                        {section.checklist.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>

              {/* Linked Catalog Items */}
              {relatedItems.length > 0 && (
                <div className="pt-5 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                      Related {getCategoryBySlug(activeArticle.categorySlug).name} (Demo Catalog)
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        const slug = activeArticle.categorySlug;
                        const ids = relatedItems.map((i) => i.id);
                        setActiveArticle(null);
                        navigate('compare', { category: slug, compareIds: ids });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Scale className="h-3.5 w-3.5" />
                      <span>Compare these {relatedItems.length} side by side</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {relatedItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveArticle(null);
                          openItemDetail(item);
                        }}
                        className="text-left bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700 hover:border-[#2563EB]/50 rounded-lg p-3 space-y-2 cursor-pointer"
                      >
                        <div className="h-20 rounded-md overflow-hidden">
                          <ProductVisual item={item} className="h-full" showBrandBadge={false} compact />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">{item.title}</p>
                          <p className="text-[11px] font-mono tabular-nums text-[#2563EB] dark:text-blue-400 mt-0.5">
                            {formatINR(item.priceInr, item.priceUnit)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Categories */}
              <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#64748B] dark:text-slate-400 font-medium">Related categories:</span>
                {activeArticle.relatedCategories.map((slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      setActiveArticle(null);
                      navigate('compare', { category: slug });
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:border-[#2563EB]/50 cursor-pointer"
                  >
                    {getCategoryBySlug(slug).shortName}
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-[#64748B] dark:text-slate-400 pt-2">
                {activeArticle.authorLabel}. Confirm official technical specs, tariffs, and financial terms directly with respective brands and providers.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
