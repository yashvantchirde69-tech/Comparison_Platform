import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { formatINR } from '../lib/formatters';
import { BrandMark } from './BrandMark';

export const CompareBar: React.FC = () => {
  const { compareIds, catalogItems, removeCompare, clearCompare, navigate, page } = usePlatform();

  if (compareIds.length === 0) return null;

  const selected = compareIds
    .map((id) => catalogItems.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  if (selected.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Comparison tray"
      className="fixed bottom-4 inset-x-0 z-30 px-4 pointer-events-none animate-fade-up"
    >
      <div className="max-w-4xl mx-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-[#E2E8F0] dark:border-slate-700 shadow-xl rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-subtle">
          <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 whitespace-nowrap shrink-0 pr-1">
            Compare ({selected.length}/4):
          </span>
          {selected.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg px-2 py-1 text-xs shrink-0 max-w-[205px] animate-tab-in"
            >
              <BrandMark name={item.brandOrProvider} size="xs" />
              <span className="truncate font-medium text-[#0F172A] dark:text-slate-100">{item.title}</span>
              <span className="text-[#64748B] dark:text-slate-400 font-mono tabular-nums hidden md:inline">
                {formatINR(item.priceInr)}
              </span>
              <button
                type="button"
                onClick={() => removeCompare(item.id)}
                aria-label={`Remove ${item.title}`}
                className="text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            onClick={clearCompare}
            className="px-3 py-1.5 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white mp-btn-press cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              const targetCat = selected[0].categorySlug;
              navigate('compare', { category: targetCat, compareIds });
              if (page === 'compare') {
                const el = document.getElementById('comparison-matrix');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="group inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg mp-btn-press shadow-xs whitespace-nowrap cursor-pointer"
          >
            <span>Compare Now</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
