import type { CatalogItem } from '../types';
import { EXTENDED_TECH_DIGITAL_DEMO_ITEMS } from './extendedDemoTechDigital';
import { EXTENDED_FINANCE_EDU_TRAVEL_DEMO_ITEMS } from './extendedDemoFinanceEduTravel';

/**
 * 114 illustrative DEMO DATA listings covering all 38 expansion categories (3 per category).
 * Kept separate from the original 34 DEMO_CATALOG_ITEMS so production Firestore initialization
 * is never silently altered or overwritten.
 */
export const EXTENDED_DEMO_CATALOG_ITEMS: CatalogItem[] = [
  ...EXTENDED_TECH_DIGITAL_DEMO_ITEMS,
  ...EXTENDED_FINANCE_EDU_TRAVEL_DEMO_ITEMS,
];
