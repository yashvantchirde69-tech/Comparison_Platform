import React from 'react';
import { ArrowRight, Mail, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { CATEGORIES } from '../data/categories';
import { RevealOnScroll } from './MotionPrimitives';

export const Footer: React.FC = () => {
  const { isAdmin } = useAuth();
  const { navigate, siteSettings } = usePlatform();

  return (
    <footer className="bg-white dark:bg-[#0F172A] border-t-2 border-t-[#172554] dark:border-t-slate-800 mt-20 transition-colors">
      <RevealOnScroll variant="fade" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <div>
              <p className="font-display text-xl font-bold tracking-tight text-[#172554] dark:text-white">
                {siteSettings.siteName}
              </p>
              <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400 mt-0.5">
                {siteSettings.tagline}
              </p>
            </div>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed max-w-sm">
              Structured multi-category comparison across devices, telecom, broadband, finance, and appliances alongside authorized OTT discovery.
            </p>
            <div className="space-y-1.5 text-xs text-[#64748B] dark:text-slate-400 pt-1">
              <p className="inline-flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>{siteSettings.supportEmail}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>India · Currency: INR (₹) · English</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => navigate('compare', { category: 'smartphones' })}
                className="group inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg mp-btn-press shadow-xs cursor-pointer whitespace-nowrap"
              >
                <span>ComparePlan</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('entertainment')}
                className="px-3.5 py-2 text-xs font-semibold border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg mp-btn-press cursor-pointer whitespace-nowrap"
              >
                OTT Hub
              </button>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 mb-3.5">
              Popular Comparisons
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              {CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => navigate('compare', { category: cat.slug })}
                    className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 mb-3.5">
              More Categories
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              {CATEGORIES.slice(6, 12).map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => navigate('compare', { category: cat.slug })}
                    className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-slate-100 mb-3.5">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('entertainment')}
                  className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                >
                  Entertainment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('search')}
                  className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                >
                  Global Search
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                >
                  My Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="hover:text-[#2563EB] dark:hover:text-blue-400 hover:translate-x-0.5 transition-all duration-150 cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('admin')}
                    className="text-[#2563EB] dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                  >
                    Admin Console
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B] dark:text-slate-400">
          <p className="sm:whitespace-nowrap">
            © {new Date().getFullYear()} {siteSettings.siteName} · All rights reserved
          </p>
          <p className="max-w-xl leading-relaxed">
            Illustrative starter records carry an explicit Demo Data label. Always confirm final prices, telecom tariffs, insurance brochures, and bank MITC directly with official providers.
          </p>
        </div>
      </RevealOnScroll>
    </footer>
  );
};
