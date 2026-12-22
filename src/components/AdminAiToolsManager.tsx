import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Database,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
  Power,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePlatform } from '../context/PlatformContext';
import {
  fetchAiCatalogForAdmin,
  seedAiCatalogIfMissing,
  upsertAiTool,
  setAiToolActive,
  deleteAiTool,
  upsertAiModel,
  deleteAiModel,
  upsertAiPlan,
  deleteAiPlan,
  upsertAiFeatureAvailability,
} from '../services/aiToolsService';
import { AI_BASELINE_DATASET, AI_USE_CASE_LABELS, AI_VERIFIED_DATE } from '../data/aiToolsCatalog';
import { sanitizeUrl } from '../lib/validation';
import { AiToolLogo } from './AiToolLogo';
import type {
  AiCatalogDataset,
  AiDataSource,
  AiFeatureStatus,
  AiModelRecord,
  AiPlanCategory,
  AiPlanRecord,
  AiToolFeatureAvailability,
  AiToolRecord,
  AiUseCaseTag,
  AiVerificationStatus,
} from '../types/aiTools';

type ManagerTab = 'platforms' | 'models' | 'plans' | 'features';

const FEATURE_STATUSES: AiFeatureStatus[] = [
  'Supported',
  'Not Supported',
  'Limited',
  'Plan Dependent',
  'Not Verified',
];

const ALL_USE_CASES = Object.keys(AI_USE_CASE_LABELS) as AiUseCaseTag[];

function parseLines(raw: string): string[] {
  return raw
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export const AdminAiToolsManager: React.FC = () => {
  const { isAdmin } = useAuth();
  const { showToast } = usePlatform();

  const [subTab, setSubTab] = useState<ManagerTab>('platforms');
  const [dataset, setDataset] = useState<AiCatalogDataset>(AI_BASELINE_DATASET);
  const [source, setSource] = useState<AiDataSource>('local-baseline');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const [search, setSearch] = useState('');
  const [planTypeFilter, setPlanTypeFilter] = useState<'all' | AiPlanCategory>('all');
  const [featureToolFilter, setFeatureToolFilter] = useState<string>('chatgpt');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const [editingTool, setEditingTool] = useState<{ isNew: boolean; tool: AiToolRecord } | null>(null);
  const [editingModel, setEditingModel] = useState<{ isNew: boolean; model: AiModelRecord } | null>(null);
  const [editingPlan, setEditingPlan] = useState<{ isNew: boolean; plan: AiPlanRecord } | null>(null);
  const [editingAvail, setEditingAvail] = useState<AiToolFeatureAvailability | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAiCatalogForAdmin();
      setDataset(res.dataset);
      setSource(res.source);
      setPermissionDenied(res.permissionDenied);
      setStatusNote(res.statusNote);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toolMap = useMemo(() => new Map(dataset.tools.map((t) => [t.id, t])), [dataset.tools]);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return dataset.tools;
    return dataset.tools.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.company.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
    );
  }, [dataset.tools, search]);

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.plans.filter((p) => {
      if (planTypeFilter !== 'all' && p.planType !== planTypeFilter) return false;
      if (!q) return true;
      const toolName = toolMap.get(p.toolId)?.name || p.toolId;
      return `${p.planName} ${toolName} ${p.planType}`.toLowerCase().includes(q);
    });
  }, [dataset.plans, planTypeFilter, search, toolMap]);

  const handleSeed = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await seedAiCatalogIfMissing(isAdmin);
      const total =
        res.createdTools +
        res.createdModels +
        res.createdPlans +
        res.createdFeatures +
        res.createdAvailability;
      const msg =
        total > 0
          ? `Initialized ${total} missing records (${res.skippedExisting} existing records preserved).`
          : `All ${res.skippedExisting} baseline records already exist in Firestore — nothing overwritten.`;
      setFeedback({ kind: 'success', message: msg });
      showToast(msg);
      await loadData();
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to initialize AI catalog in Firestore.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (tool: AiToolRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await setAiToolActive(tool.id, tool.name, !tool.isActive, isAdmin);
      setFeedback({
        kind: 'success',
        message: `${tool.name} is now ${!tool.isActive ? 'active' : 'inactive'} in Firestore.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to update status.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTool = async (tool: AiToolRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteAiTool(tool.id, tool.name, isAdmin);
      setConfirmDeleteKey(null);
      setFeedback({ kind: 'success', message: `Deleted "${tool.name}" from Firestore.` });
      await loadData();
    } catch (err) {
      setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to delete tool.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteModel = async (model: AiModelRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteAiModel(model.id, model.modelName, isAdmin);
      setConfirmDeleteKey(null);
      setFeedback({ kind: 'success', message: `Deleted model "${model.modelName}".` });
      await loadData();
    } catch (err) {
      setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to delete model.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlan = async (plan: AiPlanRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteAiPlan(plan.id, plan.planName, isAdmin);
      setConfirmDeleteKey(null);
      setFeedback({ kind: 'success', message: `Deleted plan "${plan.planName}".` });
      await loadData();
    } catch (err) {
      setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Failed to delete plan.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Seed Actions */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
              AI Tools Management
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5">
              Manage AI platforms, model families, separate consumer/API pricing, and 16-row feature availability.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading || busy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#0F172A] dark:text-slate-200 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleSeed()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#172554] hover:bg-[#1E3A8A] text-white cursor-pointer disabled:opacity-60"
            >
              <Database className="h-3.5 w-3.5" />
              Initialize Missing Records
            </button>
          </div>
        </div>

        {/* Status Note */}
        <div
          className={`rounded-lg p-3.5 text-xs flex items-start gap-2.5 border ${
            permissionDenied
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : source === 'firestore'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-[#F8FAFC] dark:bg-slate-800/60 border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300'
          }`}
        >
          {permissionDenied ? (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <p className="leading-relaxed">
            <span className="font-semibold">
              Source: {source === 'firestore' ? 'Live Cloud Firestore' : 'Local Verified Baseline'}
            </span>{' '}
            — {statusNote}
          </p>
        </div>

        {feedback && (
          <div
            role="status"
            className={`rounded-lg p-3.5 text-xs flex items-start justify-between gap-3 border ${
              feedback.kind === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'platforms', label: `Platforms (${dataset.tools.length})` },
              { id: 'models', label: `Models (${dataset.models.length})` },
              { id: 'plans', label: `Pricing Plans (${dataset.plans.length})` },
              { id: 'features', label: `Feature Matrix (${dataset.features.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                subTab === t.id
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white dark:bg-slate-900 border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(subTab === 'platforms' || subTab === 'plans') && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${subTab}...`}
            className="h-9 px-3 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100"
          />
        )}
      </div>

      {/* TAB: PLATFORMS */}
      {subTab === 'platforms' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-white">AI Platforms</p>
            <button
              type="button"
              onClick={() =>
                setEditingTool({
                  isNew: true,
                  tool: {
                    id: '',
                    name: '',
                    company: '',
                    logoRef: '',
                    shortDescription: '',
                    description: '',
                    officialWebsite: 'https://',
                    pricingUrl: 'https://',
                    mainPurpose: '',
                    useCases: ['productivity'],
                    capabilities: [],
                    advantages: [],
                    limitations: [],
                    hasFreePlan: true,
                    hasPaidPlan: true,
                    hasApiPricing: false,
                    planLimitationsNote: '',
                    isActive: true,
                    sortOrder: dataset.tools.length + 1,
                    lastVerifiedDate: AI_VERIFIED_DATE,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Platform
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {filteredTools.map((tool) => {
              const delKey = `tool:${tool.id}`;
              const safeUrl = sanitizeUrl(tool.officialWebsite);
              return (
                <div
                  key={tool.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <AiToolLogo logoRef={tool.logoRef} name={tool.name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-bold text-[#0F172A] dark:text-white flex flex-wrap items-center gap-2">
                        <span>{tool.name}</span>
                        <span className="font-normal text-[#64748B] dark:text-slate-400">· {tool.company}</span>
                        {!tool.isActive && (
                          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                            (Inactive)
                          </span>
                        )}
                      </p>
                      <p className="text-[#64748B] dark:text-slate-400 truncate max-w-xl mt-0.5">
                        {tool.shortDescription}
                      </p>
                      <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-500 mt-0.5">
                        ID: {tool.id} · Verified: {tool.lastVerifiedDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#64748B] hover:text-[#2563EB]"
                        title="Official website"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleActive(tool)}
                      title={tool.isActive ? 'Deactivate' : 'Activate'}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingTool({ isNew: false, tool: { ...tool } })}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#2563EB] hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40 cursor-pointer"
                      aria-label={`Edit ${tool.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteKey === delKey ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteTool(tool)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        aria-label={`Delete ${tool.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: MODELS */}
      {subTab === 'models' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-white">Model Families</p>
            <button
              type="button"
              onClick={() =>
                setEditingModel({
                  isNew: true,
                  model: {
                    id: '',
                    toolId: dataset.tools[0]?.id || 'chatgpt',
                    modelName: '',
                    description: '',
                    capabilities: [],
                    contextWindowLabel: 'Not verified',
                    isActive: true,
                    lastVerifiedDate: AI_VERIFIED_DATE,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Model
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {dataset.models.map((model) => {
              const tool = toolMap.get(model.toolId);
              const delKey = `model:${model.id}`;
              return (
                <div
                  key={model.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F172A] dark:text-white">
                      {model.modelName}{' '}
                      <span className="font-normal text-[#64748B] dark:text-slate-400">
                        · {tool?.name || model.toolId}
                      </span>
                    </p>
                    <p className="text-[#64748B] dark:text-slate-400 mt-0.5">{model.description}</p>
                    <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-500 mt-0.5">
                      Context: {model.contextWindowLabel} · Verified: {model.lastVerifiedDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingModel({ isNew: false, model: { ...model } })}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#2563EB] hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteKey === delKey ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteModel(model)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: PRICING PLANS */}
      {subTab === 'plans' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white mr-2">Pricing Plans</p>
              {(['all', 'free-consumer', 'paid-consumer', 'api'] as const).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setPlanTypeFilter(pt)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                    planTypeFilter === pt
                      ? 'bg-[#172554] text-white border-[#172554]'
                      : 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-300'
                  }`}
                >
                  {pt === 'all'
                    ? 'All'
                    : pt === 'free-consumer'
                    ? 'Free'
                    : pt === 'paid-consumer'
                    ? 'Paid Consumer'
                    : 'Developer API'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingPlan({
                  isNew: true,
                  plan: {
                    id: '',
                    toolId: dataset.tools[0]?.id || 'chatgpt',
                    planName: '',
                    planType: 'paid-consumer',
                    priceUsdMonthly: null,
                    priceUsdAnnualMonthlyEq: null,
                    priceUsdAnnualTotal: null,
                    priceInrMonthly: null,
                    priceInrAnnualTotal: null,
                    apiRateSummary: '',
                    billingPeriod: 'Monthly',
                    freePlanAvailable: false,
                    currencyNote: '',
                    regionalNote: '',
                    usageLimits: '',
                    benefits: [],
                    restrictions: [],
                    officialPricingUrl: 'https://',
                    verificationStatus: 'not-verified',
                    lastVerifiedDate: AI_VERIFIED_DATE,
                    isActive: true,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Plan
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {filteredPlans.map((plan) => {
              const tool = toolMap.get(plan.toolId);
              const delKey = `plan:${plan.id}`;
              return (
                <div
                  key={plan.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#0F172A] dark:text-white">
                      {tool?.name || plan.toolId} — {plan.planName}{' '}
                      <span className="font-normal text-[#2563EB] dark:text-blue-400">({plan.planType})</span>
                    </p>
                    <p className="font-mono text-[11px] text-[#475569] dark:text-slate-300 mt-0.5">
                      {plan.planType === 'api'
                        ? plan.apiRateSummary || 'Not verified'
                        : `USD: ${plan.priceUsdMonthly !== null ? `$${plan.priceUsdMonthly}/mo` : 'N/A'} · INR: ${
                            plan.priceInrMonthly !== null ? `₹${plan.priceInrMonthly}/mo` : 'Not published'
                          }`}
                    </p>
                    <p className="text-[11px] text-[#64748B] dark:text-slate-500 mt-0.5">
                      {plan.verificationStatus} · Verified {plan.lastVerifiedDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingPlan({ isNew: false, plan: { ...plan } })}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#2563EB] hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {confirmDeleteKey === delKey ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeletePlan(plan)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(delKey)}
                        className="p-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: FEATURE MATRIX */}
      {subTab === 'features' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-white">
              Feature Availability Editor
            </p>
            <select
              value={featureToolFilter}
              onChange={(e) => setFeatureToolFilter(e.target.value)}
              className="h-8 px-2.5 text-xs rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100"
            >
              {dataset.tools.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.company})
                </option>
              ))}
            </select>
          </div>
          <div className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {dataset.features.map((feat) => {
              const existing = dataset.availability.find(
                (a) => a.toolId === featureToolFilter && a.featureId === feat.id
              );
              const row: AiToolFeatureAvailability = existing || {
                id: `${featureToolFilter}__${feat.id}`,
                toolId: featureToolFilter,
                featureId: feat.id,
                status: 'Not Verified',
                explanation: '',
                applicablePlan: 'All plans',
                lastVerifiedDate: AI_VERIFIED_DATE,
              };
              return (
                <div
                  key={feat.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#0F172A] dark:text-white">{feat.name}</p>
                    <p className="text-[#64748B] dark:text-slate-400 mt-0.5">
                      <span className="font-semibold text-[#172554] dark:text-blue-300">{row.status}</span> —{' '}
                      {row.explanation || 'No explanation recorded yet.'}
                    </p>
                    <p className="font-mono text-[11px] text-[#64748B] dark:text-slate-500 mt-0.5">
                      Plan: {row.applicablePlan} · Verified: {row.lastVerifiedDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingAvail({ ...row })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 text-[#2563EB] hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40 font-semibold shrink-0 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EDIT TOOL MODAL */}
      {editingTool && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFeedback(null);
              try {
                await upsertAiTool(editingTool.tool, editingTool.isNew, isAdmin);
                setFeedback({
                  kind: 'success',
                  message: `${editingTool.isNew ? 'Created' : 'Updated'} "${editingTool.tool.name}".`,
                });
                setEditingTool(null);
                await loadData();
              } catch (err) {
                setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                {editingTool.isNew ? 'Add AI Platform' : `Edit ${editingTool.tool.name}`}
              </h3>
              <button type="button" onClick={() => setEditingTool(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold">ID (lowercase slug)</span>
                <input
                  required
                  disabled={!editingTool.isNew}
                  value={editingTool.tool.id}
                  onChange={(e) =>
                    setEditingTool({ ...editingTool, tool: { ...editingTool.tool, id: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-60"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Platform Name</span>
                <input
                  required
                  value={editingTool.tool.name}
                  onChange={(e) =>
                    setEditingTool({ ...editingTool, tool: { ...editingTool.tool, name: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Company</span>
                <input
                  required
                  value={editingTool.tool.company}
                  onChange={(e) =>
                    setEditingTool({ ...editingTool, tool: { ...editingTool.tool, company: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Logo Key or URL</span>
                <input
                  required
                  value={editingTool.tool.logoRef}
                  onChange={(e) =>
                    setEditingTool({ ...editingTool, tool: { ...editingTool.tool, logoRef: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Official Website URL</span>
                <input
                  required
                  value={editingTool.tool.officialWebsite}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, officialWebsite: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Official Pricing URL</span>
                <input
                  value={editingTool.tool.pricingUrl}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, pricingUrl: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Short Description</span>
                <input
                  required
                  value={editingTool.tool.shortDescription}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, shortDescription: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Full Description</span>
                <textarea
                  rows={3}
                  required
                  value={editingTool.tool.description}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, description: e.target.value },
                    })
                  }
                  className="w-full p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Main Purpose</span>
                <input
                  required
                  value={editingTool.tool.mainPurpose}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, mainPurpose: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <div className="sm:col-span-2 space-y-1">
                <span className="font-semibold block">Use Cases</span>
                <div className="flex flex-wrap gap-2">
                  {ALL_USE_CASES.map((uc) => {
                    const checked = editingTool.tool.useCases.includes(uc);
                    return (
                      <label key={uc} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditingTool({
                              ...editingTool,
                              tool: {
                                ...editingTool.tool,
                                useCases: checked
                                  ? editingTool.tool.useCases.filter((u) => u !== uc)
                                  : [...editingTool.tool.useCases, uc],
                              },
                            })
                          }
                        />
                        <span>{AI_USE_CASE_LABELS[uc]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <label className="space-y-1">
                <span className="font-semibold">Advantages (one per line)</span>
                <textarea
                  rows={3}
                  value={editingTool.tool.advantages.join('\n')}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, advantages: parseLines(e.target.value) },
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Limitations (one per line)</span>
                <textarea
                  rows={3}
                  value={editingTool.tool.limitations.join('\n')}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, limitations: parseLines(e.target.value) },
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Last Verified Date</span>
                <input
                  type="date"
                  value={editingTool.tool.lastVerifiedDate}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, lastVerifiedDate: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Sort Order</span>
                <input
                  type="number"
                  min={1}
                  value={editingTool.tool.sortOrder}
                  onChange={(e) =>
                    setEditingTool({
                      ...editingTool,
                      tool: { ...editingTool.tool, sortOrder: Number(e.target.value) || 1 },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              {(
                [
                  ['hasFreePlan', 'Free Plan Available'],
                  ['hasPaidPlan', 'Paid Plan Available'],
                  ['hasApiPricing', 'Developer API Available'],
                  ['isActive', 'Active (Public)'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingTool.tool[field])}
                    onChange={(e) =>
                      setEditingTool({
                        ...editingTool,
                        tool: { ...editingTool.tool, [field]: e.target.checked },
                      })
                    }
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingTool(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving…' : 'Save Platform'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT MODEL MODAL */}
      {editingModel && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFeedback(null);
              try {
                await upsertAiModel(editingModel.model, editingModel.isNew, isAdmin);
                setFeedback({ kind: 'success', message: `Saved model "${editingModel.model.modelName}".` });
                setEditingModel(null);
                await loadData();
              } catch (err) {
                setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                {editingModel.isNew ? 'Add AI Model' : `Edit ${editingModel.model.modelName}`}
              </h3>
              <button type="button" onClick={() => setEditingModel(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-semibold">Model ID (slug)</span>
                <input
                  required
                  disabled={!editingModel.isNew}
                  value={editingModel.model.id}
                  onChange={(e) =>
                    setEditingModel({ ...editingModel, model: { ...editingModel.model, id: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-60"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Platform</span>
                <select
                  value={editingModel.model.toolId}
                  onChange={(e) =>
                    setEditingModel({ ...editingModel, model: { ...editingModel.model, toolId: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {dataset.tools.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Model Name</span>
                <input
                  required
                  value={editingModel.model.modelName}
                  onChange={(e) =>
                    setEditingModel({
                      ...editingModel,
                      model: { ...editingModel.model, modelName: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Description</span>
                <textarea
                  rows={2}
                  required
                  value={editingModel.model.description}
                  onChange={(e) =>
                    setEditingModel({
                      ...editingModel,
                      model: { ...editingModel.model, description: e.target.value },
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Context Window Label</span>
                <input
                  required
                  value={editingModel.model.contextWindowLabel}
                  onChange={(e) =>
                    setEditingModel({
                      ...editingModel,
                      model: { ...editingModel.model, contextWindowLabel: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingModel.model.isActive}
                  onChange={(e) =>
                    setEditingModel({
                      ...editingModel,
                      model: { ...editingModel.model, isActive: e.target.checked },
                    })
                  }
                />
                <span>Active</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingModel(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer"
              >
                Save Model
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT PLAN MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFeedback(null);
              try {
                await upsertAiPlan(editingPlan.plan, editingPlan.isNew, isAdmin);
                setFeedback({ kind: 'success', message: `Saved plan "${editingPlan.plan.planName}".` });
                setEditingPlan(null);
                await loadData();
              } catch (err) {
                setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                {editingPlan.isNew ? 'Add Pricing Plan' : `Edit ${editingPlan.plan.planName}`}
              </h3>
              <button type="button" onClick={() => setEditingPlan(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold">Plan ID (slug)</span>
                <input
                  required
                  disabled={!editingPlan.isNew}
                  value={editingPlan.plan.id}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, plan: { ...editingPlan.plan, id: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-60"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Platform</span>
                <select
                  value={editingPlan.plan.toolId}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, plan: { ...editingPlan.plan, toolId: e.target.value } })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {dataset.tools.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Plan Name</span>
                <input
                  required
                  value={editingPlan.plan.planName}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, planName: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Plan Category</span>
                <select
                  value={editingPlan.plan.planType}
                  onChange={(e) => {
                    const nextType = e.target.value as AiPlanCategory;
                    setEditingPlan({
                      ...editingPlan,
                      plan: {
                        ...editingPlan.plan,
                        planType: nextType,
                        freePlanAvailable: nextType === 'free-consumer',
                      },
                    });
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="free-consumer">Free Consumer Plan</option>
                  <option value="paid-consumer">Paid Consumer Subscription</option>
                  <option value="api">Developer API Pricing</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Official USD Monthly (blank = null)</span>
                <input
                  type="number"
                  step="any"
                  value={editingPlan.plan.priceUsdMonthly ?? ''}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, priceUsdMonthly: parseNullableNumber(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Official INR Monthly (blank = not published)</span>
                <input
                  type="number"
                  step="any"
                  value={editingPlan.plan.priceInrMonthly ?? ''}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, priceInrMonthly: parseNullableNumber(e.target.value) },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Developer API Rate Summary (for API tiers)</span>
                <input
                  value={editingPlan.plan.apiRateSummary || ''}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, apiRateSummary: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Billing Period</span>
                <input
                  required
                  value={editingPlan.plan.billingPeriod}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, billingPeriod: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Verification Status</span>
                <select
                  value={editingPlan.plan.verificationStatus}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: {
                        ...editingPlan.plan,
                        verificationStatus: e.target.value as AiVerificationStatus,
                      },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="verified">verified</option>
                  <option value="regional-dependent">regional-dependent</option>
                  <option value="not-verified">not-verified</option>
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Official Pricing URL</span>
                <input
                  value={editingPlan.plan.officialPricingUrl}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, officialPricingUrl: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Usage Limits</span>
                <textarea
                  rows={2}
                  value={editingPlan.plan.usageLimits}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, usageLimits: e.target.value },
                    })
                  }
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Regional Note</span>
                <input
                  value={editingPlan.plan.regionalNote}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, regionalNote: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Last Verified Date</span>
                <input
                  type="date"
                  value={editingPlan.plan.lastVerifiedDate}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      plan: { ...editingPlan.plan, lastVerifiedDate: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer"
              >
                Save Plan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT FEATURE AVAILABILITY MODAL */}
      {editingAvail && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFeedback(null);
              try {
                await upsertAiFeatureAvailability(editingAvail, isAdmin);
                setFeedback({
                  kind: 'success',
                  message: `Updated "${editingAvail.featureId}" for "${editingAvail.toolId}" to ${editingAvail.status}.`,
                });
                setEditingAvail(null);
                await loadData();
              } catch (err) {
                setFeedback({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
              } finally {
                setBusy(false);
              }
            }}
            className="bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A] dark:text-white">
                Edit Feature Availability
              </h3>
              <button type="button" onClick={() => setEditingAvail(null)} className="cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[#64748B] dark:text-slate-400">
              Platform: <strong>{editingAvail.toolId}</strong> · Feature:{' '}
              <strong>{editingAvail.featureId}</strong>
            </p>
            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="font-semibold">Status</span>
                <select
                  value={editingAvail.status}
                  onChange={(e) =>
                    setEditingAvail({ ...editingAvail, status: e.target.value as AiFeatureStatus })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {FEATURE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Short Explanation</span>
                <textarea
                  rows={3}
                  required
                  value={editingAvail.explanation}
                  onChange={(e) => setEditingAvail({ ...editingAvail, explanation: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Applicable Plan</span>
                <input
                  required
                  value={editingAvail.applicablePlan}
                  onChange={(e) => setEditingAvail({ ...editingAvail, applicablePlan: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">Last Verified Date</span>
                <input
                  type="date"
                  value={editingAvail.lastVerifiedDate}
                  onChange={(e) => setEditingAvail({ ...editingAvail, lastVerifiedDate: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingAvail(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-slate-700 font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer"
              >
                Save Availability
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
