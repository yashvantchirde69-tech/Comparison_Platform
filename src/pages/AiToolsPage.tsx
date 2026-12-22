import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  Scale,
  ExternalLink,
  RefreshCw,
  Info,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Grid,
  DollarSign,
  ListChecks,
  Compass,
  X,
  Plus,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { fetchPublicAiCatalog } from '../services/aiToolsService';
import { AI_BASELINE_DATASET, AI_USE_CASE_LABELS } from '../data/aiToolsCatalog';
import { sanitizeUrl } from '../lib/validation';
import { AiToolLogo } from '../components/AiToolLogo';
import { AiToolDetailModal } from '../components/AiToolDetailModal';
import { Breadcrumbs } from '../components/MotionPrimitives';
import type {
  AiCatalogDataset,
  AiDataSource,
  AiFeatureStatus,
  AiPlanRecord,
  AiSubSection,
  AiToolFeatureAvailability,
  AiToolRecord,
  AiUseCaseTag,
} from '../types/aiTools';

type OverviewFilter =
  | 'all'
  | 'free'
  | 'paid'
  | 'coding'
  | 'research'
  | 'writing'
  | 'image-generation'
  | 'productivity';

type SortOption = 'default' | 'name-asc' | 'free-first';

const SUB_TABS: { id: AiSubSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'AI Tools Overview', icon: Grid },
  { id: 'compare', label: 'Side-by-Side Comparison', icon: Scale },
  { id: 'pricing', label: 'Pricing Comparison', icon: DollarSign },
  { id: 'features', label: 'Features Matrix', icon: ListChecks },
  { id: 'recommend', label: 'Recommendations', icon: Compass },
];

const OVERVIEW_FILTERS: { id: OverviewFilter; label: string }[] = [
  { id: 'all', label: 'All AI Tools' },
  { id: 'free', label: 'Free Plan Available' },
  { id: 'paid', label: 'Paid Plans Available' },
  { id: 'coding', label: 'Coding' },
  { id: 'research', label: 'Research' },
  { id: 'writing', label: 'Writing' },
  { id: 'image-generation', label: 'Image Generation' },
  { id: 'productivity', label: 'Productivity' },
];

const REQUIREMENT_OPTIONS: { id: AiUseCaseTag; label: string; hint: string; linkedFeatures: string[] }[] = [
  {
    id: 'coding',
    label: 'Coding',
    hint: 'Code writing, debugging, and developer API workflows',
    linkedFeatures: ['coding-assistance', 'api-availability', 'math-reasoning'],
  },
  {
    id: 'studying',
    label: 'Studying',
    hint: 'Document summaries, step-by-step explanations, and learning support',
    linkedFeatures: ['pdf-analysis', 'file-uploads', 'math-reasoning'],
  },
  {
    id: 'research',
    label: 'Research',
    hint: 'Web search, deep research synthesis, and reading long documents',
    linkedFeatures: ['web-search', 'deep-research', 'pdf-analysis'],
  },
  {
    id: 'writing',
    label: 'Content Writing',
    hint: 'Drafting, editing, multilingual support, and long-context output',
    linkedFeatures: ['text-generation', 'multilingual-support', 'context-window'],
  },
  {
    id: 'business',
    label: 'Business',
    hint: 'File workflows, data analysis, web lookup, and mobile access',
    linkedFeatures: ['file-uploads', 'data-analysis', 'mobile-app'],
  },
  {
    id: 'image-generation',
    label: 'Image Generation',
    hint: 'Creating or analyzing visual assets directly inside the assistant',
    linkedFeatures: ['image-generation', 'image-understanding'],
  },
  {
    id: 'data-analysis',
    label: 'Data Analysis',
    hint: 'Spreadsheets, charts, file interpretation, and quantitative reasoning',
    linkedFeatures: ['data-analysis', 'file-uploads', 'math-reasoning'],
  },
  {
    id: 'productivity',
    label: 'Everyday Productivity',
    hint: 'Daily questions, voice help, mobile apps, and live web search',
    linkedFeatures: ['voice-interaction', 'mobile-app', 'web-search'],
  },
];

const FEATURE_STATUS_BADGE: Record<AiFeatureStatus, string> = {
  Supported:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  'Not Supported':
    'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
  Limited:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  'Plan Dependent':
    'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  'Not Verified':
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

const VERIFICATION_LABELS: Record<AiPlanRecord['verificationStatus'], string> = {
  verified: 'Verified official',
  'regional-dependent': 'Regional dependent',
  'not-verified': 'Not verified',
};

function formatUsdCell(plan: AiPlanRecord): string {
  if (plan.priceUsdMonthly === null) return 'Not available';
  if (plan.priceUsdMonthly === 0) return '$0 / month';
  const base = `$${plan.priceUsdMonthly}/mo`;
  if (plan.priceUsdAnnualMonthlyEq !== null) {
    return `${base} ($${plan.priceUsdAnnualMonthlyEq}/mo billed annually)`;
  }
  return base;
}

function formatInrCell(plan: AiPlanRecord): string {
  if (plan.priceInrMonthly === null) return 'Not published';
  if (plan.priceInrMonthly === 0) return '₹0 / month';
  const base = `₹${plan.priceInrMonthly.toLocaleString('en-IN')}/mo`;
  if (plan.priceInrAnnualTotal !== null) {
    return `${base} (₹${plan.priceInrAnnualTotal.toLocaleString('en-IN')}/yr)`;
  }
  return base;
}

export const AiToolsPage: React.FC = () => {
  const { navigate } = usePlatform();

  const [dataset, setDataset] = useState<AiCatalogDataset>(AI_BASELINE_DATASET);
  const [dataSource, setDataSource] = useState<AiDataSource>('local-baseline');
  const [statusNote, setStatusNote] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<AiSubSection>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [overviewFilter, setOverviewFilter] = useState<OverviewFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>(['chatgpt', 'gemini', 'claude']);
  const [compareSearch, setCompareSearch] = useState('');

  const [pricingToolFilter, setPricingToolFilter] = useState<string>('all');
  const [featureCatFilter, setFeatureCatFilter] = useState<'all' | 'core' | 'multimodal' | 'research-docs' | 'platform'>('all');
  const [featureToolFilter, setFeatureToolFilter] = useState<string>('all');

  const [selectedReqs, setSelectedReqs] = useState<AiUseCaseTag[]>(['coding', 'research']);
  const [detailTool, setDetailTool] = useState<AiToolRecord | null>(null);

  const loadCatalog = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await fetchPublicAiCatalog(force);
      setDataset(result.dataset);
      setDataSource(result.source);
      setStatusNote(result.statusNote);
      setSelectedCompareIds((prev) => {
        const valid = prev.filter((id) => result.dataset.tools.some((t) => t.id === id));
        if (valid.length >= 2) return valid;
        return result.dataset.tools.slice(0, 3).map((t) => t.id);
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog(false);
  }, [loadCatalog]);

  const toolMap = useMemo(() => {
    const map = new Map<string, AiToolRecord>();
    for (const t of dataset.tools) map.set(t.id, t);
    return map;
  }, [dataset.tools]);

  const availabilityLookup = useMemo(() => {
    const map = new Map<string, AiToolFeatureAvailability>();
    for (const row of dataset.availability) {
      map.set(`${row.toolId}::${row.featureId}`, row);
    }
    return map;
  }, [dataset.availability]);

  const toggleCompareTool = useCallback((toolId: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId]
    );
  }, []);

  // Overview filtered + sorted list
  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dataset.tools.filter((tool) => {
      if (overviewFilter === 'free' && !tool.hasFreePlan) return false;
      if (overviewFilter === 'paid' && !tool.hasPaidPlan) return false;
      if (
        overviewFilter !== 'all' &&
        overviewFilter !== 'free' &&
        overviewFilter !== 'paid' &&
        !tool.useCases.includes(overviewFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${tool.name} ${tool.company} ${tool.shortDescription} ${tool.mainPurpose} ${tool.useCases.join(' ')} ${tool.capabilities.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'name-asc') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'free-first') {
      return [...list].sort(
        (a, b) => Number(b.hasFreePlan) - Number(a.hasFreePlan) || (a.sortOrder ?? 999) - (b.sortOrder ?? 999)
      );
    }
    return [...list].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
  }, [dataset.tools, searchQuery, overviewFilter, sortBy]);

  // Tools selected for side-by-side comparison
  const comparedTools = useMemo(
    () => selectedCompareIds.map((id) => toolMap.get(id)).filter((t): t is AiToolRecord => Boolean(t)),
    [selectedCompareIds, toolMap]
  );

  const comparePickList = useMemo(() => {
    const q = compareSearch.trim().toLowerCase();
    if (!q) return dataset.tools;
    return dataset.tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.company.toLowerCase().includes(q) ||
        t.useCases.some((u) => u.includes(q))
    );
  }, [dataset.tools, compareSearch]);

  // Separated Pricing sections
  const filteredPlans = useMemo(() => {
    return dataset.plans.filter(
      (p) => p.isActive && (pricingToolFilter === 'all' || p.toolId === pricingToolFilter)
    );
  }, [dataset.plans, pricingToolFilter]);

  const freeConsumerPlans = useMemo(
    () => filteredPlans.filter((p) => p.planType === 'free-consumer'),
    [filteredPlans]
  );
  const paidConsumerPlans = useMemo(
    () => filteredPlans.filter((p) => p.planType === 'paid-consumer'),
    [filteredPlans]
  );
  const apiPlans = useMemo(() => filteredPlans.filter((p) => p.planType === 'api'), [filteredPlans]);

  // Features Matrix filters
  const visibleFeatures = useMemo(() => {
    if (featureCatFilter === 'all') return dataset.features;
    return dataset.features.filter((f) => f.category === featureCatFilter);
  }, [dataset.features, featureCatFilter]);

  const visibleFeatureTools = useMemo(() => {
    if (featureToolFilter === 'all') return dataset.tools;
    return dataset.tools.filter((t) => t.id === featureToolFilter);
  }, [dataset.tools, featureToolFilter]);

  // Deterministic Rule-Based Recommendations (zero AI calls, zero fabricated rankings/scores)
  const recommendations = useMemo(() => {
    if (selectedReqs.length === 0) return [];
    const reqMetaMap = new Map(REQUIREMENT_OPTIONS.map((r) => [r.id, r]));

    return dataset.tools
      .map((tool) => {
        const matchedUseCases = selectedReqs.filter((req) => tool.useCases.includes(req));
        const supportingFeatureNotes: string[] = [];

        for (const req of selectedReqs) {
          const meta = reqMetaMap.get(req);
          if (!meta) continue;
          for (const fid of meta.linkedFeatures) {
            const avail = availabilityLookup.get(`${tool.id}::${fid}`);
            if (avail && (avail.status === 'Supported' || avail.status === 'Plan Dependent')) {
              const featName = dataset.features.find((f) => f.id === fid)?.name || fid;
              const entry = `${featName} (${avail.status})`;
              if (!supportingFeatureNotes.includes(entry)) {
                supportingFeatureNotes.push(entry);
              }
            }
          }
        }

        return {
          tool,
          matchedUseCases,
          unmatchedUseCases: selectedReqs.filter((req) => !tool.useCases.includes(req)),
          supportingFeatureNotes,
          matchCount: matchedUseCases.length,
        };
      })
      .filter((r) => r.matchCount > 0)
      .sort(
        (a, b) =>
          b.matchCount - a.matchCount ||
          b.supportingFeatureNotes.length - a.supportingFeatureNotes.length ||
          (a.tool.sortOrder ?? 999) - (b.tool.sortOrder ?? 999)
      );
  }, [dataset.tools, dataset.features, availabilityLookup, selectedReqs]);

  const toggleRequirement = (req: AiUseCaseTag) => {
    setSelectedReqs((prev) =>
      prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req]
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs
        items={[
          { label: 'Home', onClick: () => navigate('home') },
          { label: 'AI Tools Comparison' },
        ]}
      />

      {/* Hero Header */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
              AI Tools Comparison Hub
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-white leading-tight">
              Compare Leading AI Assistants Side by Side
            </h1>
            <p className="text-sm sm:text-base text-[#475569] dark:text-slate-300 leading-relaxed">
              Explore official plans, separate consumer subscriptions from developer API billing, inspect 16 verified capabilities, and match tools transparently to your workflow — with zero fabricated ratings or rankings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadCatalog(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing…' : 'Refresh Data'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('compare')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors cursor-pointer"
            >
              <Scale className="h-4 w-4" />
              <span>Compare ({comparedTools.length})</span>
            </button>
          </div>
        </div>

        {/* Source & Transparency Notice */}
        <div className="rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E2E8F0] dark:border-slate-700/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#475569] dark:text-slate-300">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-[#0F172A] dark:text-slate-100">
                Data Source: {dataSource === 'firestore' ? 'Live Cloud Firestore' : 'Verified Local Baseline Catalog'}
              </p>
              <p>
                {statusNote || 'Official URLs and verified baselines shown.'} Features change frequently, regional pricing varies by country and taxes, and developer API usage is billed separately from consumer subscriptions.
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400 shrink-0">
            {dataset.tools.length} platforms · {dataset.features.length} features
          </span>
        </div>
      </section>

      {/* Section Navigation Bar */}
      <nav
        aria-label="AI Tools Comparison Sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#E2E8F0] dark:border-slate-800"
      >
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#2563EB] text-[#2563EB] dark:text-blue-400 bg-white dark:bg-slate-900'
                  : 'border-transparent text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 animate-pulse p-5"
            />
          ))}
        </div>
      ) : (
        <>
          {/* SECTION 1: AI TOOLS OVERVIEW */}
          {activeTab === 'overview' && (
            <section className="space-y-6">
              <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search AI tool, company, or use case..."
                    aria-label="Search AI tools"
                    className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="ai-sort" className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Sort:
                  </label>
                  <select
                    id="ai-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-10 px-3 text-xs sm:text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  >
                    <option value="default">Recommended Order</option>
                    <option value="name-asc">Name (A–Z)</option>
                    <option value="free-first">Free Plan First</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {OVERVIEW_FILTERS.map((f) => {
                  const active = overviewFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOverviewFilter(f.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#172554] text-white border-[#172554] dark:bg-blue-600 dark:border-blue-600'
                          : 'bg-white dark:bg-slate-900 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {filteredTools.length === 0 ? (
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
                  <p className="text-base font-semibold text-[#0F172A] dark:text-white">
                    No AI tools match your filters
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setOverviewFilter('all');
                    }}
                    className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Reset search and filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredTools.map((tool) => {
                    const inCompare = selectedCompareIds.includes(tool.id);
                    const safeUrl = sanitizeUrl(tool.officialWebsite);
                    return (
                      <article
                        key={tool.id}
                        className="flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 shadow-xs hover:shadow-md hover:border-[#BFDBFE] dark:hover:border-blue-900 transition-all"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="md" />
                            <div className="min-w-0">
                              <h2 className="text-lg font-bold text-[#0F172A] dark:text-white truncate">
                                {tool.name}
                              </h2>
                              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                                {tool.company}
                              </p>
                            </div>
                          </div>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${tool.name} official website`}
                              title="Official website"
                              className="h-8 w-8 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-400 hover:text-[#2563EB] dark:hover:text-blue-400 flex items-center justify-center shrink-0"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed mt-3 flex-1">
                          {tool.shortDescription}
                        </p>

                        <dl className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">Free Plan</dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-100">
                              {tool.hasFreePlan ? 'Available' : 'Not available'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">Developer API</dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-100">
                              {tool.hasApiPricing ? 'Separate billing' : 'Not available'}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#64748B] dark:text-slate-400">Best For</dt>
                            <dd className="text-right text-[#334155] dark:text-slate-200 truncate max-w-[65%]">
                              {tool.useCases
                                .slice(0, 3)
                                .map((u) => AI_USE_CASE_LABELS[u] || u)
                                .join(', ')}
                            </dd>
                          </div>
                        </dl>

                        <div className="mt-4 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailTool(tool)}
                            className="flex-1 h-9 px-3 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            Explore Details
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompareTool(tool.id)}
                            className={`flex-1 h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                              inCompare
                                ? 'bg-[#172554] text-white hover:bg-[#1E3A8A]'
                                : 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                            }`}
                          >
                            <Scale className="h-3.5 w-3.5" />
                            <span>{inCompare ? 'Selected' : 'Compare'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: SIDE-BY-SIDE COMPARISON */}
          {activeTab === 'compare' && (
            <section className="space-y-6">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
                      Select AI Tools to Compare ({comparedTools.length} selected)
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-slate-400">
                      Add two or more platforms to compare purpose, strengths, limitations, and plan availability side by side.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="search"
                      value={compareSearch}
                      onChange={(e) => setCompareSearch(e.target.value)}
                      placeholder="Filter tools..."
                      aria-label="Filter tools for comparison"
                      className="h-9 px-3 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[#0F172A] dark:text-slate-100"
                    />
                    {comparedTools.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCompareIds([])}
                        className="h-9 px-3 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {comparePickList.map((tool) => {
                    const selected = selectedCompareIds.includes(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => toggleCompareTool(tool.id)}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#172554] dark:text-blue-200'
                            : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
                        }`}
                      >
                        <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="xs" />
                        <span>{tool.name}</span>
                        {selected ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {comparedTools.length < 2 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
                  <Scale className="h-8 w-8 text-[#94A3B8] mx-auto" />
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Select at least 2 AI tools to display the comparison table.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCompareIds(dataset.tools.slice(0, 3).map((t) => t.id))}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] cursor-pointer"
                  >
                    Compare ChatGPT, Gemini &amp; Claude
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/70">
                          <th className="sticky left-0 z-10 bg-[#F8FAFC] dark:bg-slate-800/95 p-4 text-xs font-semibold text-[#64748B] dark:text-slate-400 w-48 align-bottom">
                            Comparison Field
                          </th>
                          {comparedTools.map((tool) => (
                            <th key={tool.id} className="p-4 align-top min-w-[220px]">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="sm" />
                                  <div>
                                    <p className="text-sm font-bold text-[#0F172A] dark:text-white">{tool.name}</p>
                                    <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                                      {tool.company}
                                    </p>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleCompareTool(tool.id)}
                                  aria-label={`Remove ${tool.name} from comparison`}
                                  className="text-[#94A3B8] hover:text-rose-600 cursor-pointer"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800 text-xs">
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300">
                            Official Website
                          </th>
                          {comparedTools.map((tool) => {
                            const url = sanitizeUrl(tool.officialWebsite);
                            return (
                              <td key={tool.id} className="p-4">
                                {url ? (
                                  <a
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-semibold hover:underline"
                                  >
                                    <span>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                  </a>
                                ) : (
                                  'Not available'
                                )}
                              </td>
                            );
                          })}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Main Purpose
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 text-[#0F172A] dark:text-slate-200 leading-relaxed align-top">
                              {tool.mainPurpose}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Best Use Cases
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 text-[#334155] dark:text-slate-300 align-top">
                              {tool.useCases.map((u) => AI_USE_CASE_LABELS[u] || u).join(', ')}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300">
                            Free Consumer Plan
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 font-semibold text-[#0F172A] dark:text-slate-100">
                              {tool.hasFreePlan ? 'Available' : 'Not available'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300">
                            Paid Consumer Plans
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 font-semibold text-[#0F172A] dark:text-slate-100">
                              {tool.hasPaidPlan ? 'Available' : 'Not available'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300">
                            Developer API Billing
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 font-semibold text-[#0F172A] dark:text-slate-100">
                              {tool.hasApiPricing ? 'Available (separate billing)' : 'Not available'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Key Capabilities
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 align-top">
                              <ul className="space-y-1 text-[#334155] dark:text-slate-300">
                                {tool.capabilities.map((c, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <span className="text-[#2563EB] dark:text-blue-400">•</span>
                                    <span>{c}</span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Advantages
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 align-top">
                              <ul className="space-y-1 text-[#334155] dark:text-slate-300">
                                {tool.advantages.map((a, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                    <span>{a}</span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Limitations
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 align-top">
                              <ul className="space-y-1 text-[#334155] dark:text-slate-300">
                                {tool.limitations.map((l, idx) => (
                                  <li key={idx} className="flex gap-1.5">
                                    <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                    <span>{l}</span>
                                  </li>
                                ))}
                              </ul>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300 align-top">
                            Plan Limitations Note
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 text-[#475569] dark:text-slate-300 align-top leading-relaxed">
                              {tool.planLimitationsNote}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#475569] dark:text-slate-300">
                            Last Verified
                          </th>
                          {comparedTools.map((tool) => (
                            <td key={tool.id} className="p-4 font-mono text-[#64748B] dark:text-slate-400">
                              {tool.lastVerifiedDate}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: SEPARATED PRICING COMPARISON */}
          {activeTab === 'pricing' && (
            <section className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    Pricing Comparison (Consumer vs Developer API)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                    Official INR pricing is displayed only when directly published by the provider. USD prices are never auto-converted to INR.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="pricing-tool-filter" className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                    Platform:
                  </label>
                  <select
                    id="pricing-tool-filter"
                    value={pricingToolFilter}
                    onChange={(e) => setPricingToolFilter(e.target.value)}
                    className="h-9 px-3 text-xs sm:text-sm rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100"
                  >
                    <option value="all">All Platforms ({dataset.tools.length})</option>
                    {dataset.tools.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.company})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* A. Free Consumer Plans */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/60">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                    A. Free Consumer Plans ({freeConsumerPlans.length})
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    No-cost web and mobile consumer tiers with usage limits.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                        <th className="p-4 font-semibold">Platform</th>
                        <th className="p-4 font-semibold">Plan</th>
                        <th className="p-4 font-semibold">USD / INR</th>
                        <th className="p-4 font-semibold">Usage Limits</th>
                        <th className="p-4 font-semibold">Restrictions &amp; Verification</th>
                        <th className="p-4 font-semibold">Official Page</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {freeConsumerPlans.map((plan) => {
                        const tool = toolMap.get(plan.toolId);
                        const url = sanitizeUrl(plan.officialPricingUrl);
                        return (
                          <tr key={plan.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/30">
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                {tool && <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="xs" />}
                                <span className="font-semibold text-[#0F172A] dark:text-white">
                                  {tool?.name || plan.toolId}
                                </span>
                              </div>
                            </td>
                            <td className="p-4 font-medium text-[#0F172A] dark:text-slate-100">{plan.planName}</td>
                            <td className="p-4 font-mono text-[#0F172A] dark:text-slate-200 whitespace-nowrap">
                              {plan.priceUsdMonthly === 0 ? '$0' : 'Not available'} ·{' '}
                              {plan.priceInrMonthly === 0 ? '₹0' : 'Not published'}
                            </td>
                            <td className="p-4 text-[#475569] dark:text-slate-300 max-w-xs">{plan.usageLimits}</td>
                            <td className="p-4 text-[#475569] dark:text-slate-300 max-w-xs space-y-1">
                              <p>{plan.restrictions.join(' · ') || 'See official page'}</p>
                              <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400">
                                {VERIFICATION_LABELS[plan.verificationStatus]} · {plan.lastVerifiedDate}
                              </p>
                            </td>
                            <td className="p-4">
                              {url ? (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-semibold hover:underline whitespace-nowrap"
                                >
                                  <span>Verify</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* B. Paid Consumer Subscriptions */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/60">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                    B. Paid Consumer Subscriptions ({paidConsumerPlans.length})
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    Monthly and annual individual plans. Taxes and app-store markups may vary by country.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[820px] text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                        <th className="p-4 font-semibold">Platform</th>
                        <th className="p-4 font-semibold">Plan &amp; Billing</th>
                        <th className="p-4 font-semibold">Official USD</th>
                        <th className="p-4 font-semibold">Official INR</th>
                        <th className="p-4 font-semibold">Regional Note &amp; Limits</th>
                        <th className="p-4 font-semibold">Verified</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {paidConsumerPlans.map((plan) => {
                        const tool = toolMap.get(plan.toolId);
                        const url = sanitizeUrl(plan.officialPricingUrl);
                        return (
                          <tr key={plan.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/30">
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                {tool && <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="xs" />}
                                <span className="font-semibold text-[#0F172A] dark:text-white">
                                  {tool?.name || plan.toolId}
                                </span>
                              </div>
                            </td>
                            <td className="p-4">
                              <p className="font-semibold text-[#0F172A] dark:text-slate-100">{plan.planName}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">{plan.billingPeriod}</p>
                            </td>
                            <td className="p-4 font-mono text-[#0F172A] dark:text-slate-200 max-w-[180px]">
                              {formatUsdCell(plan)}
                            </td>
                            <td className="p-4 font-mono text-[#0F172A] dark:text-slate-200 max-w-[180px]">
                              {formatInrCell(plan)}
                            </td>
                            <td className="p-4 text-[#475569] dark:text-slate-300 max-w-xs space-y-1">
                              <p>{plan.usageLimits}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">{plan.regionalNote}</p>
                            </td>
                            <td className="p-4 space-y-1 whitespace-nowrap">
                              <p className="font-medium text-[#0F172A] dark:text-slate-200">
                                {VERIFICATION_LABELS[plan.verificationStatus]}
                              </p>
                              <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                                {plan.lastVerifiedDate}
                              </p>
                              {url && (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-semibold hover:underline"
                                >
                                  <span>Official link</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* C. Developer API Pricing */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/60">
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                    C. Developer API Pricing ({apiPlans.length})
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
                    Pay-as-you-go token-based developer API billing — completely separate from consumer web subscriptions.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[#64748B] dark:text-slate-400">
                        <th className="p-4 font-semibold">Platform</th>
                        <th className="p-4 font-semibold">API Tier</th>
                        <th className="p-4 font-semibold">Published Rate Summary</th>
                        <th className="p-4 font-semibold">Notes &amp; Restrictions</th>
                        <th className="p-4 font-semibold">Official Docs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {apiPlans.map((plan) => {
                        const tool = toolMap.get(plan.toolId);
                        const url = sanitizeUrl(plan.officialPricingUrl);
                        return (
                          <tr key={plan.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/30">
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                {tool && <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="xs" />}
                                <span className="font-semibold text-[#0F172A] dark:text-white">
                                  {tool?.name || plan.toolId}
                                </span>
                              </div>
                            </td>
                            <td className="p-4">
                              <p className="font-semibold text-[#0F172A] dark:text-slate-100">{plan.planName}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">{plan.billingPeriod}</p>
                            </td>
                            <td className="p-4 font-mono text-[#0F172A] dark:text-slate-200 max-w-sm leading-relaxed">
                              {plan.apiRateSummary || 'Not verified'}
                            </td>
                            <td className="p-4 text-[#475569] dark:text-slate-300 max-w-xs space-y-1">
                              <p>{plan.currencyNote}</p>
                              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {VERIFICATION_LABELS[plan.verificationStatus]} · {plan.lastVerifiedDate}
                              </p>
                            </td>
                            <td className="p-4">
                              {url ? (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#2563EB] dark:text-blue-400 font-semibold hover:underline whitespace-nowrap"
                                >
                                  <span>API Pricing</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 4: DETAILED AI FEATURES MATRIX */}
          {activeTab === 'features' && (
            <section className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    Detailed Feature Availability ({visibleFeatures.length} features)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                    Exact statuses: Supported, Not Supported, Limited, Plan Dependent, or Not Verified.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={featureCatFilter}
                    onChange={(e) => setFeatureCatFilter(e.target.value as typeof featureCatFilter)}
                    aria-label="Filter feature category"
                    className="h-9 px-3 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100"
                  >
                    <option value="all">All Categories</option>
                    <option value="core">Core Capabilities</option>
                    <option value="multimodal">Multimodal</option>
                    <option value="research-docs">Research &amp; Docs</option>
                    <option value="platform">Platform &amp; Ecosystem</option>
                  </select>
                  <select
                    value={featureToolFilter}
                    onChange={(e) => setFeatureToolFilter(e.target.value)}
                    aria-label="Filter platform column"
                    className="h-9 px-3 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100"
                  >
                    <option value="all">All Platforms ({dataset.tools.length})</option>
                    {dataset.tools.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[920px] text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/70">
                        <th className="sticky left-0 z-10 bg-[#F8FAFC] dark:bg-slate-800/95 p-4 font-semibold text-[#64748B] dark:text-slate-400 w-56">
                          Feature
                        </th>
                        {visibleFeatureTools.map((tool) => (
                          <th key={tool.id} className="p-4 min-w-[175px]">
                            <div className="flex items-center gap-2">
                              <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="xs" />
                              <span className="font-bold text-[#0F172A] dark:text-white">{tool.name}</span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {visibleFeatures.map((feat) => (
                        <tr key={feat.id} className="align-top hover:bg-[#F8FAFC]/50 dark:hover:bg-slate-800/20">
                          <th className="sticky left-0 bg-white dark:bg-slate-900 p-4 font-semibold text-[#0F172A] dark:text-slate-100">
                            <p>{feat.name}</p>
                            <p className="font-normal text-[11px] text-[#64748B] dark:text-slate-400 mt-0.5 leading-snug">
                              {feat.description}
                            </p>
                          </th>
                          {visibleFeatureTools.map((tool) => {
                            const row = availabilityLookup.get(`${tool.id}::${feat.id}`);
                            const status: AiFeatureStatus = row?.status || 'Not Verified';
                            return (
                              <td key={tool.id} className="p-4 space-y-1.5">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${FEATURE_STATUS_BADGE[status]}`}
                                >
                                  {status}
                                </span>
                                {row?.explanation && (
                                  <p className="text-[11px] text-[#475569] dark:text-slate-300 leading-snug">
                                    {row.explanation}
                                  </p>
                                )}
                                {row?.applicablePlan && (
                                  <p className="text-[10px] font-mono text-[#64748B] dark:text-slate-400">
                                    {row.applicablePlan}
                                  </p>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 5: RULE-BASED AI RECOMMENDATIONS */}
          {activeTab === 'recommend' && (
            <section className="space-y-6">
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4 shadow-xs">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Deterministic Rule-Based Matching (No External AI API)
                  </p>
                  <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
                    Choose Your Requirements
                  </h2>
                  <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400">
                    Select one or more workflows below. Suggestions are generated transparently by matching documented use cases and verified feature availability — without opaque scores or sponsored placement.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {REQUIREMENT_OPTIONS.map((req) => {
                    const active = selectedReqs.includes(req.id);
                    return (
                      <button
                        key={req.id}
                        type="button"
                        onClick={() => toggleRequirement(req.id)}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] dark:bg-blue-950/50 border-[#2563EB] text-[#172554] dark:text-blue-200'
                            : 'bg-[#F8FAFC] dark:bg-slate-800/40 border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold">{req.label}</span>
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-[#2563EB] dark:text-blue-400' : 'text-[#CBD5E1] dark:text-slate-600'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400 mt-1 leading-snug">
                          {req.hint}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedReqs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  Select at least one requirement above to see transparent platform matches.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                      Matched Platforms ({recommendations.length}) for{' '}
                      {selectedReqs.map((r) => AI_USE_CASE_LABELS[r]).join(', ')}
                    </h3>
                    {recommendations.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCompareIds(recommendations.slice(0, 4).map((r) => r.tool.id));
                          setActiveTab('compare');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                      >
                        <Scale className="h-3.5 w-3.5" />
                        <span>Compare Matched Tools</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {recommendations.map((rec) => (
                      <article
                        key={rec.tool.id}
                        className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 shadow-xs space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <AiToolLogo logoRef={rec.tool.logoRef} name={rec.tool.name} size="md" />
                            <div>
                              <h4 className="text-lg font-bold text-[#0F172A] dark:text-white">{rec.tool.name}</h4>
                              <p className="text-xs text-[#64748B] dark:text-slate-400">{rec.tool.company}</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#172554] dark:text-blue-300 bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#BFDBFE] dark:border-blue-800 px-2.5 py-1 rounded-lg whitespace-nowrap">
                            {rec.matchCount} / {selectedReqs.length} matched
                          </span>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <p className="font-semibold text-[#0F172A] dark:text-slate-100">Why it matched:</p>
                          <p className="text-[#475569] dark:text-slate-300">
                            Documented fit for{' '}
                            <span className="font-medium text-[#0F172A] dark:text-slate-100">
                              {rec.matchedUseCases.map((u) => AI_USE_CASE_LABELS[u]).join(', ')}
                            </span>
                            {rec.unmatchedUseCases.length > 0 && (
                              <>
                                . Not primary focus for{' '}
                                <span className="text-amber-700 dark:text-amber-400 font-medium">
                                  {rec.unmatchedUseCases.map((u) => AI_USE_CASE_LABELS[u]).join(', ')}
                                </span>
                              </>
                            )}
                            .
                          </p>
                          {rec.supportingFeatureNotes.length > 0 && (
                            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                              Verified supporting capabilities: {rec.supportingFeatureNotes.slice(0, 5).join(' · ')}.
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-[#E2E8F0] dark:border-slate-800">
                          <div>
                            <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Strength</p>
                            <p className="text-[#475569] dark:text-slate-300">{rec.tool.advantages[0]}</p>
                          </div>
                          <div>
                            <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">Key Limitation</p>
                            <p className="text-[#475569] dark:text-slate-300">{rec.tool.limitations[0]}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setDetailTool(rec.tool)}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer"
                          >
                            View Details &amp; Pricing
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              toggleCompareTool(rec.tool.id);
                              setActiveTab('compare');
                            }}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#172554] text-white hover:bg-[#1E3A8A] cursor-pointer"
                          >
                            Open in Comparison
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {detailTool && (
        <AiToolDetailModal
          tool={detailTool}
          models={dataset.models}
          plans={dataset.plans}
          features={dataset.features}
          availability={dataset.availability}
          inCompare={selectedCompareIds.includes(detailTool.id)}
          onToggleCompare={toggleCompareTool}
          onClose={() => setDetailTool(null)}
        />
      )}
    </div>
  );
};
