import React, { Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CompareBar } from './components/CompareBar';
import { AuthModal } from './components/AuthModal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { OttDetailModal } from './components/OttDetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';
import { BackToTopButton } from './components/MotionPrimitives';
import { BrandedLoader } from './components/BrandedLoader';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';

const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const EntertainmentPage = lazy(() =>
  import('./pages/EntertainmentPage').then((m) => ({ default: m.EntertainmentPage }))
);
const SearchPage = lazy(() =>
  import('./pages/SearchPage').then((m) => ({ default: m.SearchPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);

const AppShell: React.FC = () => {
  const { page, toast } = usePlatform();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#2563EB] focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <div key={page} className="animate-page-in">
          <Suspense fallback={<BrandedLoader mode="page" />}>
            {page === 'home' && <HomePage />}
            {page === 'compare' && <ComparePage />}
            {page === 'entertainment' && <EntertainmentPage />}
            {page === 'search' && <SearchPage />}
            {page === 'about' && <AboutPage />}
            {page === 'contact' && <ContactPage />}
            {page === 'privacy' && <PrivacyPolicyPage />}
            {page === 'terms' && <TermsPage />}
            {page === 'account' && <AccountPage />}
            {page === 'admin' && <AdminDashboard />}
            {page === 'not-found' && <NotFoundPage />}
          </Suspense>
        </div>
      </main>
      <Footer />

      <CompareBar />
      <BackToTopButton />
      <AuthModal />
      <ItemDetailModal />
      <OttDetailModal />
      <VideoPlayerModal />

      {toast && (
        <div
          key={toast}
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-[70] bg-[#172554] dark:bg-slate-800 border border-white/10 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-xl max-w-xs animate-toast-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <PlatformProvider>
            <AppShell />
          </PlatformProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
