import { useEffect, useState } from 'react';
import { Download, FileJson, FileText, Image as ImageIcon } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  exportFullJsonArchive,
  exportMarkdownBundle,
  exportMediaManifest,
} from '@/lib/adminExport';
import { formatAdminDate, getSiteConfigPrivate } from '@/lib/adminRepository';
import { FIREBASE_META } from '@/lib/firebase';
import { EditorialButton } from '@/components/EditorialButton';
import { AdminSectionHeader, ToastBanner } from '../components/AdminPrimitives';

export function ExportBackupView() {
  const { user } = useAuth();
  const [lastExportIso, setLastExportIso] = useState<string | undefined>(undefined);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const loadMeta = async () => {
    const priv = await getSiteConfigPrivate().catch(() => null);
    setLastExportIso(priv?.lastExportAtIso);
  };

  useEffect(() => {
    void loadMeta();
  }, []);

  const runExport = async (key: 'json' | 'md' | 'manifest') => {
    if (!user) return;
    setBusyKey(key);
    setNotice(null);
    try {
      if (key === 'json') {
        const res = await exportFullJsonArchive(user.uid);
        setNotice({
          kind: 'success',
          message: `Downloaded JSON archive (${res.counts.journal} journal, ${res.counts.travels} travels, ${res.counts.media} media).`,
        });
      } else if (key === 'md') {
        const count = await exportMarkdownBundle(user.uid);
        setNotice({
          kind: 'success',
          message: `Downloaded Markdown writing export (${count} entries).`,
        });
      } else {
        const count = await exportMediaManifest(user.uid);
        setNotice({
          kind: 'success',
          message: `Downloaded SHA-256 media manifest (${count} assets).`,
        });
      }
      await loadMeta();
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Export failed.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Export & Backup"
        title="Archive Portability"
        description={`Export your full Vinay.World database anytime in open formats. Last recorded export: ${formatAdminDate(lastExportIso)}.`}
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 flex flex-col justify-between space-y-6 hover:border-[var(--border-strong)] transition-colors">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center">
              <FileJson className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)]">
              Full JSON Archive
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Exports site settings, About chapters, posts, journal entries, travel chapters + blocks, culture log, collections + items, media metadata, socials, and deletion queue.
            </p>
          </div>
          <EditorialButton
            size="sm"
            disabled={busyKey !== null}
            onClick={() => void runExport('json')}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busyKey === 'json' ? 'Exporting...' : 'Download JSON'}</span>
          </EditorialButton>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 flex flex-col justify-between space-y-6 hover:border-[var(--border-strong)] transition-colors">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center">
              <FileText className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)]">
              Markdown Writing Bundle
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Plain-text Markdown export of all About chapters, featured stories, journal entries, and travel chapter prose blocks for archival reading.
            </p>
          </div>
          <EditorialButton
            variant="secondary"
            size="sm"
            disabled={busyKey !== null}
            onClick={() => void runExport('md')}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busyKey === 'md' ? 'Exporting...' : 'Download Markdown'}</span>
          </EditorialButton>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-6 flex flex-col justify-between space-y-6 hover:border-[var(--border-strong)] transition-colors">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center">
              <ImageIcon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
            </div>
            <h2 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)]">
              Media Manifest (SHA-256)
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Lists every asset’s vault path, MIME type, byte size, GPS verification flag, and SHA-256 checksum. Private items never expose public URLs.
            </p>
          </div>
          <EditorialButton
            variant="secondary"
            size="sm"
            disabled={busyKey !== null}
            onClick={() => void runExport('manifest')}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{busyKey === 'manifest' ? 'Exporting...' : 'Download Manifest'}</span>
          </EditorialButton>
        </div>
      </div>

      {/* Backup & Recovery Guidance */}
      <section className="border-t border-[var(--border)] pt-8 space-y-6 max-w-3xl">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-medium text-[var(--text)]">
            Media Backup & Recovery Guidance
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Browser exports cover Firestore documents and checksums, not raw binary photos or videos. Mirror your Firebase Storage bucket offline using the Google Cloud CLI:
          </p>
        </div>

        <pre className="rounded-xl p-4 overflow-x-auto subtle-scrollbar bg-[var(--bg-subtle)]/70 border border-[var(--border)] font-mono text-xs leading-relaxed text-[var(--text)]">
{`# Back up private owner originals and published copies
gcloud storage cp -r gs://${FIREBASE_META.storageBucket}/private/${user?.uid ?? '<owner-uid>'} ./backup/private
gcloud storage cp -r gs://${FIREBASE_META.storageBucket}/public ./backup/public

# Verify local checksums against the downloaded Media Manifest`}
        </pre>

        <div className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          <p>
            <strong className="text-[var(--text)]">Recovery checklist:</strong> Restore deleted items within 30 days from Trash (they always return as private Drafts). If recreating the project from scratch, keep an encrypted offline copy of the JSON archive, raw Storage backup, and your out-of-band <code className="font-mono text-xs">admins/{'{uid}'}</code> bootstrap procedure documented in <code className="font-mono text-xs">docs/FIREBASE_SETUP.md</code>.
          </p>
        </div>
      </section>
    </div>
  );
}
