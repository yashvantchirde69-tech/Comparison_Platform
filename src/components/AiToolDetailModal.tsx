import React, { useEffect, useMemo } from 'react';
import { X, ExternalLink, Scale, CheckCircle2, AlertCircle, Calendar, Info } from 'lucide-react';
import { AiToolLogo } from './AiToolLogo';
import { AI_USE_CASE_LABELS } from '../data/aiToolsCatalog';
import { sanitizeUrl } from '../lib/validation';
import type {
  AiFeatureDef,
  AiFeatureStatus,
  AiModelRecord,
  AiPlanRecord,
  AiToolFeatureAvailability,
  AiToolRecord,
} from '../types/aiTools';

interface AiToolDetailModalProps {
  tool: AiToolRecord;
  models: AiModelRecord[];
  plans: AiPlanRecord[];
  features: AiFeatureDef[];
  availability: AiToolFeatureAvailability[];
  inCompare: boolean;
  onToggleCompare: (toolId: string) => void;
  onClose: () => void;
}

const STATUS_STYLE: Record<AiFeatureStatus, string> = {
  Supported: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  'Not Supported': 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  Limited: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  'Plan Dependent': 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  'Not Verified': 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

function formatPriceCell(plan: AiPlanRecord): string {
  if (plan.planType === 'api') {
    return plan.apiRateSummary || 'Not verified';
  }
  const parts: string[] = [];
  if (plan.priceUsdMonthly !== null) {
    parts.push(plan.priceUsdMonthly === 0 ? '$0' : `$${plan.priceUsdMonthly}/mo`);
  } else {
    parts.push('USD: Not available');
  }
  if (plan.priceInrMonthly !== null) {
    parts.push(
      plan.priceInrMonthly === 0
        ? '₹0'
        : `₹${plan.priceInrMonthly.toLocaleString('en-IN')}/mo`
    );
  } else {
    parts.push('INR: Not published');
  }
  return parts.join(' · ');
}

export const AiToolDetailModal: React.FC<AiToolDetailModalProps> = ({
  tool,
  models,
  plans,
  features,
  availability,
  inCompare,
  onToggleCompare,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toolModels = useMemo(() => models.filter((m) => m.toolId === tool.id && m.isActive), [models, tool.id]);
  const freePlans = useMemo(
    () => plans.filter((p) => p.toolId === tool.id && p.planType === 'free-consumer' && p.isActive),
    [plans, tool.id]
  );
  const paidPlans = useMemo(
    () => plans.filter((p) => p.toolId === tool.id && p.planType === 'paid-consumer' && p.isActive),
    [plans, tool.id]
  );
  const apiPlans = useMemo(
    () => plans.filter((p) => p.toolId === tool.id && p.planType === 'api' && p.isActive),
    [plans, tool.id]
  );

  const availMap = useMemo(() => {
    const map = new Map<string, AiToolFeatureAvailability>();
    for (const row of availability) {
      if (row.toolId === tool.id) {
        map.set(row.featureId, row);
      }
    }
    return map;
  }, [availability, tool.id]);

  const safeWebsite = sanitizeUrl(tool.officialWebsite);
  const safePricing = sanitizeUrl(tool.pricingUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-tool-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-page-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-[#E2E8F0] dark:border-slate-800 shrink-0">
          <div className="flex items-start gap-4 min-w-0">
            <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">{tool.company}</p>
              <h2
                id="ai-tool-modal-title"
                className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white tracking-tight"
              >
                {tool.name}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Last verified: {tool.lastVerifiedDate}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI tool details"
            className="h-9 w-9 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleCompare(tool.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                inCompare
                  ? 'bg-[#172554] text-white hover:bg-[#1E3A8A]'
                  : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
              }`}
            >
              <Scale className="h-4 w-4" />
              <span>{inCompare ? 'Selected for Comparison' : 'Add to Comparison'}</span>
            </button>

            {safeWebsite && (
              <a
                href={safeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
              >
                <span>Official Website</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {safePricing && (
              <a
                href={safePricing}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
              >
                <span>Official Pricing</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Overview & Purpose */}
          <div className="space-y-3">
            <p className="text-sm text-[#334155] dark:text-slate-300 leading-relaxed">{tool.description}</p>
            <div className="bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/80 rounded-xl p-4">
              <p className="text-xs font-semibold text-[#64748B] dark:text-slate-400 mb-1">Primary Purpose</p>
              <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100">{tool.mainPurpose}</p>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-2">
                Best suited for:{' '}
                <span className="text-[#0F172A] dark:text-slate-200 font-medium">
                  {tool.useCases.map((u) => AI_USE_CASE_LABELS[u] || u).join(', ')}
                </span>
              </p>
            </div>
          </div>

          {/* Strengths & Limitations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Advantages
              </h3>
              <ul className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                {tool.advantages.map((adv, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">•</span>
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900/50 p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Limitations
              </h3>
              <ul className="space-y-1.5 text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
                {tool.limitations.map((lim, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-amber-600 dark:text-amber-400 font-bold">•</span>
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Models */}
          {toolModels.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">Active Model Family</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {toolModels.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-4 space-y-1.5"
                  >
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-white">{m.modelName}</p>
                    <p className="text-xs text-[#64748B] dark:text-slate-300">{m.description}</p>
                    <p className="text-[11px] font-mono text-[#475569] dark:text-slate-400 pt-1">
                      Context: {m.contextWindowLabel}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Separated Pricing Overview */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">Plans &amp; Pricing Summary</h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400 flex items-start gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#2563EB] dark:text-blue-400" />
              <span>
                {tool.planLimitationsNote} Official INR pricing is shown only when published directly by the provider; USD prices are never auto-converted.
              </span>
            </p>
            <div className="space-y-3">
              {[
                { label: 'Free Consumer Plans', rows: freePlans },
                { label: 'Paid Consumer Subscriptions', rows: paidPlans },
                { label: 'Developer API Pricing (Separate Billing)', rows: apiPlans },
              ].map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden"
                >
                  <div className="px-4 py-2 bg-[#F8FAFC] dark:bg-slate-800/70 text-xs font-semibold text-[#172554] dark:text-blue-300 border-b border-[#E2E8F0] dark:border-slate-800">
                    {group.label}
                  </div>
                  {group.rows.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-[#64748B] dark:text-slate-400">
                      Not available or not verified in this category.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {group.rows.map((plan) => (
                        <div key={plan.id} className="px-4 py-3 space-y-1 text-xs">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <span className="font-semibold text-[#0F172A] dark:text-white">{plan.planName}</span>
                            <span className="font-mono font-medium text-[#172554] dark:text-blue-300">
                              {formatPriceCell(plan)}
                            </span>
                          </div>
                          <p className="text-[#64748B] dark:text-slate-400">{plan.usageLimits}</p>
                          <p className="text-[11px] text-[#64748B] dark:text-slate-500">
                            {plan.regionalNote} · Verified {plan.lastVerifiedDate}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Feature Matrix for this Tool */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              Feature Availability ({features.length} Capabilities)
            </h3>
            <div className="rounded-xl border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
              <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                {features.map((feat) => {
                  const row = availMap.get(feat.id);
                  const status: AiFeatureStatus = row?.status || 'Not Verified';
                  return (
                    <div
                      key={feat.id}
                      className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A] dark:text-slate-100">{feat.name}</p>
                        <p className="text-[#64748B] dark:text-slate-400 mt-0.5">
                          {row?.explanation || 'Verification pending.'}
                        </p>
                      </div>
                      <div className="flex flex-col sm:items-end gap-1 shrink-0">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}
                        >
                          {status}
                        </span>
                        {row?.applicablePlan && (
                          <span className="text-[10px] text-[#64748B] dark:text-slate-400">
                            {row.applicablePlan}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
