import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './ThemeContext';
import { AuthProvider } from './AuthContext';
import { ErrorBoundary } from './ErrorBoundary';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { HomePage } from '@/features/home/HomePage';
import { AboutPage } from '@/features/about/AboutPage';
import { VisualsPage } from '@/features/visuals/VisualsPage';
import { TravelsPage } from '@/features/travels/TravelsPage';
import { TravelDetailPage } from '@/features/travels/TravelDetailPage';
import { CulturePage } from '@/features/culture/CulturePage';
import { JournalPage } from '@/features/journal/JournalPage';
import { JournalDetailPage } from '@/features/journal/JournalDetailPage';
import { CollectionsPage } from '@/features/collections/CollectionsPage';
import { CollectionDetailPage } from '@/features/collections/CollectionDetailPage';
import { SocialsPage } from '@/features/socials/SocialsPage';
import { AdminAuthGate } from '@/features/admin/AdminAuthGate';
import { NotFoundPage } from '@/features/sections/NotFoundPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            <BrowserRouter>
              <ScrollToTop />
              <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
                <SiteHeader />
                <main className="flex-1 w-full">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/visuals" element={<VisualsPage />} />
                    <Route path="/travels" element={<TravelsPage />} />
                    <Route path="/travels/:slug" element={<TravelDetailPage />} />
                    <Route path="/culture" element={<CulturePage />} />
                    <Route path="/journal" element={<JournalPage />} />
                    <Route path="/journal/:slug" element={<JournalDetailPage />} />
                    <Route path="/collections" element={<CollectionsPage />} />
                    <Route path="/collections/:slug" element={<CollectionDetailPage />} />
                    <Route path="/socials" element={<SocialsPage />} />
                    <Route path="/admin/*" element={<AdminAuthGate />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </main>
                <SiteFooter />
              </div>
            </BrowserRouter>
          </MotionConfig>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
