import { z } from 'zod';

const safeUrlSchema = z
  .string()
  .max(500)
  .refine((val) => {
    if (!val.trim()) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return val.startsWith('/src/assets/');
    }
  }, 'URL must start with https://, http://, or be a local asset path.');

export function sanitizeUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function slugifyId(input: string, maxLen = 64): string {
  const clean = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
  return clean || `item-${Date.now()}`;
}

export const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email').max(160),
  topic: z.string().trim().min(2, 'Please select a topic').max(80),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(1500),
});

export const catalogItemSchema = z.object({
  categorySlug: z.string().regex(/^[a-z0-9-]+$/).min(2).max(64),
  title: z.string().trim().min(2).max(140),
  brandOrProvider: z.string().trim().min(1).max(80),
  itemType: z.string().trim().max(60).optional().default(''),
  priceInr: z.number().finite().min(0),
  priceUnit: z.string().trim().max(40).optional().default(''),
  billingPeriod: z.string().trim().max(40).optional().default(''),
  summary: z.string().trim().min(2).max(500),
  pros: z.array(z.string().trim().max(120)).max(10).default([]),
  cons: z.array(z.string().trim().max(120)).max(10).default([]),
  tags: z.array(z.string().trim().max(40)).max(10).default([]),
  externalUrl: safeUrlSchema.optional().default(''),
  sourceName: z.string().trim().max(120).optional().default(''),
  sourceUrl: safeUrlSchema.optional().default(''),
  lastVerifiedDate: z.string().trim().max(32).optional().default(''),
  applicableLocation: z.string().trim().max(120).optional().default('Pan India'),
  eligibility: z.string().trim().max(240).optional().default(''),
  verificationStatus: z.enum(['demo', 'verified', 'pending']),
  isDemo: z.boolean(),
  isPublished: z.boolean(),
  popularity: z.number().finite().min(0).max(1000).default(50),
  disclaimer: z.string().trim().max(500).optional().default(''),
  imageKey: z.string().trim().max(80).optional().default(''),
  imageUrl: safeUrlSchema.optional().default(''),
});

export const ottTitleSchema = z.object({
  type: z.enum(['movie', 'series']),
  title: z.string().trim().min(1).max(140),
  synopsis: z.string().trim().min(5).max(1000),
  genres: z.array(z.string().trim().max(40)).min(1).max(8),
  language: z.string().trim().min(2).max(60),
  releaseYear: z.number().int().min(1900).max(2100),
  runtimeMinutes: z.number().int().min(1).max(1000),
  ratingLabel: z.string().trim().max(40).optional().default(''),
  isDemo: z.boolean().default(true),
  posterUrl: safeUrlSchema.optional().default(''),
  posterTheme: z.string().trim().max(40).optional().default('slate'),
  videoUrl: safeUrlSchema.optional().default(''),
  trailerUrl: safeUrlSchema.optional().default(''),
  platformNote: z.string().trim().max(200).optional().default(''),
  seasonsCount: z.number().int().min(1).max(50).optional().default(1),
  isPublished: z.boolean().default(true),
  isTrending: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  isLatest: z.boolean().default(true),
  sourceName: z.string().trim().max(120).optional().default('Authorized Demo Sample'),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(100),
  preferredCity: z.string().trim().max(80).optional().default(''),
  preferredLanguage: z.string().trim().max(40).optional().default('English'),
});
