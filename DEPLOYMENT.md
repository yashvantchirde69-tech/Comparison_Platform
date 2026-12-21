# MyPlatform – Deployment & Production Readiness Guide

This document describes the production build setup, hosting configuration, Firebase requirements, and zero-paid-service verification checklist for **MyPlatform**.

## 1. Build Configuration

- **Framework**: React 19 + Vite 8 + TypeScript + Tailwind CSS v4
- **Install command**: `npm install`
- **Production build command**: `npm run build`
- **Type check command**: `npm run lint` (runs `tsc --noEmit`)
- **Output directory**: `dist/`
- **Bundled asset note**: `vite.config.ts` includes a `copy-unbundled-src-assets` plugin that copies `src/assets/` into `dist/src/assets/` so static demo image paths remain valid in production builds.

## 2. Environment Variables

No server-side secrets are required to run the client SPA. Reference `.env.example` for documented keys:

| Variable | Required for SPA | Notes |
| --- | --- | --- |
| `DISABLE_HMR` | Dev only | Set to `true` in AI Studio preview environments; not needed in production. |
| `GEMINI_API_KEY` | No | Unused by the client comparison/OTT app; keep empty if unused. |
| `FIREBASE_API_KEY` | No | Firebase web client configuration is loaded from `/firebase-applet-config.json`. |

> **Security Note**: Never commit private service-account credentials or `.env` files. Only public Firebase web SDK configuration belongs in `firebase-applet-config.json`, protected by `/firestore.rules` and Firebase Auth domain restrictions.

## 3. SPA Routing Configuration (Static Hosting)

MyPlatform handles navigation client-side using query parameters (`?page=...&category=...&ott=...`) and shows a branded 404 screen for unknown routes or invalid pathnames. Configure your host to rewrite unknown paths to `/index.html`:

- **Netlify / Cloudflare Pages**: Included automatically via `public/_redirects`:
  ```text
  /*    /index.html   200
  ```
- **Firebase Hosting (`firebase.json`)** (optional, if deploying there):
  ```json
  {
    "hosting": {
      "public": "dist",
      "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
      "rewrites": [{ "source": "**", "destination": "/index.html" }]
    }
  }
  ```
- **Vercel (`vercel.json`)** (optional, if deploying there):
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```

## 4. Firebase Production Checklist

- **Project ID**: `indigo-archive-c3x0l`
- **Firestore Database ID**: `ai-studio-06afd67f-87e6-4030-af76-c8f561609a4d`
- **Authentication**:
  1. In the Firebase Console → **Authentication → Settings → Authorized domains**, add your final production domain so Google Sign-In works outside the preview domain.
  2. Enable **Email/Password** in **Authentication → Sign-in method** if you want visitors to register with email/password in addition to Google Sign-In.
- **Security Rules**: Do **not** weaken `/firestore.rules`. Keep default deny-all, owner-scoped private user subcollections, and admin-only catalog/OTT/provider/settings mutations.
- **Free-Tier Quota Protection**:
  - Cross-visitor search-query logging and clickstream counters are intentionally disabled.
  - `recentlyViewed` Firestore writes are throttled per user and item within a 5-minute client window.
  - Demo data fallback works gracefully if Firestore is temporarily unreachable or empty.
- **Admin Access Note**: Review the bootstrapped admin email configured in `src/lib/firebase.ts` (`BOOTSTRAPPED_ADMIN_EMAIL`) and Firestore role assignments before handing off to stakeholders.

## 5. Pre-Deployment Verification Steps

1. Run `npm run lint` to confirm zero TypeScript errors.
2. Run `npm run build` and verify `dist/index.html`, `dist/_redirects`, `dist/robots.txt`, `dist/sitemap.xml`, and `dist/src/assets/images/` exist.
3. Smoke-test on the deployed URL:
   - Homepage, all 12 ComparePlan categories, Smart Search, OTT Hub, About, Contact, and an invalid route (404 page).
   - Sign in with Google, save a comparison, toggle a favourite and watchlist item, refresh, and confirm persistence.
   - Sign out and confirm private account data is cleared from the screen.
   - Sign in as an admin account to verify `/admin` catalog CRUD, CSV export/import, enquiries, and analytics charts.
4. No paid hosting, billing enablement, or third-party paid SEO/security tools are required.
