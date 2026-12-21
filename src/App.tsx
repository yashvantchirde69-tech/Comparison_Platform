import React from 'react';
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
import { HomePage } from './pages/HomePage';
import { ComparePage } from './pages/ComparePage';
import { EntertainmentPage } from './pages/EntertainmentPage';
import { SearchPage } from './pages/SearchPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboard } from './pages/AdminDashboard';

const AppShell: React.FC = () => {
  const { page, toast } = usePlatform();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors duration-200">
      <Header />
      <main className="flex-1">
        <div key={page} className="animate-page-in">
          {page === 'home' && <HomePage />}
          {page === 'compare' && <ComparePage />}
          {page === 'entertainment' && <EntertainmentPage />}
          {page === 'search' && <SearchPage />}
          {page === 'about' && <AboutPage />}
          {page === 'contact' && <ContactPage />}
          {page === 'account' && <AccountPage />}
          {page === 'admin' && <AdminDashboard />}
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
          role="status"
          className="fixed top-20 right-4 z-[70] bg-[#172554] dark:bg-slate-800 border border-white/10 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg max-w-xs animate-fade-up"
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
