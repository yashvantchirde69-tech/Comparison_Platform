import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Injects hero preload after Vite asset rewriting so the preloaded URL matches
      // the runtime "/src/assets/images/..." path verbatim (avoids double download in prod).
      {
        name: 'hero-image-preload',
        transformIndexHtml: {
          order: 'post',
          handler() {
            return [
              {
                tag: 'link',
                attrs: {
                  rel: 'preload',
                  as: 'image',
                  type: 'image/avif',
                  imagesrcset:
                    '/src/assets/images/hero_myplatform_showcase_1797831095543-720w.avif 720w, /src/assets/images/hero_myplatform_showcase_1797831095543.avif 1440w',
                  imagesizes: '(max-width: 1023px) 96vw, 50vw',
                  fetchpriority: 'high',
                },
                injectTo: 'head',
              },
            ];
          },
        },
      },
    ],
    build: {
      minify: true,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/node_modules/')) {
              if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalized)) {
                return 'react-vendor';
              }
              if (normalized.includes('/firebase/') || normalized.includes('/@firebase/')) {
                return 'firebase-vendor';
              }
              if (normalized.includes('/lucide-react/')) {
                return 'icons-vendor';
              }
              if (normalized.includes('/zod/')) {
                return 'zod-vendor';
              }
              return undefined;
            }
            if (
              normalized.includes('/src/data/demoSupplement') ||
              normalized.includes('/src/data/extendedDemo') ||
              normalized.includes('/src/data/listingImageMap')
            ) {
              return 'demo-catalog-data';
            }
            return undefined;
          },
        },
      },
    },
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
