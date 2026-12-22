import { getCategoryBySlug } from '../data/categories';
import type { AppPage, CategorySlug } from '../types';

const SITE_NAME = 'MyPlatform';

interface RouteSeoMeta {
  title: string;
  description: string;
}

export function getRouteSeoMeta(page: AppPage, activeCategory?: CategorySlug): RouteSeoMeta {
  switch (page) {
    case 'compare': {
      const cat = getCategoryBySlug(activeCategory || 'smartphones');
      return {
        title: `Compare ${cat.name} in India (INR) | ${SITE_NAME}`,
        description: `${cat.description} Compare up to four listings side by side with clear source attribution and INR pricing.`,
      };
    }
    case 'ai-tools':
      return {
        title: `AI Tools Comparison – ChatGPT, Gemini, Claude, Copilot & More | ${SITE_NAME}`,
        description:
          'Compare ChatGPT, Google Gemini, Claude, Microsoft Copilot, Perplexity AI, and DeepSeek side by side — separated consumer vs API pricing, 16 features, and transparent rule-based recommendations.',
      };
    case 'guides':
      return {
        title: `Buying Guides, Explainers & Reviews | ${SITE_NAME}`,
        description:
          'Structured buying-guide frameworks, comparison explainers, and transparent editorial templates for smartphones, EVs, laptops, broadband, health insurance, and credit cards.',
      };
    case 'deals':
      return {
        title: `Deals & Price Intelligence Watchlist | ${SITE_NAME}`,
        description:
          'Track target prices locally in your browser and inspect honest price-history and multi-seller feed availability across all 50 MyPlatform categories.',
      };
    case 'brands':
      return {
        title: `Brand & Provider Directory | ${SITE_NAME}`,
        description:
          'Browse popular brands, telecom operators, OTT providers, and catalog-listed demo providers across all 50 comparison categories on MyPlatform.',
      };
    case 'entertainment':
      return {
        title: `OTT Entertainment – Movies & Web Series | ${SITE_NAME}`,
        description:
          'Browse curated demo movies and multi-episode web series, manage your personal watchlist, and resume playback with authorized sample streams.',
      };
    case 'search':
      return {
        title: `Smart Global Search – Plans, Products & OTT | ${SITE_NAME}`,
        description:
          'Search across all 50 comparison categories, telecom plans, broadband tiers, finance, education, travel, OTT subscriptions, movies, and web series from one unified bar.',
      };
    case 'about':
      return {
        title: `About ${SITE_NAME} – Transparent Comparison Engine`,
        description:
          'Learn how MyPlatform unifies 50 comparison categories and authorized OTT discovery on transparent, honest data standards for India.',
      };
    case 'contact':
      return {
        title: `Contact ${SITE_NAME} – Enquiries & Data Fixes`,
        description:
          'Submit a data correction, verification request, partnership enquiry, or product demo message directly to the MyPlatform team.',
      };
    case 'privacy':
      return {
        title: `Privacy Policy | ${SITE_NAME}`,
        description:
          'Read how MyPlatform handles Firebase authentication, isolated user workspaces, browser storage preferences, and contact enquiries transparently.',
      };
    case 'terms':
      return {
        title: `Terms & Conditions | ${SITE_NAME}`,
        description:
          'Review acceptable use guidelines, Demo Data disclaimers, authorized sample media notes, and third-party trademark notices for MyPlatform.',
      };
    case 'account':
      return {
        title: `My Workspace & Saved Comparisons | ${SITE_NAME}`,
        description:
          'Manage your saved comparisons, favourite products, OTT watchlist, continue-watching history, and profile preferences in one private workspace.',
      };
    case 'admin':
      return {
        title: `Admin Console & Analytics | ${SITE_NAME}`,
        description:
          'Protected administrative workspace for managing MyPlatform catalog listings, providers, OTT entries, enquiries, and audit logs.',
      };
    case 'not-found':
      return {
        title: `Page Not Found | ${SITE_NAME}`,
        description:
          'The requested page could not be found. Return to MyPlatform to compare 50 categories or explore OTT entertainment.',
      };
    case 'home':
    default:
      return {
        title: `${SITE_NAME} – One Platform. Everything Compared.`,
        description:
          'Compare smartphones, mobile recharge plans, broadband, OTT subscriptions, laptops, credit cards, insurance, and appliances in India (INR).',
      };
  }
}

function upsertMetaTag(selector: string, attrs: Record<string, string>, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(url: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function applyRouteSeo(page: AppPage, activeCategory?: CategorySlug): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const meta = getRouteSeoMeta(page, activeCategory);
  document.title = meta.title;

  const url = `${window.location.origin}${window.location.pathname}${
    page === 'home'
      ? ''
      : page === 'compare' && activeCategory
      ? `?page=compare&category=${encodeURIComponent(activeCategory)}`
      : page === 'not-found'
      ? ''
      : `?page=${encodeURIComponent(page)}`
  }`;

  upsertMetaTag('meta[name="description"]', { name: 'description' }, meta.description);
  upsertMetaTag('meta[property="og:title"]', { property: 'og:title' }, meta.title);
  upsertMetaTag('meta[property="og:description"]', { property: 'og:description' }, meta.description);
  upsertMetaTag('meta[property="og:url"]', { property: 'og:url' }, url);
  upsertMetaTag('meta[name="twitter:title"]', { name: 'twitter:title' }, meta.title);
  upsertMetaTag('meta[name="twitter:description"]', { name: 'twitter:description' }, meta.description);
  upsertMetaTag('meta[name="robots"]', { name: 'robots' }, page === 'admin' || page === 'account' || page === 'not-found' ? 'noindex, nofollow' : 'index, follow');
  upsertCanonical(url);
}
