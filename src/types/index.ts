export type CategoryGroup = 'devices' | 'telecom' | 'finance' | 'home';

export type CategorySection =
  | 'tech'
  | 'telecom-digital'
  | 'finance'
  | 'education'
  | 'travel-lifestyle';

export type CategorySlug =
  // Existing 12 categories (preserved)
  | 'smartphones'
  | 'mobile-recharge'
  | 'ott-subscriptions'
  | 'laptops'
  | 'health-insurance'
  | 'broadband'
  | 'dth-recharge'
  | 'tablets'
  | 'smartwatches'
  | 'audio'
  | 'credit-cards'
  | 'home-appliances'
  // Technology & Electronics (13–25)
  | 'cars'
  | 'bikes'
  | 'electric-cars'
  | 'electric-scooters'
  | 'televisions'
  | 'computer-monitors'
  | 'cameras'
  | 'printers-scanners'
  | 'gaming-consoles'
  | 'gaming-accessories'
  | 'computer-accessories'
  | 'wifi-routers'
  | 'networking-equipment'
  // Telecom & Digital Services (26–31)
  | 'cloud-storage'
  | 'web-hosting'
  | 'domain-registration'
  | 'cybersecurity-software'
  | 'productivity-software'
  | 'design-software'
  // Finance & Insurance (32–41)
  | 'bank-accounts'
  | 'fixed-deposits'
  | 'personal-loans'
  | 'home-loans'
  | 'term-life-insurance'
  | 'car-insurance'
  | 'travel-insurance'
  | 'mutual-funds'
  | 'stockbrokers-trading'
  | 'digital-payment-apps'
  // Education & Career (42–46)
  | 'online-learning-platforms'
  | 'online-courses'
  | 'professional-certifications'
  | 'colleges-universities'
  | 'coaching-test-prep'
  // Travel & Lifestyle (47–50)
  | 'flight-booking'
  | 'hotels'
  | 'travel-packages'
  | 'gym-fitness-memberships';

export interface SpecFieldDef {
  key: string;
  label: string;
  unit?: string;
  filterable?: boolean;
  sortableNumeric?: boolean;
}

export interface CategoryDef {
  id: string;
  slug: CategorySlug;
  name: string;
  shortName: string;
  /** Firestore-compatible group matching firestore.rules enum */
  group: CategoryGroup;
  /** UI discovery section for organizing all 50 categories */
  section: CategorySection;
  description: string;
  iconName: string;
  sortOrder: number;
  isActive: boolean;
  disclaimer?: string;
  keywords?: string[];
  specFields: SpecFieldDef[];
}

export type ProviderType = 'brand' | 'telecom' | 'ott' | 'insurance' | 'bank' | 'broadband' | 'dth';

export interface ProviderRecord {
  id: string;
  name: string;
  providerType: ProviderType;
  websiteUrl?: string;
  isActive: boolean;
  updatedAt?: string;
}

export type VerificationStatus = 'demo' | 'verified' | 'pending';

export interface CatalogItem {
  id: string;
  categorySlug: CategorySlug;
  title: string;
  brandOrProvider: string;
  itemType?: string;
  priceInr: number;
  priceUnit?: string;
  billingPeriod?: string;
  summary: string;
  pros: string[];
  cons: string[];
  specs: Record<string, string | number | boolean>;
  tags: string[];
  externalUrl?: string;
  sourceName?: string;
  sourceUrl?: string;
  lastVerifiedDate?: string;
  applicableLocation?: string;
  eligibility?: string;
  verificationStatus: VerificationStatus;
  isDemo: boolean;
  isPublished: boolean;
  popularity: number;
  disclaimer?: string;
  imageKey?: string;
  imageUrl?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OttEpisode {
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  durationMinutes: number;
  synopsis: string;
  videoUrl: string;
}

export interface OttTitle {
  id: string;
  type: 'movie' | 'series';
  title: string;
  synopsis: string;
  genres: string[];
  language: string;
  releaseYear: number;
  runtimeMinutes: number;
  ratingLabel?: string;
  isDemo: boolean;
  posterUrl?: string;
  posterTheme?: string;
  bannerUrl?: string;
  videoUrl?: string;
  trailerUrl?: string;
  platformNote?: string;
  seasonsCount?: number;
  episodes?: OttEpisode[];
  isPublished: boolean;
  isTrending?: boolean;
  isPopular?: boolean;
  isLatest?: boolean;
  sourceName?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin';
  preferredCity?: string;
  preferredLanguage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedComparison {
  id: string;
  ownerId: string;
  categorySlug: CategorySlug;
  title: string;
  itemIds: string[];
  itemTitles: string[];
  createdAt?: unknown;
}

export interface FavouriteItem {
  id: string;
  ownerId: string;
  itemId: string;
  categorySlug: CategorySlug;
  title: string;
  brandOrProvider: string;
  priceInr: number;
  isDemo?: boolean;
  createdAt?: unknown;
}

export interface WatchlistEntry {
  id: string;
  ownerId: string;
  titleId: string;
  title: string;
  type: 'movie' | 'series';
  language?: string;
  releaseYear?: number;
  posterUrl?: string;
  posterTheme?: string;
  createdAt?: unknown;
}

export interface WatchHistoryEntry {
  id: string;
  ownerId: string;
  titleId: string;
  title: string;
  type: 'movie' | 'series';
  posterUrl?: string;
  posterTheme?: string;
  progressSeconds: number;
  durationSeconds: number;
  episodeLabel?: string;
  updatedAt?: unknown;
}

export interface RecentlyViewedEntry {
  id: string;
  ownerId: string;
  itemId: string;
  categorySlug: CategorySlug;
  title: string;
  brandOrProvider: string;
  priceInr: number;
  viewedAt?: unknown;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  supportEmail: string;
  currency: string;
  demoNotice?: string;
  insuranceDisclaimer?: string;
  creditCardDisclaimer?: string;
  updatedAt?: unknown;
}

export interface AdminLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetCollection: string;
  targetId?: string;
  summary: string;
  createdAt?: unknown;
}

export type AppPage =
  | 'home'
  | 'compare'
  | 'ai-tools'
  | 'guides'
  | 'deals'
  | 'brands'
  | 'entertainment'
  | 'search'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'account'
  | 'admin'
  | 'not-found';

export type NotificationKind =
  | 'compare'
  | 'favourite'
  | 'watchlist'
  | 'playback'
  | 'price-alert'
  | 'account'
  | 'admin';

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  kind: NotificationKind;
  createdAt: string;
  read: boolean;
  targetPage?: AppPage;
  targetCategory?: CategorySlug;
  targetOttId?: string;
}

export interface RecentOttEntry {
  titleId: string;
  title: string;
  type: 'movie' | 'series';
  language: string;
  releaseYear: number;
  posterUrl?: string;
  posterTheme?: string;
  viewedAt: string;
}

export type EditorialKind = 'buying-guide' | 'explainer' | 'news' | 'review';

export interface EditorialSection {
  heading: string;
  body: string;
  checklist?: string[];
}

export interface EditorialArticle {
  id: string;
  slug: string;
  kind: EditorialKind;
  title: string;
  summary: string;
  categorySlug: CategorySlug;
  relatedCategories: CategorySlug[];
  readMinutes: number;
  authorLabel: string;
  statusLabel: string;
  isTemplate: boolean;
  keyTakeaways: string[];
  sections: EditorialSection[];
}

export interface VerifiedDealRecord {
  id: string;
  title: string;
  merchantName: string;
  categorySlug: CategorySlug;
  itemId?: string;
  listedPriceInr: number;
  verifiedAt: string;
  sourceUrl: string;
  termsNote: string;
}

export interface PriceHistoryPoint {
  date: string;
  priceInr: number;
  merchantName: string;
}

export interface PriceAlertEntry {
  id: string;
  itemId: string;
  itemTitle: string;
  brandOrProvider: string;
  categorySlug: CategorySlug;
  currentPriceInr: number;
  targetPriceInr: number;
  priceUnit?: string;
  isDemo: boolean;
  createdAt: string;
}

export interface RecentComparisonEntry {
  id: string;
  categorySlug: CategorySlug;
  itemIds: string[];
  itemTitles: string[];
  viewedAt: string;
}

export interface FeaturedSectionConfig {
  id: string;
  label: string;
  categorySlug: CategorySlug;
  enabled: boolean;
  sortOrder: number;
  note: string;
}
