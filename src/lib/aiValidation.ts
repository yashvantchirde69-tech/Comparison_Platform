import { z } from 'zod';

const safeHttpUrl = z
  .string()
  .trim()
  .max(400)
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'URL must start with https:// or http://');

export const aiToolSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/, 'ID must use lowercase letters, numbers, and hyphens').min(2).max(64),
  name: z.string().trim().min(2, 'Platform name is required').max(80),
  company: z.string().trim().min(2, 'Company name is required').max(80),
  logoRef: z.string().trim().min(1).max(400),
  shortDescription: z.string().trim().min(10).max(240),
  description: z.string().trim().min(15).max(1000),
  officialWebsite: safeHttpUrl.refine((v) => v.length > 0, 'Official website URL is required'),
  pricingUrl: safeHttpUrl,
  mainPurpose: z.string().trim().min(4).max(240),
  useCases: z
    .array(
      z.enum([
        'coding',
        'studying',
        'research',
        'writing',
        'business',
        'image-generation',
        'data-analysis',
        'productivity',
      ])
    )
    .min(1)
    .max(8),
  capabilities: z.array(z.string().trim().min(1).max(140)).max(16),
  advantages: z.array(z.string().trim().min(1).max(200)).max(12),
  limitations: z.array(z.string().trim().min(1).max(200)).max(12),
  hasFreePlan: z.boolean(),
  hasPaidPlan: z.boolean(),
  hasApiPricing: z.boolean(),
  planLimitationsNote: z.string().trim().max(320),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(1).max(999),
  lastVerifiedDate: z.string().trim().min(4).max(32),
});

export const aiModelSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(80),
  toolId: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(64),
  modelName: z.string().trim().min(2).max(100),
  description: z.string().trim().min(4).max(400),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(12),
  contextWindowLabel: z.string().trim().min(1).max(140),
  isActive: z.boolean(),
  lastVerifiedDate: z.string().trim().min(4).max(32),
});

export const aiPlanSchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(80),
  toolId: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(64),
  planName: z.string().trim().min(2).max(100),
  planType: z.enum(['free-consumer', 'paid-consumer', 'api']),
  priceUsdMonthly: z.number().finite().min(0).nullable(),
  priceUsdAnnualMonthlyEq: z.number().finite().min(0).nullable(),
  priceUsdAnnualTotal: z.number().finite().min(0).nullable(),
  priceInrMonthly: z.number().finite().min(0).nullable(),
  priceInrAnnualTotal: z.number().finite().min(0).nullable(),
  apiRateSummary: z.string().trim().max(320).optional().default(''),
  billingPeriod: z.string().trim().min(1).max(80),
  freePlanAvailable: z.boolean(),
  currencyNote: z.string().trim().max(240),
  regionalNote: z.string().trim().max(320),
  usageLimits: z.string().trim().max(400),
  benefits: z.array(z.string().trim().min(1).max(200)).max(12),
  restrictions: z.array(z.string().trim().min(1).max(200)).max(12),
  officialPricingUrl: safeHttpUrl,
  verificationStatus: z.enum(['verified', 'not-verified', 'regional-dependent']),
  lastVerifiedDate: z.string().trim().min(4).max(32),
  isActive: z.boolean(),
});

export const aiFeatureAvailabilitySchema = z.object({
  id: z.string().trim().regex(/^[a-z0-9_-]+$/).min(2).max(120),
  toolId: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(64),
  modelId: z.string().trim().max(80).optional().default(''),
  featureId: z.string().trim().regex(/^[a-z0-9-]+$/).min(2).max(64),
  status: z.enum(['Supported', 'Not Supported', 'Limited', 'Plan Dependent', 'Not Verified']),
  explanation: z.string().trim().min(2).max(320),
  applicablePlan: z.string().trim().min(1).max(120),
  lastVerifiedDate: z.string().trim().min(4).max(32),
});
