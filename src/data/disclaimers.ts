import type { CategorySlug } from '../types';

export const GENERAL_DEMO_DISCLAIMER =
  'DEMO DATA NOTICE: These are illustrative sample listings created for demonstration and comparison testing. They are not verified real-world offers or provider information. Always confirm current prices, specifications, availability and terms directly with official providers before making a decision.';

export const INSURANCE_DEMO_DISCLAIMER =
  'INSURANCE DEMO DISCLAIMER: These listings are illustrative examples only, not actual insurer quotes, policy offers or policy terms. Premiums and coverage depend on individual eligibility and policy conditions. Always review the official insurer policy brochure and applicable IRDAI disclosures before purchasing.';

export const INSURANCE_CATEGORY_SLUGS = new Set<CategorySlug>([
  'health-insurance',
  'term-life-insurance',
  'car-insurance',
  'travel-insurance',
]);

/**
 * Categories where a universal "Best Value" winner cannot be determined objectively
 * because eligibility, underwriting, risk tolerance, location, or personal fit govern the right choice.
 */
const NO_UNIVERSAL_WINNER_SLUGS = new Set<CategorySlug>([
  'health-insurance',
  'term-life-insurance',
  'car-insurance',
  'travel-insurance',
  'credit-cards',
  'bank-accounts',
  'fixed-deposits',
  'personal-loans',
  'home-loans',
  'mutual-funds',
  'stockbrokers-trading',
  'digital-payment-apps',
  'online-learning-platforms',
  'online-courses',
  'professional-certifications',
  'colleges-universities',
  'coaching-test-prep',
  'flight-booking',
  'hotels',
  'travel-packages',
  'gym-fitness-memberships',
]);

export function isInsuranceCategory(slug: CategorySlug): boolean {
  return INSURANCE_CATEGORY_SLUGS.has(slug);
}

export function canShowValueWinner(slug: CategorySlug): boolean {
  return !NO_UNIVERSAL_WINNER_SLUGS.has(slug);
}

export function getCategoryDisclaimer(slug: CategorySlug): {
  kind: 'insurance' | 'general';
  label: string;
  body: string;
} {
  if (isInsuranceCategory(slug)) {
    return {
      kind: 'insurance',
      label: 'Insurance Demo Disclaimer',
      body: INSURANCE_DEMO_DISCLAIMER,
    };
  }
  return {
    kind: 'general',
    label: 'Demo Data Notice',
    body: GENERAL_DEMO_DISCLAIMER,
  };
}
