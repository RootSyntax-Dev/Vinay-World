import { AlertCircle } from 'lucide-react';
import { EditorialButton } from './EditorialButton';

export function EditorialLoadingState({
  label = 'Loading archive spread',
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="max-w-[1360px] mx-auto px-6 md:px-10 py-16 space-y-10"
    >
      <div className="space-y-3 border-b border-[var(--border)] pb-8">
        <div className="h-3 w-28 rounded-full bg-[var(--surface)] animate-pulse" />
        <div className="h-10 w-2/3 max-w-md rounded-lg bg-[var(--surface)] animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="space-y-4">
            <div className="aspect-[4/3] w-full rounded-xl bg-[var(--surface)] animate-pulse" />
            <div className="h-3 w-24 rounded-full bg-[var(--surface)] animate-pulse" />
            <div className="h-6 w-4/5 rounded-lg bg-[var(--surface)] animate-pulse" />
            <div className="h-4 w-full rounded-lg bg-[var(--surface)] animate-pulse" />
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EditorialErrorState({
  title = 'Unable to load this section',
  description = 'Please try again in a moment.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="max-w-[1360px] mx-auto px-6 md:px-10 py-16"
    >
      <div className="max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-8 space-y-4">
        <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-[var(--accent)]">
          <AlertCircle className="w-4 h-4" aria-hidden="true" />
          <span>Notice</span>
        </div>
        <h2 className="font-display text-3xl font-medium text-[var(--text)]">{title}</h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>
        {onRetry && (
          <div className="pt-2">
            <EditorialButton variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </EditorialButton>
          </div>
        )}
      </div>
    </div>
  );
}
