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
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 sm:py-28">
        <div className="max-w-lg mx-auto rounded-2xl border border-red-500/30 bg-[var(--bg-subtle)] p-8 sm:p-10 space-y-6">
          <div className="w-11 h-11 rounded-xl border border-red-500/25 bg-red-500/10 flex items-center justify-center text-red-500 dark:text-red-400">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-[11px] tracking-[0.06em] text-red-500 dark:text-red-400">
              Unauthorized Access
            </p>
            <h1 className="font-display text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
              Owner access required
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {error ??
                'This Google account does not have owner permission for Vinay.World. The session has been signed out automatically.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--border)]">
            <EditorialButton onClick={() => void handleSignIn()} disabled={signingIn} size="sm">
              {signingIn ? 'Opening Google Sign-In...' : 'Try another account'}
            </EditorialButton>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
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
    <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20 sm:py-28">
      <div className="max-w-md mx-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-8 sm:p-10 space-y-6">
        <div className="space-y-2.5">
          <p className="font-mono text-[11px] tracking-[0.06em] text-[var(--accent)]">
            Private Studio
          </p>
          <h1 className="font-display text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
            Vinay.World Admin
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Owner-only workspace protected by Firebase Authentication and Firestore Security Rules. Public registration is disabled.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-xs leading-relaxed text-red-600 dark:text-red-200"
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

        <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to public site</span>
          </Link>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">Single-owner</span>
        </div>
      </div>
    </section>
  );
}
