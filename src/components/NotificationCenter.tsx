import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  CheckCheck,
  Heart,
  Play,
  Scale,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { formatRelativeTime } from '../lib/formatters';
import type { AppNotification, NotificationKind } from '../types';

function KindIcon({ kind }: { kind: NotificationKind }) {
  switch (kind) {
    case 'compare':
      return <Scale className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />;
    case 'favourite':
      return <Heart className="h-4 w-4 text-[#DC2626] dark:text-red-400" />;
    case 'watchlist':
      return <Bookmark className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />;
    case 'playback':
      return <Play className="h-4 w-4 text-[#16A34A] dark:text-emerald-400" />;
    case 'price-alert':
      return <Bell className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />;
    case 'admin':
      return <Shield className="h-4 w-4 text-[#172554] dark:text-blue-300" />;
    default:
      return <User className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />;
  }
}

export const NotificationCenter: React.FC = () => {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    navigate,
  } = usePlatform();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleSelect = (n: AppNotification) => {
    markNotificationRead(n.id);
    if (n.targetPage) {
      navigate(n.targetPage, {
        category: n.targetCategory,
        ottId: n.targetOttId,
      });
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} unread)` : ''}`}
        aria-expanded={open}
        title="Notifications & Activity"
        className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
      >
        <Bell className="h-4 w-4" />
        {unreadNotificationsCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#0F172A] tabular-nums"
          >
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications and activity center"
          className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[72px] sm:top-12 sm:w-[360px] bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-50 animate-dropdown-in"
        >
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Activity & Notifications
              </h2>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                {unreadNotificationsCount > 0
                  ? `${unreadNotificationsCount} unread`
                  : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#2563EB] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-blue-950/60 rounded-md cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Read all</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={clearNotifications}
                  className="p-1.5 text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-[#FEF2F2] dark:hover:bg-red-950/40 rounded-md cursor-pointer"
                  aria-label="Clear all notifications"
                  title="Clear all"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto scrollbar-subtle divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-1.5">
                <Bell className="h-7 w-7 text-[#CBD5E1] dark:text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-[#0F172A] dark:text-slate-200">
                  No notifications yet
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Save a comparison, favourite a product, or update your watchlist to see activity here.
                </p>
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleSelect(n)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                    n.read
                      ? 'bg-white dark:bg-slate-900 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60'
                      : 'bg-[#EFF6FF]/65 dark:bg-blue-950/25 hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40'
                  }`}
                >
                  <div className="h-8 w-8 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <KindIcon kind={n.kind} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 leading-snug">
                        {n.title}
                      </p>
                      {!n.read && (
                        <span
                          aria-label="Unread"
                          className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0 mt-1"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                      {n.detail}
                    </p>
                    <p className="text-[10px] font-mono text-[#64748B] dark:text-slate-400 mt-1">
                      {formatRelativeTime(n.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
