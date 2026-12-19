import { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialLoadingState } from '@/components/EditorialStates';
import { AdminLayout } from './components/AdminLayout';
import { AdminOverview } from './views/AdminOverview';
import { SiteConfigView } from './views/SiteConfigView';
import { PostsAdminView } from './views/PostsAdminView';
import { AboutAdminView } from './views/AboutAdminView';
import { JournalAdminView } from './views/JournalAdminView';
import { TravelsAdminView } from './views/TravelsAdminView';
import { CultureAdminView } from './views/CultureAdminView';
import { CollectionsAdminView } from './views/CollectionsAdminView';
import { TimelineAdminView } from './views/TimelineAdminView';
import { SocialsAdminView } from './views/SocialsAdminView';
import { MediaLibraryView } from './views/MediaLibraryView';
import { PrivacyView } from './views/PrivacyView';
import { TrashView } from './views/TrashView';
import { ExportBackupView } from './views/ExportBackupView';

/**
 * Owner-only authentication gate protecting the entire /admin studio.
 * Security is enforced server-side by Firestore Rules and Storage Rules (admins/{uid}),
 * never solely by this client route guard.
 */
export function AdminAuthGate() {
  const { user, status, error, signInWithGoogle, clearError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    clearError();
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  if (status === 'loading') {
    return <EditorialLoadingState label="Verifying owner session" rows={2} />;
  }

  if (status === 'authorized_owner' && user) {
    return (
      <AdminLayout>
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="site" element={<SiteConfigView />} />
          <Route path="posts" element={<PostsAdminView />} />
          <Route path="about" element={<AboutAdminView />} />
          <Route path="journal" element={<JournalAdminView />} />
          <Route path="travels" element={<TravelsAdminView />} />
          <Route path="culture" element={<CultureAdminView />} />
          <Route path="collections" element={<CollectionsAdminView />} />
          <Route path="timeline" element={<TimelineAdminView />} />
          <Route path="media" element={<MediaLibraryView />} />
          <Route path="socials" element={<SocialsAdminView />} />
          <Route path="privacy" element={<PrivacyView />} />
          <Route path="trash" element={<TrashView />} />
          <Route path="export" element={<ExportBackupView />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminLayout>
    );
  }

  // Dedicated Unauthorized Access page when a non-owner Google account signs in.
  if (status === 'unauthorized') {
    return (
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-24">
        <div className="max-w-lg mx-auto border border-red-500/40 bg-[var(--bg-subtle)] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] uppercase text-red-400">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            <span>Unauthorized Access</span>
          </div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
            Owner access required
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {error ??
              'This Google account does not have owner permission for Vinay.World. The session has been signed out automatically.'}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[var(--border)]">
            <EditorialButton onClick={() => void handleSignIn()} disabled={signingIn} size="sm">
              {signingIn ? 'Opening Google Sign-In...' : 'Try another account'}
            </EditorialButton>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to public site</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-24">
      <div className="max-w-md mx-auto border border-[var(--border)] bg-[var(--bg-subtle)] p-8 sm:p-10 space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-[11px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
            Private Admin Studio
          </p>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
            Vinay.World Admin
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Owner-only workspace protected by Firebase Authentication and Firestore Security Rules. Public registration is disabled.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-red-500/40 bg-red-950/20 p-4 text-xs leading-relaxed text-red-200"
          >
            {error}
          </div>
        )}

        <EditorialButton
          onClick={() => void handleSignIn()}
          disabled={signingIn}
          className="w-full"
        >
          {signingIn ? 'Opening Google Sign-In...' : 'Sign in with Google'}
        </EditorialButton>

        <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to public site</span>
          </Link>
          <span className="font-mono text-[var(--text-muted)]">Single-owner</span>
        </div>
      </div>
    </section>
  );
}
