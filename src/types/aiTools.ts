export type AiSubSection = 'overview' | 'compare' | 'pricing' | 'features' | 'recommend';

export type AiLogoKey =
  | 'chatgpt'
  | 'gemini'
  | 'claude'
  | 'copilot'
  | 'perplexity'
  | 'deepseek';

export type AiUseCaseTag =
  | 'coding'
  | 'studying'
  | 'research'
  | 'writing'
  | 'business'
  | 'image-generation'
  | 'data-analysis'
  | 'productivity';

export type AiPlanCategory = 'free-consumer' | 'paid-consumer' | 'api';

export type AiVerificationStatus = 'verified' | 'not-verified' | 'regional-dependent';

export type AiFeatureStatus =
  | 'Supported'
  | 'Not Supported'
  | 'Limited'
  | 'Plan Dependent'
  | 'Not Verified';

export interface AiToolRecord {
  id: string;
  name: string;
  company: string;
  logoRef: AiLogoKey | string;
  shortDescription: string;
  description: string;
  officialWebsite: string;
  pricingUrl: string;
  mainPurpose: string;
  useCases: AiUseCaseTag[];
  capabilities: string[];
  advantages: string[];
  limitations: string[];
  hasFreePlan: boolean;
  hasPaidPlan: boolean;
  hasApiPricing: boolean;
  planLimitationsNote: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  lastVerifiedDate: string;
}

export interface AiModelRecord {
  id: string;
  toolId: string;
  modelName: string;
  description: string;
  capabilities: string[];
  contextWindowLabel: string;
  isActive: boolean;
  lastVerifiedDate: string;
}

export interface AiPlanRecord {
  id: string;
  toolId: string;
  planName: string;
  planType: AiPlanCategory;
  /** Official USD price when verified; null when unavailable or unverified. Never auto-converted to INR. */
  priceUsdMonthly: number | null;
  priceUsdAnnualMonthlyEq: number | null;
  priceUsdAnnualTotal: number | null;
  /** Official INR price published by the provider in India; null when not published in INR. */
  priceInrMonthly: number | null;
  priceInrAnnualTotal: number | null;
  /** Used for API token-based pricing descriptions (e.g., USD per 1M tokens). */
  apiRateSummary?: string;
  billingPeriod: string;
  freePlanAvailable: boolean;
  currencyNote: string;
  regionalNote: string;
  usageLimits: string;
  benefits: string[];
  restrictions: string[];
  officialPricingUrl: string;
  verificationStatus: AiVerificationStatus;
  lastVerifiedDate: string;
  isActive: boolean;
}

export interface AiFeatureDef {
  id: string;
  name: string;
  description: string;
  category: 'core' | 'multimodal' | 'research-docs' | 'platform';
  sortOrder: number;
}

export interface AiToolFeatureAvailability {
  id: string;
  toolId: string;
  modelId?: string;
  featureId: string;
  status: AiFeatureStatus;
  explanation: string;
  applicablePlan: string;
  lastVerifiedDate: string;
}

export interface AiCatalogDataset {
  tools: AiToolRecord[];
  models: AiModelRecord[];
  plans: AiPlanRecord[];
  features: AiFeatureDef[];
  availability: AiToolFeatureAvailability[];
}

export type AiDataSource = 'firestore' | 'local-baseline';

export interface AiCatalogFetchResult {
  dataset: AiCatalogDataset;
  source: AiDataSource;
  permissionDenied: boolean;
  statusNote: string;
}
