import { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import {
  daysRemainingInTrash,
  deleteDeletionJob,
  fetchAllTrashedItems,
  formatAdminDate,
  listDeletionJobs,
  permanentlyDeleteRecord,
  restoreFromTrashAsDraft,
  retryDeletionJob,
} from '@/lib/adminRepository';
import { EditorialButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { AdminSectionHeader, ConfirmDialog, ToastBanner } from '../components/AdminPrimitives';
import type { AdminDeletionJobRecord, AdminTrashedItem } from '@/types/admin';

export function TrashView() {
  const { user } = useAuth();
  const [trashed, setTrashed] = useState<AdminTrashedItem[]>([]);
  const [jobs, setJobs] = useState<AdminDeletionJobRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [targetDelete, setTargetDelete] = useState<AdminTrashedItem | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [items, queue] = await Promise.all([fetchAllTrashedItems(), listDeletionJobs()]);
      setTrashed(items);
      setJobs(queue);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trash.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRestore = async (item: AdminTrashedItem) => {
    setBusy(true);
    try {
      await restoreFromTrashAsDraft(item.collection, item.id);
      setNotice({
        kind: 'success',
        message: `"${item.title}" restored as a private Draft. Publish explicitly when ready.`,
      });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Restore failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!user || !targetDelete) return;
    setBusy(true);
    try {
      const storagePaths = targetDelete.public_id
        ? [`cloudinary:${targetDelete.public_id}`]
        : targetDelete.storagePath
          ? [targetDelete.storagePath]
          : [];
      const res = await permanentlyDeleteRecord(
        user.uid,
        targetDelete.collection,
        targetDelete.id,
        storagePaths
      );
      setTargetDelete(null);
      setNotice({
        kind: 'success',
        message: res.queuedJob
          ? 'Record permanently deleted. Media cleanup queued for retry.'
          : 'Record and associated subcollections permanently deleted.',
      });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Permanent delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRetryJob = async (job: AdminDeletionJobRecord) => {
    setBusy(true);
    try {
      const status = await retryDeletionJob(job);
      setNotice({
        kind: status === 'completed' ? 'success' : 'error',
        message:
          status === 'completed'
            ? 'Queued storage cleanup completed.'
            : 'Cleanup still failing. Review Firebase Storage bucket status.',
      });
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Retry failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDismissJob = async (jobId: string) => {
    setBusy(true);
    try {
      await deleteDeletionJob(jobId);
      await load();
    } catch (err) {
      setNotice({ kind: 'error', message: err instanceof Error ? err.message : 'Dismiss failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <EditorialLoadingState label="Loading trash & recovery queue" rows={2} />;
  if (error) return <EditorialErrorState title="Unable to load Trash" description={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-10">
      <AdminSectionHeader
        eyebrow="Trash & Recovery"
        title="Soft-Deleted Archive"
        description="Deleted items stay hidden for a 30-day recovery window. Restored entries always return as Drafts, never immediately live."
        actions={
          <EditorialButton variant="secondary" size="sm" onClick={() => void load()}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </EditorialButton>
        }
      />

      <ToastBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Trashed Records */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-medium text-[var(--text)]">
          Items in Trash ({trashed.length})
        </h2>
        {trashed.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-8 text-sm text-[var(--text-secondary)]">
            Trash is empty. Soft-deleted content will appear here with a 30-day recovery timer.
          </div>
        ) : (
          <div className="overflow-x-auto subtle-scrollbar rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] font-mono text-[11px] text-[var(--text-muted)] bg-[var(--bg-subtle)]">
                  <th className="py-3 px-4 font-normal">Title</th>
                  <th className="py-3 px-4 font-normal">Section</th>
                  <th className="py-3 px-4 font-normal">Recovery Left</th>
                  <th className="py-3 px-4 font-normal text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-sm">
                {trashed.map((item) => {
                  const daysLeft = daysRemainingInTrash(item.trashedAtIso);
                  return (
                    <tr key={`${item.collection}-${item.id}`} className="hover:bg-[var(--surface)]/40 transition-colors">
                      <td className="py-4 px-4">
                        <p className="font-medium text-[var(--text)]">{item.title}</p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          Trashed {formatAdminDate(item.trashedAtIso)}
                        </p>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[var(--text-muted)] capitalize">
                        {item.collection}
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                        {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <EditorialButton
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleRestore(item)}
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Restore Draft</span>
                          </EditorialButton>
                          <EditorialButton
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => setTargetDelete(item)}
                            className="hover:!text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete Forever</span>
                          </EditorialButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cascading Media Deletion Queue */}
      <section className="space-y-4 border-t border-[var(--border)] pt-8">
        <h2 className="font-display text-2xl font-medium text-[var(--text)]">
          Cascading Media Deletion Queue ({jobs.length})
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Tracks orphaned public/private Storage objects scheduled for removal or retry after unpublishing or permanent deletion.
        </p>

        {jobs.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4">No deletion queue jobs recorded.</p>
        ) : (
          <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 overflow-hidden">
            {jobs.map((job) => (
              <div key={job.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] capitalize">
                    <span
                      className={
                        job.status === 'completed'
                          ? 'text-[var(--accent)]'
                          : job.status === 'failed'
                            ? 'text-red-400'
                            : 'text-[var(--text-secondary)]'
                      }
                    >
                      {job.status}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {job.entityType} / {job.entityId}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[var(--text-secondary)] truncate">
                    {job.storagePaths.join(', ') || 'No storage paths'}
                  </p>
                  {job.lastError && (
                    <p className="text-xs text-red-400">{job.lastError}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {job.status !== 'completed' && (
                    <EditorialButton
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleRetryJob(job)}
                    >
                      Retry Cleanup
                    </EditorialButton>
                  )}
                  <EditorialButton
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void handleDismissJob(job.id)}
                  >
                    Dismiss
                  </EditorialButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(targetDelete)}
        title="Permanently delete this item?"
        description="This cannot be undone. The Firestore record, nested subcollections, and associated Storage files (or a retry queue entry) will be permanently removed."
        confirmLabel="Delete permanently"
        variant="danger"
        busy={busy}
        onCancel={() => setTargetDelete(null)}
        onConfirm={() => void handlePermanentDelete()}
        preview={
          targetDelete ? (
            <p className="font-mono text-xs text-[var(--text-secondary)]">
              {targetDelete.collection}/{targetDelete.id} — {targetDelete.title}
            </p>
          ) : null
        }
      />
    </div>
  );
}
