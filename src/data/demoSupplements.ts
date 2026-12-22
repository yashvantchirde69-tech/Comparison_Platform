import type { CatalogItem } from '../types';
import { DEMO_CATALOG_ITEMS } from './demoCatalog';
import { EXTENDED_DEMO_CATALOG_ITEMS } from './extendedDemoCatalog';
import { DEMO_SUPPLEMENT_ORIGINAL_12 } from './demoSupplementOriginal12';
import { DEMO_SUPPLEMENT_TECH } from './demoSupplementTech';
import { DEMO_SUPPLEMENT_DIGITAL } from './demoSupplementDigital';
import { DEMO_SUPPLEMENT_FINANCE } from './demoSupplementFinance';
import { DEMO_SUPPLEMENT_EDU_TRAVEL } from './demoSupplementEduTravel';

/**
 * 352 unique DEMO DATA supplement listings bringing all 50 categories to
 * at least 10 unique listings each (preserving all 148 existing listings intact).
 */
export const DEMO_CATALOG_SUPPLEMENTS: CatalogItem[] = [
  ...DEMO_SUPPLEMENT_ORIGINAL_12,
  ...DEMO_SUPPLEMENT_TECH,
  ...DEMO_SUPPLEMENT_DIGITAL,
  ...DEMO_SUPPLEMENT_FINANCE,
  ...DEMO_SUPPLEMENT_EDU_TRAVEL,
];

/**
 * Complete read-only local DEMO DATA catalog (500 unique listings: 10 per category).
 * Used ONLY as a local zero-write fallback for categories without live Firestore listings.
 * Never passed to initializeDemoCatalogInFirestore().
 */
export const ALL_DEMO_CATALOG_ITEMS: CatalogItem[] = [
  ...DEMO_CATALOG_ITEMS,
  ...EXTENDED_DEMO_CATALOG_ITEMS,
  ...DEMO_CATALOG_SUPPLEMENTS,
];
