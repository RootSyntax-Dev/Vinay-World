import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { EDITORIAL_EASE } from '@/components/EditorialPrimitives';
import { EditorialButton } from '@/components/EditorialButton';
import { CoverMediaPicker } from './CoverMediaPicker';
import type { AdminMediaRecord, Visibility } from '@/types/admin';

export const ADMIN_INPUT_CLASS =
  'w-full rounded-lg bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-strong)] focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 transition-all';

export const ADMIN_TEXTAREA_CLASS = `${ADMIN_INPUT_CLASS} leading-relaxed resize-y`;

export const ADMIN_SELECT_CLASS = `${ADMIN_INPUT_CLASS} cursor-pointer`;

export const ADMIN_PANEL_CLASS =
  'rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70';

export const ADMIN_VIEW_LIVE_CLASS =
  'inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0';

export function AdminBackToListButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer mb-1"
    >
      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function scrollAdminPanelToTop() {
  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function VisibilityLabel({
  visibility,
  trashed = false,
}: {
  visibility: Visibility | 'visible' | 'hidden';
  trashed?: boolean;
}) {
  if (trashed) {
    return (
      <span className="font-mono text-[11px] font-medium text-red-500 dark:text-red-400">
        Trashed
      </span>
    );
  }
  const labels: Record<string, string> = {
    published: 'Published',
    visible: 'Visible',
    draft: 'Draft',
    private: 'Private',
    hidden: 'Hidden',
  };
  const styles: Record<string, string> = {
    published: 'text-[var(--accent)] font-medium',
    visible: 'text-[var(--accent)] font-medium',
    draft: 'text-[var(--text-secondary)]',
    private: 'text-[var(--text-muted)]',
    hidden: 'text-[var(--text-muted)]',
  };
  return (
    <span className={`font-mono text-[11px] ${styles[visibility] ?? 'text-[var(--text-muted)]'}`}>
      {labels[visibility] ?? visibility}
    </span>
  );
}

export function UnsavedIndicator({
  dirty,
  saving = false,
}: {
  dirty: boolean;
  saving?: boolean;
}) {
  if (saving) {
    return (
      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
        Saving…
      </span>
    );
  }
  if (dirty) {
    return (
      <span className="font-mono text-[11px] text-[var(--accent)]">
        Unsaved · ⌘S
      </span>
    );
  }
  return (
    <span className="font-mono text-[11px] text-[var(--text-muted)]">
      Saved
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
        <p className="font-mono text-[11px] tracking-[0.06em] text-[var(--accent)]">
          {eyebrow}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
          {title}
        </h1>
        {description && (
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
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
      <span className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <span>{label}</span>
        {hint && <span className="font-mono text-[10px] text-[var(--text-muted)] font-normal">{hint}</span>}
      </span>
      {children}
      {error && <span className="block text-xs text-red-500 dark:text-red-400">{error}</span>}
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
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
              notice.kind === 'error'
                ? 'border-red-500/35 bg-red-950/90 text-red-100'
                : 'border-[var(--border-strong)] bg-[var(--bg)]/95 text-[var(--text)]'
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
              className="rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] cursor-pointer shrink-0 p-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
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
          className="fixed inset-0 z-50 flex items-center justify-center glass-backdrop p-4"
          onClick={() => {
            if (!busy) onCancel();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto subtle-scrollbar rounded-2xl border glass-popup p-6 sm:p-7 space-y-5"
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
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 max-h-64 overflow-y-auto subtle-scrollbar">
                {preview}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[var(--border)]">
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
  onMediaUploaded,
  defaultSeries,
  label,
  hint,
  emptyLabel,
  noneOptionTitle,
  noneOptionDescription,
  showPreview = true,
}: {
  media: AdminMediaRecord[];
  mediaId: string | null;
  publicUrl: string | null;
  onChange: (nextMediaId: string | null, nextPublicUrl: string | null) => void;
  onMediaUploaded?: (record: AdminMediaRecord) => void;
  defaultSeries?: string;
  label?: string;
  hint?: string;
  emptyLabel?: string;
  noneOptionTitle?: string;
  noneOptionDescription?: string;
  showPreview?: boolean;
}) {
  return (
    <CoverMediaPicker
      media={media}
      mediaId={mediaId}
      publicUrl={publicUrl}
      onChange={onChange}
      onMediaUploaded={onMediaUploaded}
      defaultSeries={defaultSeries}
      label={label}
      hint={hint}
      emptyLabel={emptyLabel}
      noneOptionTitle={noneOptionTitle}
      noneOptionDescription={noneOptionDescription}
      showPreview={showPreview}
    />
  );
}

export function ScheduleReadyNotice() {
  return (
    <p className="text-[11px] leading-relaxed text-[var(--text-muted)] border-t border-[var(--border)] pt-3">
      Publishing states: Draft (private to you), Private (hidden archive), Published (live publicly).
    </p>
  );
}
