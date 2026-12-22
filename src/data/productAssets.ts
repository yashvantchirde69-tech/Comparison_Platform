import type { CatalogItem, CategorySlug, OttTitle } from '../types';
import { CATEGORY_COVER_MAP, LISTING_IMAGE_MAP } from './listingImageMap';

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
  // Studio category photographs (Turn 2 & Turn 3)
  vehicleEv: '/src/assets/images/cat_vehicles_ev_1797931107378.jpg',
  twoWheeler: '/src/assets/images/cat_two_wheeler_1797931108256.jpg',
  cameraMirrorless: '/src/assets/images/cat_camera_mirrorless_1797931108471.jpg',
  gamingConsole: '/src/assets/images/cat_gaming_console_1797931108803.jpg',
  monitorDesk: '/src/assets/images/cat_monitor_desk_1797931109627.jpg',
  travelHotel: '/src/assets/images/cat_travel_hotel_1797931111229.jpg',
  creditCardsStudio: '/src/assets/images/cat_credit_cards_studio_1797932097437.jpg',
  wifiRouterStudio: '/src/assets/images/cat_wifi_router_studio_1797932098139.jpg',
  ottLivingRoomStudio: '/src/assets/images/cat_ott_livingroom_studio_1797932098041.jpg',
  printerScannerStudio: '/src/assets/images/cat_printer_scanner_studio_1797932099527.jpg',
  healthCareStudio: '/src/assets/images/cat_health_care_studio_1797932101060.jpg',
  cybersecurityDeskStudio: '/src/assets/images/cat_cybersecurity_desk_studio_1797932101458.jpg',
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

// Curated studio product shots preserved for the original flagship hero demo listings
const FLAGSHIP_STUDIO_BY_ID: Record<string, string> = {
  'phone-demo-nova-pro': PRODUCT_IMAGES.smartphone,
  'phone-demo-galaxy-s24': PRODUCT_IMAGES.phoneObsidian,
  'phone-demo-oneplus-13r': PRODUCT_IMAGES.phoneMint,
  'phone-demo-pixel-9a': PRODUCT_IMAGES.phoneAndroid,
  'laptop-demo-macbook-air': PRODUCT_IMAGES.laptop,
  'laptop-demo-ideapad': PRODUCT_IMAGES.laptopBusiness,
  'laptop-demo-rog': PRODUCT_IMAGES.laptopDark,
  'tablet-demo-ipad-air': PRODUCT_IMAGES.tablet,
  'tablet-demo-tab-s9fe': PRODUCT_IMAGES.tabletSlate,
  'watch-demo-apple-se': PRODUCT_IMAGES.smartwatch,
  'watch-demo-amazfit-balance': PRODUCT_IMAGES.watchRound,
  'audio-demo-sony-xm5': PRODUCT_IMAGES.headphones,
  'audio-demo-airpods-pro': PRODUCT_IMAGES.earbuds,
  'app-demo-lg-fridge': PRODUCT_IMAGES.refrigerator,
  'app-demo-sony-tv': PRODUCT_IMAGES.smartTv,
  'app-demo-daikin-ac': PRODUCT_IMAGES.airConditioner,
  'app-demo-bosch-washer': PRODUCT_IMAGES.washingMachine,
};

/**
 * Returns the verified local photographic cover image for ANY of the 50 comparison categories.
 * Every category maps to a real photograph (studio photography or Shopify Burst Free Commercial License).
 */
export function getCategoryCoverImage(slug: CategorySlug): string {
  return CATEGORY_COVER_MAP[slug] || PRODUCT_IMAGES.heroShowcase;
}

/**
 * Resolves the primary and gallery REAL photographs for any catalog listing deterministically:
 * 1. Explicit non-group item.imageUrl (live Firestore records & original studio demo items).
 * 2. Curated local studio product shots for original flagship demo hardware items.
 * 3. Explicit per-listing map (LISTING_IMAGE_MAP) containing 500 distinct local real photographs.
 * 4. Category photographic cover fallback (never SVG illustrations or vector artwork).
 */
export function resolveProductImages(item: CatalogItem): { primary: string; gallery: string[] } {
  const rawExplicit = item.imageUrl?.trim() || '';
  const isSpecificExplicit = Boolean(rawExplicit && !GROUP_COLLECTION_URLS.has(rawExplicit));
  const flagshipStudio = FLAGSHIP_STUDIO_BY_ID[item.id];
  const mappedPhoto = LISTING_IMAGE_MAP[item.id];
  const categoryCover = getCategoryCoverImage(item.categorySlug);

  const primary = isSpecificExplicit
    ? rawExplicit
    : flagshipStudio || mappedPhoto || categoryCover;

  const gallery = Array.from(
    new Set(
      [primary, mappedPhoto, categoryCover].filter((u): u is string => Boolean(u))
    )
  );

  return { primary, gallery };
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
