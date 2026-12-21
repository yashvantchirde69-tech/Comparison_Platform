import React from 'react';
import { Compass, Home, Scale, Search, Tv } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export const NotFoundPage: React.FC = () => {
  const { navigate } = usePlatform();

  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 text-center space-y-6">
      <div className="h-14 w-14 rounded-2xl bg-[#DBEAFE] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
        <Compass className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <p className="font-mono text-sm font-semibold text-[#2563EB] dark:text-blue-400">
          404 · Page Not Found
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          We couldn’t find that page
        </h1>
        <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
          The link you opened may be outdated or mistyped. Jump back into MyPlatform to compare 12 categories or explore OTT entertainment.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('compare', { category: 'smartphones' })}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          <Scale className="h-4 w-4" />
          <span>ComparePlan</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('entertainment')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          <Tv className="h-4 w-4" />
          <span>OTT Hub</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('search')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg transition-colors cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span>Search</span>
        </button>
      </div>
    </section>
  );
};
