/**
 * Verified local official brand logo assets stored under /src/assets/logos/.
 * Sources:
 * - Official vector brand marks via Simple Icons (SVG, original brand colors):
 *   apple, samsung, oneplus, google, sony, lenovo, asus, lg, bosch, xiaomi,
 *   dell, hp, boat, jbl, netflix, airtel, jio, icicibank, hdfcbank.
 * - Official vector brand logos via Wikimedia Commons (SVG):
 *   amazon-prime-video, bsnl, sbi-card, star-health, tata-play, vi.
 * - Official brand app/touch icon PNGs (from official brand domains):
 *   act-fibernet (actcorp.in), amazfit (amazfit.com), hdfc-ergo (hdfcergo.com),
 *   jiohotstar (hotstar.com), sonyliv (sonyliv.com), zee5 (zee5.com).
 *
 * Fictional demo placeholder providers (Demo*, Sample*, Example*, *(Demo)) are
 * intentionally NOT mapped to any third-party trademarked logo.
 */

export interface BrandLogoEntry {
  src: string;
  alt: string;
  /** True when the logo is a wide horizontal wordmark needing slightly more width */
  wide?: boolean;
  /** Background tint ensuring full contrast for both dark and white brand marks in light & dark mode */
  bg?: 'white' | 'dark';
}

const LOGOS = {
  actFibernet: '/src/assets/logos/act-fibernet.png',
  airtel: '/src/assets/logos/airtel.svg',
  amazfit: '/src/assets/logos/amazfit.png',
  amazonPrimeVideo: '/src/assets/logos/amazon-prime-video.svg',
  apple: '/src/assets/logos/apple.svg',
  asus: '/src/assets/logos/asus.svg',
  boat: '/src/assets/logos/boat.svg',
  bosch: '/src/assets/logos/bosch.svg',
  bsnl: '/src/assets/logos/bsnl.svg',
  dell: '/src/assets/logos/dell.svg',
  google: '/src/assets/logos/google.svg',
  hdfcBank: '/src/assets/logos/hdfcbank.svg',
  hdfcErgo: '/src/assets/logos/hdfc-ergo.png',
  hp: '/src/assets/logos/hp.svg',
  iciciBank: '/src/assets/logos/icicibank.svg',
  jbl: '/src/assets/logos/jbl.svg',
  jio: '/src/assets/logos/jio.svg',
  jioHotstar: '/src/assets/logos/jiohotstar.png',
  lenovo: '/src/assets/logos/lenovo.svg',
  lg: '/src/assets/logos/lg.svg',
  netflix: '/src/assets/logos/netflix.svg',
  oneplus: '/src/assets/logos/oneplus.svg',
  samsung: '/src/assets/logos/samsung.svg',
  sbiCard: '/src/assets/logos/sbi-card.svg',
  sony: '/src/assets/logos/sony.svg',
  sonyLiv: '/src/assets/logos/sonyliv.png',
  starHealth: '/src/assets/logos/star-health.svg',
  tataPlay: '/src/assets/logos/tata-play.svg',
  vi: '/src/assets/logos/vi.svg',
  xiaomi: '/src/assets/logos/xiaomi.svg',
  zee5: '/src/assets/logos/zee5.png',
} as const;

export const BRAND_LOGO_MAP: Record<string, BrandLogoEntry> = {
  // Telecom Operators & Broadband / DTH
  jio: { src: LOGOS.jio, alt: 'Jio logo', bg: 'white' },
  jiofiber: { src: LOGOS.jio, alt: 'JioFiber logo', bg: 'white' },
  airtel: { src: LOGOS.airtel, alt: 'Airtel logo', bg: 'white' },
  'airtel xstream fiber': { src: LOGOS.airtel, alt: 'Airtel Xstream Fiber logo', bg: 'white' },
  'airtel digital tv': { src: LOGOS.airtel, alt: 'Airtel Digital TV logo', bg: 'white' },
  vi: { src: LOGOS.vi, alt: 'Vi (Vodafone Idea) logo', wide: true, bg: 'white' },
  'vodafone idea': { src: LOGOS.vi, alt: 'Vodafone Idea logo', wide: true, bg: 'white' },
  bsnl: { src: LOGOS.bsnl, alt: 'BSNL logo', wide: true, bg: 'white' },
  'act fibernet': { src: LOGOS.actFibernet, alt: 'ACT Fibernet logo', bg: 'white' },
  'tata play': { src: LOGOS.tataPlay, alt: 'Tata Play logo', wide: true, bg: 'white' },

  // Smartphones, Laptops, Wearables, Audio & Home Appliances
  apple: { src: LOGOS.apple, alt: 'Apple logo', bg: 'white' },
  samsung: { src: LOGOS.samsung, alt: 'Samsung logo', wide: true, bg: 'white' },
  oneplus: { src: LOGOS.oneplus, alt: 'OnePlus logo', bg: 'white' },
  google: { src: LOGOS.google, alt: 'Google logo', bg: 'white' },
  'google pixel': { src: LOGOS.google, alt: 'Google Pixel logo', bg: 'white' },
  xiaomi: { src: LOGOS.xiaomi, alt: 'Xiaomi logo', bg: 'white' },
  redmi: { src: LOGOS.xiaomi, alt: 'Redmi by Xiaomi logo', bg: 'white' },
  lenovo: { src: LOGOS.lenovo, alt: 'Lenovo logo', wide: true, bg: 'white' },
  asus: { src: LOGOS.asus, alt: 'ASUS logo', wide: true, bg: 'white' },
  dell: { src: LOGOS.dell, alt: 'Dell logo', bg: 'white' },
  hp: { src: LOGOS.hp, alt: 'HP logo', bg: 'white' },
  sony: { src: LOGOS.sony, alt: 'Sony logo', wide: true, bg: 'white' },
  amazfit: { src: LOGOS.amazfit, alt: 'Amazfit logo', bg: 'white' },
  boat: { src: LOGOS.boat, alt: 'boAt logo', bg: 'white' },
  jbl: { src: LOGOS.jbl, alt: 'JBL logo', wide: true, bg: 'white' },
  lg: { src: LOGOS.lg, alt: 'LG logo', bg: 'white' },
  bosch: { src: LOGOS.bosch, alt: 'Bosch logo', bg: 'white' },

  // OTT & Entertainment Platforms
  netflix: { src: LOGOS.netflix, alt: 'Netflix logo', bg: 'dark' },
  'amazon prime video': { src: LOGOS.amazonPrimeVideo, alt: 'Amazon Prime Video logo', wide: true, bg: 'white' },
  'prime video': { src: LOGOS.amazonPrimeVideo, alt: 'Prime Video logo', wide: true, bg: 'white' },
  jiohotstar: { src: LOGOS.jioHotstar, alt: 'JioHotstar logo', bg: 'white' },
  hotstar: { src: LOGOS.jioHotstar, alt: 'JioHotstar logo', bg: 'white' },
  sonyliv: { src: LOGOS.sonyLiv, alt: 'SonyLIV logo', bg: 'dark' },
  'sony liv': { src: LOGOS.sonyLiv, alt: 'SonyLIV logo', bg: 'dark' },
  zee5: { src: LOGOS.zee5, alt: 'ZEE5 logo', bg: 'white' },

  // Banks, Credit Cards & Insurance Providers
  'hdfc bank': { src: LOGOS.hdfcBank, alt: 'HDFC Bank logo', bg: 'white' },
  hdfc: { src: LOGOS.hdfcBank, alt: 'HDFC Bank logo', bg: 'white' },
  'sbi card': { src: LOGOS.sbiCard, alt: 'SBI Card logo', wide: true, bg: 'white' },
  sbi: { src: LOGOS.sbiCard, alt: 'SBI logo', wide: true, bg: 'white' },
  'icici bank': { src: LOGOS.iciciBank, alt: 'ICICI Bank logo', bg: 'white' },
  icici: { src: LOGOS.iciciBank, alt: 'ICICI Bank logo', bg: 'white' },
  'star health': { src: LOGOS.starHealth, alt: 'Star Health Insurance logo', wide: true, bg: 'white' },
  'hdfc ergo': { src: LOGOS.hdfcErgo, alt: 'HDFC ERGO logo', bg: 'white' },
};

export function resolveBrandLogo(name: string): BrandLogoEntry | null {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  if (BRAND_LOGO_MAP[normalized]) return BRAND_LOGO_MAP[normalized];
  // Never match synthetic/demo placeholder names to a real company logo
  if (/^(demo|sample|example)\b|\(demo\)/i.test(normalized)) return null;
  return null;
}
