import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialPrimitives';
import { EditorialButton } from '@/components/EditorialButton';
import type { AdminMediaRecord, Visibility } from '@/types/admin';

export const ADMIN_INPUT_CLASS =
  'w-full bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors';

export const ADMIN_TEXTAREA_CLASS = `${ADMIN_INPUT_CLASS} leading-relaxed resize-y`;

export const ADMIN_SELECT_CLASS = `${ADMIN_INPUT_CLASS} cursor-pointer`;

export function VisibilityLabel({
  visibility,
  trashed = false,
}: {
  visibility: Visibility | 'visible' | 'hidden';
  trashed?: boolean;
}) {
  if (trashed) {
    return (
      <span className="font-mono text-[10px] tracking-[0.06em] uppercase text-red-400">
        Trashed
      </span>
    );
  }
  const styles: Record<string, string> = {
    published: 'text-[var(--accent)]',
    visible: 'text-[var(--accent)]',
    draft: 'text-[var(--text-secondary)]',
    private: 'text-[var(--text-muted)]',
    hidden: 'text-[var(--text-muted)]',
  };
  return (
    <span className={`font-mono text-[10px] tracking-[0.06em] uppercase ${styles[visibility] ?? 'text-[var(--text-muted)]'}`}>
      {visibility}
    </span>
  );
}

export function UnsavedIndicator({ dirty }: { dirty: boolean }) {
  if (!dirty) return null;
  return (
    <span className="font-mono text-[11px] tracking-[0.04em] text-[var(--accent)]">
      Unsaved changes
    </span>
  );
}

export function AdminSectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
      <div className="space-y-1.5 max-w-2xl">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)] uppercase">
          {eyebrow}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
          {title}
        </h1>
        {description && (
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );
}

export function AdminField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between gap-2 font-mono text-[11px] tracking-[0.04em] text-[var(--text-secondary)]">
        <span>{label}</span>
        {hint && <span className="text-[var(--text-muted)] font-normal">{hint}</span>}
      </span>
      {children}
      {error && <span className="block text-xs text-red-400">{error}</span>}
    </label>
  );
}

export function ToastBanner({
  notice,
  onDismiss,
}: {
  notice: { kind: 'success' | 'error'; message: string } | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(onDismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [notice, onDismiss]);

  return (
    <div
      className="fixed bottom-5 right-5 z-50 w-[min(92vw,380px)] pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            role={notice.kind === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className={`pointer-events-auto flex items-start justify-between gap-3 border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
              notice.kind === 'error'
                ? 'border-red-500/40 bg-red-950/85 text-red-100'
                : 'border-black/15 dark:border-white/15 bg-[var(--bg-subtle)]/95 text-[var(--text)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {notice.kind === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent)]" aria-hidden="true" />
              )}
              <span className="leading-snug break-words">{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer shrink-0 p-0.5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Custom accessible confirmation dialog — replaces window.confirm / window.alert entirely.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  busy = false,
  preview,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  busy?: boolean;
  preview?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => {
            if (!busy) onCancel();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-2">
              <h2
                id="confirm-dialog-title"
                className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)]"
              >
                {title}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
            </div>

            {preview && (
              <div className="border border-[var(--border)] bg-[var(--bg)] p-4 max-h-64 overflow-y-auto">
                {preview}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[var(--border)]">
              <EditorialButton variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
                {cancelLabel}
              </EditorialButton>
              <EditorialButton
                size="sm"
                disabled={busy}
                onClick={onConfirm}
                className={
                  variant === 'danger'
                    ? '!bg-red-600 !text-white hover:!bg-red-500'
                    : ''
                }
              >
                {busy ? 'Working...' : confirmLabel}
              </EditorialButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Selects a published, active media record as a cover image for public posts/travels/journal/collections.
 */
export function PublishedCoverPicker({
  media,
  mediaId,
  publicUrl,
  onChange,
}: {
  media: AdminMediaRecord[];
  mediaId: string | null;
  publicUrl: string | null;
  onChange: (nextMediaId: string | null, nextPublicUrl: string | null) => void;
}) {
  const publishedImages = media.filter(
    (m) =>
      m.status === 'active' &&
      m.visibility === 'published' &&
      m.mediaType === 'image' &&
      Boolean(m.publicUrl)
  );

  return (
    <div className="space-y-2">
      <AdminField label="Cover Media" hint="Published images only">
        <select
          value={mediaId ?? ''}
          onChange={(e) => {
            const selected = publishedImages.find((m) => m.id === e.target.value);
            if (selected) {
              onChange(selected.id, selected.publicUrl);
            } else {
              onChange(null, null);
            }
          }}
          className={ADMIN_SELECT_CLASS}
        >
          <option value="">No cover image</option>
          {publishedImages.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title} ({m.series})
            </option>
          ))}
        </select>
      </AdminField>
      {publicUrl && (
        <div className="aspect-[16/9] max-w-xs overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
          <img
            src={publicUrl}
            alt="Selected cover preview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

export function ScheduleReadyNotice() {
  return (
    <p className="font-mono text-[10px] leading-relaxed text-[var(--text-muted)] border-t border-[var(--border)] pt-3">
      Publishing states: Draft (default, private to you), Private (hidden archive), Published (live publicly). Automated scheduled publishing is reserved for a future trusted server worker.
    </p>
  );
}
