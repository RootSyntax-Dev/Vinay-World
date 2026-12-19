import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { FIREBASE_META } from '@/lib/firebase';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialLoadingState } from '@/components/EditorialStates';

/**
 * Phase 2 Auth Gate ONLY — protects /admin without building the Admin CMS (deferred to Phase 4).
 */
export function AdminAuthGate() {
  const { user, status, error, signInWithGoogle, signOutOwner, clearError } = useAuth();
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
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
        <div className="max-w-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--accent)]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Owner Verified</span>
          </div>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
            Access Confirmed
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Signed in as <span className="font-mono text-[var(--text)]">{user.email}</span>. Your UID is verified against the out-of-band <code className="font-mono text-xs">admins/{'{uid}'}</code> record. The Admin Studio CMS will be built in Phase 4.
          </p>
          <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)] text-xs font-mono">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Project ID</dt>
              <dd className="text-[var(--text)]">{FIREBASE_META.projectId}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Database ID</dt>
              <dd className="text-[var(--text)] truncate max-w-[300px]">
                {FIREBASE_META.firestoreDatabaseId}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Owner UID</dt>
              <dd className="text-[var(--text)] truncate max-w-[300px]">{user.uid}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <EditorialButton variant="secondary" size="sm" onClick={() => void signOutOwner()}>
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </EditorialButton>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return Home</span>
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
          <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">
            Owner Access Only
          </p>
          <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
            Vinay.World Admin
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Public registration is disabled. Sign in with the provisioned owner Google account to verify access. Visitors do not need to sign in to browse the site.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-[var(--border-strong)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-[var(--text)]"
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
          <span className="font-mono text-[var(--text-muted)]">Phase 2 Gate</span>
        </div>
      </div>
    </section>
  );
}
