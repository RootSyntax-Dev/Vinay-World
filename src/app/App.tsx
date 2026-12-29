import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './ThemeContext';
import { AuthProvider } from './AuthContext';
import { ErrorBoundary } from './ErrorBoundary';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CommandPalette } from '@/components/CommandPalette';
import { RouteSeoManager } from '@/components/RouteSeoManager';
import { EditorialLoadingState } from '@/components/EditorialStates';
import { ReturnToAdminButton } from '@/components/ReturnToAdminButton';
import { HomePage } from '@/features/home/HomePage';

// Route-level code splitting so visitors only download the code for pages they open.
const AboutPage = lazy(() =>
  import('@/features/about/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const StoryDetailPage = lazy(() =>
  import('@/features/stories/StoryDetailPage').then((m) => ({ default: m.StoryDetailPage }))
);
const VisualsPage = lazy(() =>
  import('@/features/visuals/VisualsPage').then((m) => ({ default: m.VisualsPage }))
);
const TravelsPage = lazy(() =>
  import('@/features/travels/TravelsPage').then((m) => ({ default: m.TravelsPage }))
);
const TravelDetailPage = lazy(() =>
  import('@/features/travels/TravelDetailPage').then((m) => ({ default: m.TravelDetailPage }))
);
const CulturePage = lazy(() =>
  import('@/features/culture/CulturePage').then((m) => ({ default: m.CulturePage }))
);
const JournalPage = lazy(() =>
  import('@/features/journal/JournalPage').then((m) => ({ default: m.JournalPage }))
);
const JournalDetailPage = lazy(() =>
  import('@/features/journal/JournalDetailPage').then((m) => ({ default: m.JournalDetailPage }))
);
const CollectionsPage = lazy(() =>
  import('@/features/collections/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);
const CollectionDetailPage = lazy(() =>
  import('@/features/collections/CollectionDetailPage').then((m) => ({
    default: m.CollectionDetailPage,
  }))
);
const TimelinePage = lazy(() =>
  import('@/features/timeline/TimelinePage').then((m) => ({ default: m.TimelinePage }))
);
const SocialsPage = lazy(() =>
  import('@/features/socials/SocialsPage').then((m) => ({ default: m.SocialsPage }))
);
const AdminAuthGate = lazy(() =>
  import('@/features/admin/AdminAuthGate').then((m) => ({ default: m.AdminAuthGate }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/features/legal/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsOfUsePage = lazy(() =>
  import('@/features/legal/TermsOfUsePage').then((m) => ({ default: m.TermsOfUsePage }))
);
const NotFoundPage = lazy(() =>
  import('@/features/sections/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--text)] focus:text-[var(--bg)] focus:text-xs focus:font-medium"
      >
        Skip to main content
      </a>
      {!isAdmin && <SiteHeader onOpenSearch={() => setPaletteOpen(true)} />}
      <main id="main-content" tabIndex={-1} className="flex-1 w-full outline-none">
        <div key={isAdmin ? '/admin' : pathname} className="animate-fade-up">
          <Suspense fallback={<EditorialLoadingState label="Loading page" rows={2} />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/stories/:slug" element={<StoryDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/visuals" element={<VisualsPage />} />
              <Route path="/travels" element={<TravelsPage />} />
              <Route path="/travels/:slug" element={<TravelDetailPage />} />
              <Route path="/culture" element={<CulturePage />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/journal/:slug" element={<JournalDetailPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/collections/:slug" element={<CollectionDetailPage />} />
              <Route path="/socials" element={<SocialsPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsOfUsePage />} />
              <Route path="/admin/*" element={<AdminAuthGate />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </div>
      </main>
      {!isAdmin && <SiteFooter />}
      <ReturnToAdminButton />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            <BrowserRouter>
              <ScrollToTop />
              <RouteSeoManager />
              <AppShell />
            </BrowserRouter>
          </MotionConfig>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
