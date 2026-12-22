import React, { useMemo, useState } from 'react';
import { Bell, BellOff, Info, LineChart, Store, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PRICE_HISTORY_BY_ITEM } from '../data/dealsAndAlerts';
import { formatINR } from '../lib/formatters';
import type { CatalogItem } from '../types';

interface PriceIntelligencePanelProps {
  item: CatalogItem;
}

export const PriceIntelligencePanel: React.FC<PriceIntelligencePanelProps> = ({ item }) => {
  const { priceAlerts, addPriceAlert, removePriceAlert } = usePlatform();

  const existingAlert = useMemo(
    () => priceAlerts.find((a) => a.itemId === item.id) ?? null,
    [priceAlerts, item.id]
  );

  const suggestedTarget = useMemo(() => {
    if (item.priceInr <= 0) return 0;
    return Math.max(1, Math.round(item.priceInr * 0.9));
  }, [item.priceInr]);

  const [targetInput, setTargetInput] = useState<string>(
    existingAlert ? String(existingAlert.targetPriceInr) : suggestedTarget > 0 ? String(suggestedTarget) : ''
  );
  const [inputError, setInputError] = useState('');

  const history = PRICE_HISTORY_BY_ITEM[item.id] ?? [];
  const lowestRecorded = history.length > 0 ? Math.min(...history.map((p) => p.priceInr)) : null;

  const handleSetAlert = (e: React.FormEvent) => {
    e.preventDefault();
    setInputError('');
    const numeric = Number(targetInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setInputError('Enter a valid target price in INR greater than 0.');
      return;
    }
    addPriceAlert(item, Math.round(numeric));
  };

  return (
    <div className="bg-[#F8FAFC] dark:bg-slate-800/50 border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-slate-100">
            Price Intelligence &amp; Watchlist
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
            Transparent tracking status and local target-price alerts saved in this browser.
          </p>
        </div>
        <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
          {item.isDemo ? 'Illustrative reference price' : 'Catalog listing price'}
        </span>
      </div>

      {/* Honest Tracking Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Listed Reference</p>
          <p className="font-mono text-sm font-bold text-[#0F172A] dark:text-white tabular-nums mt-0.5">
            {formatINR(item.priceInr, item.priceUnit)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Lowest Recorded</p>
          <p className="font-mono text-sm font-semibold text-[#64748B] dark:text-slate-300 tabular-nums mt-0.5">
            {lowestRecorded !== null ? formatINR(lowestRecorded, item.priceUnit) : 'Not tracked yet'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg p-3">
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Live Seller Feeds</p>
          <p className="text-sm font-semibold text-[#64748B] dark:text-slate-300 mt-0.5">
            Unavailable
          </p>
        </div>
      </div>

      {/* Multi-Seller & Price History Empty Placeholders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="bg-white dark:bg-slate-900 border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-lg p-3 flex items-start gap-2.5">
          <LineChart className="h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#0F172A] dark:text-slate-200">Historical Price Chart</p>
            <p className="text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
              No verified historical snapshots exist for this item. Charts appear only once real timestamped price feeds are connected.
            </p>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-dashed border-[#CBD5E1] dark:border-slate-700 rounded-lg p-3 flex items-start gap-2.5">
          <Store className="h-4 w-4 text-[#64748B] dark:text-slate-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#0F172A] dark:text-slate-200">Multi-Seller Offers</p>
            <p className="text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
              Authorized retailer APIs are not connected. Always verify live checkout prices, bank offers, and warranty terms directly with sellers.
            </p>
          </div>
        </div>
      </div>

      {/* Client-side Target-Price Alert Watchlist */}
      <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-700/80 space-y-2.5">
        {existingAlert ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#BFDBFE] dark:border-blue-900/70 rounded-lg px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="h-4 w-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
              <p className="text-xs text-[#1E3A8A] dark:text-blue-200">
                Watching at target{' '}
                <span className="font-mono font-bold tabular-nums">
                  {formatINR(existingAlert.targetPriceInr, existingAlert.priceUnit)}
                </span>
                {item.priceInr <= existingAlert.targetPriceInr
                  ? ' · Listed price is already at or below your target'
                  : ' · Saved locally in this browser'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => removePriceAlert(item.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] dark:text-red-400 hover:underline shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove alert</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetAlert} className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1 min-w-0">
              <label
                htmlFor={`price-alert-${item.id}`}
                className="block text-xs font-semibold text-[#0F172A] dark:text-slate-200 mb-1"
              >
                Set Target-Price Alert (INR)
              </label>
              <input
                id={`price-alert-${item.id}`}
                type="number"
                min={1}
                step={1}
                value={targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value);
                  if (inputError) setInputError('');
                }}
                placeholder={suggestedTarget > 0 ? `e.g. ${suggestedTarget}` : 'Enter target INR'}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white border border-[#CBD5E1] dark:border-slate-700 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Watch Price</span>
            </button>
          </form>
        )}
        {inputError && <p className="text-xs text-[#DC2626] dark:text-red-400">{inputError}</p>}
        <p className="flex items-start gap-1.5 text-[11px] text-[#64748B] dark:text-slate-400 leading-relaxed">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Target-price alerts are stored locally in your browser workspace without modifying cloud data. Live automated email/push drop notifications require connecting an authorized merchant price feed.
          </span>
        </p>
      </div>
    </div>
  );
};

export const PriceAlertEmptyBadge: React.FC = () => (
  <div className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400">
    <BellOff className="h-3.5 w-3.5" />
    <span>Live automated merchant price alerts are not connected yet.</span>
  </div>
);
