import { useEffect, useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  getSiteConfigPrivate,
  getSiteConfigPublic,
  listMediaAssets,
  saveSiteConfigPrivate,
  saveSiteConfigPublic,
} from '@/lib/adminRepository';
import { verifyPublicUrlRevoked } from '@/lib/mediaStorageAdapter';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  ADMIN_INPUT_CLASS,
  AdminSectionHeader,
  ToastBanner,
  VisibilityLabel,
} from '../components/AdminPrimitives';
import type { AdminMediaRecord, AdminSiteConfigPublic } from '@/types/admin';

export function PrivacyView() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [privExists, setPrivExists] = useState(false);
  const [stripDefault, setStripDefault] = useState(true);
  const [requireServerVerify, setRequireServerVerify] = useState(true);
  const [pubConfig, setPubConfig] = useState<AdminSiteConfigPublic | null>(null);
  const [media, setMedia] = useState<AdminMediaRecord[]>([]);
  const [revokeUrlInput, setRevokeUrlInput] = useState('');
  const [revokeResult, setRevokeResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [priv, pub, assets] = await Promise.all([
        getSiteConfigPrivate(),
        getSiteConfigPublic(),
        listMediaAssets(),
      ]);
      if (priv) {
        setPrivExists(true);
        setStripDefault(priv.stripExifGpsDefault);
        setRequireServerVerify(priv.requireServerExifVerify);
      }
      setPubConfig(pub);
      setMedia(assets.filter((m) => m.status === 'active'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load privacy controls.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveDefaults = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await saveSiteConfigPrivate(
        user.uid,
        {
          stripExifGpsDefault: stripDefault,
          requireServerExifVerify: requireServerVerify,
        },
        privExists
      );
      setPrivExists(true);
      setNotice({ kind: 'success', message: 'Privacy defaults saved to siteConfig/private.' });
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleLocationVisibility = async () => {
    if (!user || !pubConfig) return;
    const nextVisible = !pubConfig.currently.location.visible;
    if (nextVisible && pubConfig.currently.location.precision === 'hidden') {
      setNotice({
        kind: 'error',
        message: 'Choose a coarse precision level under Homepage & Currently before enabling visibility.',
      });
      return;
    }
    setBusy(true);
    try {
      await saveSiteConfigPublic(
        user.uid,
        {
          siteTitle: pubConfig.siteTitle,
          tagline: pubConfig.tagline,
          defaultTheme: pubConfig.defaultTheme,
          featuredRefs: pubConfig.featuredRefs,
          currently: {
            ...pubConfig.currently,
            location: {
              ...pubConfig.currently.location,
              visible: nextVisible,
            },
          },
        },
        true
      );
      setNotice({
        kind: 'success',
        message: nextVisible ? 'Coarse location enabled publicly.' : 'Location hidden from public.',
      });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Toggle failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyRevocation = async () => {
    if (!revokeUrlInput.trim()) return;
    setBusy(true);
    const res = await verifyPublicUrlRevoked(revokeUrlInput.trim());
    setBusy(false);
    if (res.revoked) {
      setRevokeResult(`Confirmed revoked (HTTP ${res.status ?? 'denied'}).`);
    } else if (res.status === 200) {
      setRevokeResult('Warning: URL still responded HTTP 200. Confirm deletion in Firebase Storage.');
    } else {
      setRevokeResult('Unable to verify URL from browser (CORS or network restriction).');
    }
  };

  if (loading) return <EditorialLoadingState label="Loading privacy center" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load privacy" description={error} onRetry={() => void load()} />;

  const publicMedia = media.filter((m) => m.storageBucketArea === 'public');
  const privateMedia = media.filter((m) => m.storageBucketArea === 'private');

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Privacy & Access"
        title="Independent Privacy Controls"
        description="Review your private media vault, EXIF GPS verification defaults, coarse location visibility, and public URL revocations."
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-5">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--accent)]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Media Verification Defaults</span>
          </div>
          <label className="flex items-start gap-3 text-sm text-[var(--text)] cursor-pointer">
            <input
              type="checkbox"
              checked={stripDefault}
              onChange={(e) => setStripDefault(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 mt-0.5"
            />
            <span>
              Strip EXIF GPS client-side by default on upload
              <span className="block text-xs text-[var(--text-secondary)]">
                Re-encodes JPEG/PNG/WebP through a clean canvas before entering the private vault.
              </span>
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm text-[var(--text)] cursor-pointer">
            <input
              type="checkbox"
              checked={requireServerVerify}
              onChange={(e) => setRequireServerVerify(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4 mt-0.5"
            />
            <span>
              Require server-side binary GPS verification before publish
              <span className="block text-xs text-[var(--text-secondary)]">
                Rules also enforce this invariant server-side for all published images.
              </span>
            </span>
          </label>
          <EditorialButton size="sm" disabled={busy} onClick={() => void handleSaveDefaults()}>
            Save Privacy Defaults
          </EditorialButton>
        </section>

        <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-5">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--accent)]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Currently Location Exposure</span>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Public Status</dt>
              <dd className="font-mono text-xs text-[var(--text)] uppercase">
                {pubConfig?.currently.location.visible ? 'Visible (coarse)' : 'Hidden'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Precision</dt>
              <dd className="font-mono text-xs text-[var(--text)] uppercase">
                {pubConfig?.currently.location.precision ?? 'hidden'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--text-muted)]">Label</dt>
              <dd className="text-[var(--text)]">
                {pubConfig?.currently.location.label || 'None set'}
              </dd>
            </div>
          </dl>
          <EditorialButton
            variant="secondary"
            size="sm"
            disabled={busy || !pubConfig}
            onClick={() => void handleToggleLocationVisibility()}
          >
            {pubConfig?.currently.location.visible ? 'Hide Location Immediately' : 'Enable Coarse Location'}
          </EditorialButton>
        </section>
      </div>

      {/* Media audit */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-[var(--text)]">
          Vault Audit ({privateMedia.length} private · {publicMedia.length} public)
        </h2>
        <div className="overflow-x-auto subtle-scrollbar rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)] bg-[var(--bg-subtle)]">
                <th className="py-3 px-4 font-normal">Title</th>
                <th className="py-3 px-4 font-normal">Area</th>
                <th className="py-3 px-4 font-normal">Visibility</th>
                <th className="py-3 px-4 font-normal">GPS Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-sm">
              {media.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 px-4 text-xs text-[var(--text-muted)]">
                    No media assets recorded yet.
                  </td>
                </tr>
              ) : (
                media.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--surface)]/40 transition-colors">
                    <td className="py-3 px-4 text-[var(--text)]">{m.title}</td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--text-secondary)] capitalize">
                      {m.storageBucketArea}
                    </td>
                    <td className="py-3 px-4">
                      <VisibilityLabel visibility={m.visibility} />
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--text-secondary)]">
                      {m.mediaType === 'video' ? 'N/A (video)' : m.exifGpsVerified ? 'Verified free' : 'Not verified'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Old public URL revocation checker */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 space-y-4">
        <h3 className="font-display text-xl font-medium text-[var(--text)]">
          Verify Revoked Public URL
        </h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={revokeUrlInput}
            onChange={(e) => setRevokeUrlInput(e.target.value)}
            placeholder="https://firebasestorage.googleapis.com/..."
            className={`${ADMIN_INPUT_CLASS} flex-1 font-mono text-xs`}
          />
          <EditorialButton variant="secondary" size="sm" disabled={busy} onClick={() => void handleVerifyRevocation()}>
            Check Status
          </EditorialButton>
        </div>
        {revokeResult && (
          <p className="font-mono text-xs text-[var(--text-secondary)]">{revokeResult}</p>
        )}
      </section>
    </div>
  );
}
