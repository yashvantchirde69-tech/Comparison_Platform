import type { CatalogItem, OttTitle } from '../types';

export const PRODUCT_IMAGES = {
  heroShowcase: '/src/assets/images/hero_myplatform_showcase_1797831095543.jpg',
  devicesCollection: '/src/assets/images/cat_devices_collection_1797831096076.jpg',
  cinemaBanner: '/src/assets/images/hero_cinema_banner_1797834950963.jpg',
  smartphone: '/src/assets/images/prod_smartphone_flagship_1797833474469.jpg',
  phoneObsidian: '/src/assets/images/prod_phone_obsidian_1797843749254.jpg',
  phoneMint: '/src/assets/images/prod_phone_mint_1797843734061.jpg',
  phoneAndroid: '/src/assets/images/prod_phone_android_1797843734061.jpg',
  laptop: '/src/assets/images/prod_laptop_ultrabook_1797833474779.jpg',
  laptopBusiness: '/src/assets/images/prod_laptop_business_1797843732818.jpg',
  laptopDark: '/src/assets/images/prod_laptop_dark_1797843751405.jpg',
  headphones: '/src/assets/images/prod_headphones_anc_1797833475332.jpg',
  earbuds: '/src/assets/images/prod_earbuds_tws_1797843732724.jpg',
  tablet: '/src/assets/images/prod_tablet_stylus_1797833476197.jpg',
  tabletSlate: '/src/assets/images/prod_tablet_slate_1797843752876.jpg',
  smartwatch: '/src/assets/images/prod_smartwatch_amoled_1797833477572.jpg',
  watchRound: '/src/assets/images/prod_watch_round_1797843733033.jpg',
  smartTv: '/src/assets/images/prod_home_appliance_tv_1797833475795.jpg',
  airConditioner: '/src/assets/images/prod_ac_inverter_1797834948383.jpg',
  refrigerator: '/src/assets/images/prod_fridge_double_1797834947799.jpg',
  washingMachine: '/src/assets/images/prod_washer_frontload_1797834951233.jpg',
} as const;

export const OTT_POSTERS = {
  monsoon: '/src/assets/images/ott_poster_monsoon_1797831095592.jpg',
  signal: '/src/assets/images/ott_poster_signal_1797831096958.jpg',
  spice: '/src/assets/images/ott_poster_spice_1797831096382.jpg',
  summit: '/src/assets/images/ott_poster_summit_1797831097161.jpg',
  nariman: '/src/assets/images/ott_poster_nariman_1797834945769.jpg',
  december: '/src/assets/images/ott_poster_december_1797834948311.jpg',
} as const;

const GROUP_COLLECTION_URLS = new Set<string>([
  PRODUCT_IMAGES.heroShowcase,
  PRODUCT_IMAGES.devicesCollection,
]);

/**
 * Returns the primary and gallery studio images for a catalog item.
 * Always preserves an explicit item.imageUrl (except legacy group-shot fallbacks on single-device listings).
 * Telecom, banking, OTT plans, and insurance policies intentionally show crisp BrandMark cards instead of unrelated photos.
 */
export function resolveProductImages(item: CatalogItem): { primary: string; gallery: string[] } {
  const rawExplicit = item.imageUrl?.trim() || '';
  const isSpecificExplicit = Boolean(rawExplicit && !GROUP_COLLECTION_URLS.has(rawExplicit));
  const titleLower = item.title.toLowerCase();
  const brandLower = item.brandOrProvider.toLowerCase();
  const typeLower = (item.itemType || '').toLowerCase();
  const idLower = item.id.toLowerCase();

  if (item.categorySlug === 'smartphones') {
    let fallback: string = PRODUCT_IMAGES.smartphone;
    if (titleLower.includes('galaxy') || brandLower.includes('samsung') || idLower.includes('s24')) {
      fallback = PRODUCT_IMAGES.phoneObsidian;
    } else if (titleLower.includes('oneplus') || brandLower.includes('oneplus') || idLower.includes('13r')) {
      fallback = PRODUCT_IMAGES.phoneMint;
    } else if (titleLower.includes('pixel') || brandLower.includes('google')) {
      fallback = PRODUCT_IMAGES.phoneAndroid;
    }
    const primary = isSpecificExplicit ? rawExplicit : fallback;
    return {
      primary,
      gallery: Array.from(new Set([primary, PRODUCT_IMAGES.devicesCollection, PRODUCT_IMAGES.heroShowcase])),
    };
  }
  if (item.categorySlug === 'laptops') {
    let fallback: string = PRODUCT_IMAGES.laptop;
    if (titleLower.includes('ideapad') || brandLower.includes('lenovo') || typeLower.includes('business')) {
      fallback = PRODUCT_IMAGES.laptopBusiness;
    } else if (
      titleLower.includes('rog') ||
      titleLower.includes('zephyrus') ||
      brandLower.includes('asus') ||
      typeLower.includes('gaming')
    ) {
      fallback = PRODUCT_IMAGES.laptopDark;
    }
    const primary = isSpecificExplicit ? rawExplicit : fallback;
    return {
      primary,
      gallery: Array.from(new Set([primary, PRODUCT_IMAGES.heroShowcase])),
    };
  }
  if (item.categorySlug === 'audio') {
    const isEarbuds =
      titleLower.includes('bud') ||
      titleLower.includes('pod') ||
      titleLower.includes('earbud') ||
      titleLower.includes('tws') ||
      typeLower.includes('earbud') ||
      typeLower.includes('in-ear');
    const fallback: string = isEarbuds ? PRODUCT_IMAGES.earbuds : PRODUCT_IMAGES.headphones;
    const primary = isSpecificExplicit ? rawExplicit : fallback;
    return {
      primary,
      gallery: Array.from(new Set([primary, PRODUCT_IMAGES.devicesCollection])),
    };
  }
  if (item.categorySlug === 'tablets') {
    const fallback: string =
      titleLower.includes('galaxy') || brandLower.includes('samsung') || titleLower.includes('tab s')
        ? PRODUCT_IMAGES.tabletSlate
        : PRODUCT_IMAGES.tablet;
    const primary = isSpecificExplicit ? rawExplicit : fallback;
    return {
      primary,
      gallery: Array.from(new Set([primary, PRODUCT_IMAGES.heroShowcase])),
    };
  }
  if (item.categorySlug === 'smartwatches') {
    const fallback: string =
      titleLower.includes('amazfit') ||
      brandLower.includes('amazfit') ||
      titleLower.includes('round') ||
      titleLower.includes('balance')
        ? PRODUCT_IMAGES.watchRound
        : PRODUCT_IMAGES.smartwatch;
    const primary = isSpecificExplicit ? rawExplicit : fallback;
    return {
      primary,
      gallery: Array.from(new Set([primary, PRODUCT_IMAGES.devicesCollection])),
    };
  }
  if (item.categorySlug === 'home-appliances') {
    if (isSpecificExplicit) return { primary: rawExplicit, gallery: [rawExplicit] };
    if (titleLower.includes('tv') || titleLower.includes('bravia') || typeLower.includes('television')) {
      return { primary: PRODUCT_IMAGES.smartTv, gallery: [PRODUCT_IMAGES.smartTv] };
    }
    if (titleLower.includes('ac') || titleLower.includes('air conditioner') || typeLower.includes('air conditioner')) {
      return { primary: PRODUCT_IMAGES.airConditioner, gallery: [PRODUCT_IMAGES.airConditioner] };
    }
    if (titleLower.includes('fridge') || titleLower.includes('refrigerator') || typeLower.includes('refrigerator')) {
      return { primary: PRODUCT_IMAGES.refrigerator, gallery: [PRODUCT_IMAGES.refrigerator] };
    }
    if (titleLower.includes('wash') || titleLower.includes('bosch') || typeLower.includes('washing')) {
      return { primary: PRODUCT_IMAGES.washingMachine, gallery: [PRODUCT_IMAGES.washingMachine] };
    }
    return { primary: '', gallery: [] };
  }

  return rawExplicit ? { primary: rawExplicit, gallery: [rawExplicit] } : { primary: '', gallery: [] };
}

/**
 * Resolves a verified local studio poster for any OTT title,
 * ensuring even legacy Firestore records without posterUrl show crisp cinema artwork.
 */
export function resolveOttPoster(title: OttTitle): string {
  const explicit = title.posterUrl?.trim();
  if (explicit) return explicit;

  const idLower = title.id.toLowerCase();
  const themeLower = (title.posterTheme || '').toLowerCase();

  if (idLower.includes('monsoon') || themeLower === 'monsoon') return OTT_POSTERS.monsoon;
  if (idLower.includes('signal') || themeLower === 'signal') return OTT_POSTERS.signal;
  if (idLower.includes('kochi') || themeLower === 'spice') return OTT_POSTERS.spice;
  if (idLower.includes('alpine') || idLower.includes('zanskar') || themeLower === 'summit') return OTT_POSTERS.summit;
  if (idLower.includes('city-ledger') || idLower.includes('nariman') || themeLower === 'indigo') return OTT_POSTERS.nariman;
  if (idLower.includes('chennai') || idLower.includes('december') || themeLower === 'teal') return OTT_POSTERS.december;

  return '';
}
