import React from 'react';
import { Compass, Home, Scale, Search, Tv } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { MyPlatformLogo } from '../components/MyPlatformLogo';

export const NotFoundPage: React.FC = () => {
  const { navigate } = usePlatform();

  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-2xl p-8 sm:p-12 text-center shadow-sm space-y-6 animate-fade-up">
        <div className="flex justify-center">
          <MyPlatformLogo size="md" />
        </div>

        <div className="h-14 w-14 rounded-2xl bg-[#DBEAFE] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs sm:text-sm font-semibold text-[#2563EB] dark:text-blue-400 uppercase tracking-wider">
            Error 404 · Page Not Found
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-white tracking-tight">
            We couldn’t find that page
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 max-w-lg mx-auto leading-relaxed">
            The link you opened may be outdated, moved, or mistyped. Head back to MyPlatform to compare 12 categories or explore OTT entertainment.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg mp-btn-press shadow-xs cursor-pointer"
          >
            <Home className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('compare', { category: 'smartphones' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg mp-btn-press cursor-pointer"
          >
            <Scale className="h-4 w-4" />
            <span>ComparePlan</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('entertainment')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg mp-btn-press cursor-pointer"
          >
            <Tv className="h-4 w-4" />
            <span>OTT Hub</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('search')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-sm font-medium rounded-lg mp-btn-press cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>

        <p className="text-xs text-[#64748B] dark:text-slate-400 pt-2">
          Need help finding a listing or reporting a broken link?{' '}
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
          >
            Contact our team
          </button>
          .
        </p>
      </div>
    </section>
  );
};
