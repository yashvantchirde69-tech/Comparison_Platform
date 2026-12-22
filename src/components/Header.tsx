import React, { useState } from 'react';
import { Menu, X, Moon, Sun, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import { useTheme } from '../context/ThemeContext';
import { NotificationCenter } from './NotificationCenter';
import { MyPlatformLogo } from './MyPlatformLogo';
import type { AppPage } from '../types';

const NAV_ITEMS: { id: AppPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'compare', label: 'Compare' },
  { id: 'ai-tools', label: 'AI Tools' },
  { id: 'guides', label: 'Guides' },
  { id: 'deals', label: 'Deals' },
  { id: 'entertainment', label: 'Entertainment' },
];

export const Header: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { page, navigate, setAuthModalOpen } = usePlatform();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppPage) => {
    navigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800/90 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-1.5 sm:gap-8">
        {/* Zone 1: Brand mark + single-line wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          aria-label="MyPlatform home"
          className="inline-flex items-center hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MyPlatformLogo size="sm" />
        </button>

        {/* Zone 2: 6 concise single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-3.5 lg:gap-7">
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer group ${
                  active
                    ? 'text-[#2563EB] dark:text-blue-400'
                    : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[17px] h-0.5 rounded-full bg-[#2563EB] dark:bg-blue-400 transition-[opacity,transform] duration-200 origin-center ${
                    active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0 group-hover:opacity-40 group-hover:scale-x-75'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search icon + Notifications + Theme switch + 1 primary action */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('search')}
            aria-label="Global search"
            title="Search"
            className={`hidden md:flex h-8 w-8 sm:h-10 sm:w-10 rounded-lg border items-center justify-center transition-colors cursor-pointer shrink-0 ${
              page === 'search'
                ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400'
                : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <NotificationCenter />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => handleNav('account')}
              className="h-8 sm:h-10 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-[background-color,transform] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="h-8 sm:h-10 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-[background-color,transform] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="md:hidden h-8 w-8 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 cursor-pointer shrink-0"
          >
            {mobileOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-[#0F172A] px-4 py-3 space-y-1 animate-page-in shadow-lg">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                page === item.id
                  ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#172554] dark:text-blue-300'
                  : 'text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            aria-current={page === 'search' ? 'page' : undefined}
            onClick={() => handleNav('search')}
            className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              page === 'search'
                ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                : 'text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            Global Search
          </button>
          <button
            type="button"
            aria-current={page === 'brands' ? 'page' : undefined}
            onClick={() => handleNav('brands')}
            className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              page === 'brands'
                ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                : 'text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            Brand Directory
          </button>
          <button
            type="button"
            aria-current={page === 'about' ? 'page' : undefined}
            onClick={() => handleNav('about')}
            className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              page === 'about'
                ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                : 'text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            About Us
          </button>
          <button
            type="button"
            aria-current={page === 'contact' ? 'page' : undefined}
            onClick={() => handleNav('contact')}
            className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              page === 'contact'
                ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                : 'text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
            }`}
          >
            Contact Us
          </button>
          {isAdmin && (
            <button
              type="button"
              aria-current={page === 'admin' ? 'page' : undefined}
              onClick={() => handleNav('admin')}
              className={`block w-full text-left px-3.5 py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                page === 'admin'
                  ? 'bg-[#DBEAFE] dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                  : 'text-[#2563EB] dark:text-blue-400 hover:bg-[#DBEAFE]/50 dark:hover:bg-blue-950/40'
              }`}
            >
              Admin Dashboard
            </button>
          )}
        </div>
      )}
    </header>
  );
};
