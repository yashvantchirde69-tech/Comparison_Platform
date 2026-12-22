import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  LineChart,
  Search,
  Store,
  Tag,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { VERIFIED_DEALS } from '../data/dealsAndAlerts';
import { getCategoryBySlug } from '../data/categories';
import { formatINR, formatRelativeTime } from '../lib/formatters';
import { BrandMark } from '../components/BrandMark';
import { Breadcrumbs } from '../components/MotionPrimitives';
import { ProductVisual } from '../components/ProductVisual';

export const DealsPage: React.FC = () => {
  const {
    catalogItems,
    priceAlerts,
    removePriceAlert,
    openItemDetail,
    navigate,
  } = usePlatform();
  const [search, setSearch] = useState('');

  const quickWatchCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pool = catalogItems.filter((i) => i.priceInr > 0 && !priceAlerts.some((a) => a.itemId === i.id));
    if (!q) return pool.slice(0, 6);
    return pool
      .filter((i) => {
        const cat = getCategoryBySlug(i.categorySlug);
        return `${i.title} ${i.brandOrProvider} ${cat.name}`.toLowerCase().includes(q);
      })
      .slice(0, 6);
  }, [catalogItems, priceAlerts, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'Deals & Price Intelligence' },
        ]}
      />

      <div className="max-w-3xl">
        <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 mb-1">
          Transparent Pricing Foundation
        </p>
        <h1 className="text-3xl font-bold text-[#0F172A] dark:text-white tracking-tight">
          Deals, Offers &amp; Price Intelligence
        </h1>
        <p className="text-sm text-[#64748B] dark:text-slate-400 mt-1.5 leading-relaxed">
          Track target prices locally in your browser and view real feed integration status. MyPlatform never invents fake discounts, expired coupon codes, fake retailer prices, or simulated historical price charts.
        </p>
      </div>

      {/* Status Architecture Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
            <Tag className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <span>Verified Deals Feed</span>
          </div>
          <p className="font-mono text-lg font-bold text-[#64748B] dark:text-slate-300">
            {VERIFIED_DEALS.length} Live Offers
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
            Merchant affiliate/feed APIs are not connected yet. Only verified merchant offers will appear here.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
            <LineChart className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <span>Price History Tracking</span>
          </div>
          <p className="font-mono text-lg font-bold text-[#64748B] dark:text-slate-300">
            Unavailable
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
            Historical price graphs and lowest-recorded badges unlock once real timestamped snapshots are ingested.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
            <Bell className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <span>My Target-Price Watchlist</span>
          </div>
          <p className="font-mono text-lg font-bold text-[#0F172A] dark:text-white tabular-nums">
            {priceAlerts.length} Saved {priceAlerts.length === 1 ? 'Alert' : 'Alerts'}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-400 leading-relaxed">
            Stored safely in this browser workspace. Open any listing to set or update a target INR price.
          </p>
        </div>
      </div>

      {/* Verified Deals Empty State */}
      <section className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-8 sm:p-10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                Multi-Seller Deals &amp; Offers
              </h2>
              <p className="text-sm text-[#64748B] dark:text-slate-400 mt-0.5 max-w-2xl leading-relaxed">
                No verified live merchant feeds are connected right now. Instead of showing fabricated discount percentages or placeholder coupon codes, this section stays transparent until an authorized merchant integration is enabled.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('compare', { category: 'smartphones' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#172554] dark:bg-blue-600 hover:bg-[#1E3A8A] dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shrink-0 cursor-pointer"
          >
            <span>Compare Catalog Prices</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Active Target-Price Watchlist */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
            Your Active Target-Price Alerts ({priceAlerts.length})
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Local client-side watchlist comparing your target INR price against current catalog listing figures.
          </p>
        </div>

        {priceAlerts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-xl p-8 text-center space-y-2">
            <Bell className="h-6 w-6 text-[#64748B] dark:text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
              No target-price alerts saved yet
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400 max-w-md mx-auto">
              Select any product below or open a product detail modal anywhere on MyPlatform to add it to your local price watchlist.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {priceAlerts.map((alert) => {
              const liveItem = catalogItems.find((i) => i.id === alert.itemId);
              const cat = getCategoryBySlug(alert.categorySlug);
              const currentPrice = liveItem ? liveItem.priceInr : alert.currentPriceInr;
              const met = currentPrice <= alert.targetPriceInr;
              return (
                <article
                  key={alert.itemId}
                  className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <BrandMark name={alert.brandOrProvider} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {cat.shortName} · {alert.isDemo ? 'Demo Data' : 'Catalog'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (liveItem) openItemDetail(liveItem);
                          else navigate('compare', { category: alert.categorySlug });
                        }}
                        className="text-left text-sm font-bold text-[#0F172A] dark:text-white hover:text-[#2563EB] dark:hover:text-blue-400 truncate block w-full cursor-pointer"
                      >
                        {alert.itemTitle}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removePriceAlert(alert.itemId)}
                      aria-label={`Remove price alert for ${alert.itemTitle}`}
                      className="p-1 text-[#64748B] hover:text-[#DC2626] dark:hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs">
                    <div>
                      <p className="text-[#64748B] dark:text-slate-400">Listed</p>
                      <p className="font-mono font-bold text-[#0F172A] dark:text-white tabular-nums">
                        {formatINR(currentPrice, alert.priceUnit)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#64748B] dark:text-slate-400">Your Target</p>
                      <p className={`font-mono font-bold tabular-nums ${met ? 'text-[#16A34A] dark:text-emerald-400' : 'text-[#2563EB] dark:text-blue-400'}`}>
                        {formatINR(alert.targetPriceInr, alert.priceUnit)}
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                    {met ? 'At or below target reference price' : 'Watching locally'} · Added {formatRelativeTime(alert.createdAt)}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick-Add to Watchlist Picker */}
      <section className="space-y-4 pt-4 border-t border-[#E2E8F0] dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              Pick a Listing to Track
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Open any item to inspect its Price Intelligence panel and set a local target alert.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-[#64748B] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or brands..."
              aria-label="Search catalog to track price"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border border-[#E2E8F0] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickWatchCandidates.map((item) => {
            const cat = getCategoryBySlug(item.categorySlug);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openItemDetail(item)}
                className="group text-left bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 hover:border-[#2563EB]/50 rounded-xl p-3.5 flex items-center gap-3.5 mp-card-interactive cursor-pointer"
              >
                <div className="h-14 w-16 shrink-0 rounded-md overflow-hidden">
                  <ProductVisual item={item} className="h-full" showBrandBadge={false} compact />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                    {item.brandOrProvider} · {cat.shortName}
                  </p>
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">{item.title}</p>
                  <p className="text-xs font-mono font-bold text-[#2563EB] dark:text-blue-400 tabular-nums mt-0.5">
                    {formatINR(item.priceInr, item.priceUnit)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
