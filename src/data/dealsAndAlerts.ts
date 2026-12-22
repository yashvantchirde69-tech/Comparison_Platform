import type { FeaturedSectionConfig, PriceHistoryPoint, VerifiedDealRecord } from '../types';

/**
 * Verified deals and merchant offers remain intentionally empty until connected
 * to an authorized merchant feed or verified editorial submission workflow.
 * Never populate with fabricated discounts, coupon codes, or invented prices.
 */
export const VERIFIED_DEALS: VerifiedDealRecord[] = [];

/**
 * Historical price timelines remain intentionally empty until backed by real
 * timestamped snapshots from verified sellers or APIs.
 */
export const PRICE_HISTORY_BY_ITEM: Record<string, PriceHistoryPoint[]> = {};

/**
 * Default homepage section curation configuration for local admin preview/drafting.
 */
export const DEFAULT_FEATURED_SECTIONS: FeaturedSectionConfig[] = [
  {
    id: 'feat-smartphones',
    label: 'Trending Smartphones',
    categorySlug: 'smartphones',
    enabled: true,
    sortOrder: 1,
    note: 'Core device discovery row using verified studio imagery and demo specs.',
  },
  {
    id: 'feat-recharge',
    label: 'Popular Mobile Recharge Plans',
    categorySlug: 'mobile-recharge',
    enabled: true,
    sortOrder: 2,
    note: 'Telecom tariff comparison row for prepaid and postpaid plans.',
  },
  {
    id: 'feat-laptops',
    label: 'Laptops for Work & Study',
    categorySlug: 'laptops',
    enabled: true,
    sortOrder: 3,
    note: 'Productivity and creator laptops row.',
  },
  {
    id: 'feat-broadband',
    label: 'Fiber Broadband Plans',
    categorySlug: 'broadband',
    enabled: true,
    sortOrder: 4,
    note: 'Home internet speed and billing comparison row.',
  },
  {
    id: 'feat-ott',
    label: 'OTT Subscription Plans',
    categorySlug: 'ott-subscriptions',
    enabled: true,
    sortOrder: 5,
    note: 'Streaming bundle pricing row.',
  },
];
