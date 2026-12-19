import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  estimateReadTime,
  fetchPublicJournalBySlug,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, ReadingProgressBar } from '@/components/PublicPagePrimitives';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { SafeMarkdown } from '@/components/SafeMarkdown';

export function JournalDetailPage() {
  const { slug = '' } = useParams();
  const { data: entry, loading, error, retry } = useAsyncData(
    () => fetchPublicJournalBySlug(slug),
    [slug]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading journal entry" rows={1} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load entry"
        description={error}
        onRetry={retry}
      />
    );
  }

  if (!entry) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
        <EditorialEmptyState
          label="Not found"
          title="Journal entry unavailable"
          description="This entry may not exist yet or remains private."
          actionLabel="Back to Journal"
          actionTo="/journal"
        />
      </section>
    );
  }

  return (
    <article className="w-full">
      <ReadingProgressBar />

      <header className="max-w-[780px] mx-auto px-6 pt-12 md:pt-16 pb-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/journal"
            className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Journal
          </Link>
          <CopyLinkButton />
        </div>

        <MetadataLine
          items={[
            entry.category,
            formatEditorialDate(entry.publishedAtIso),
            estimateReadTime(entry.bodyMarkdown || entry.excerpt),
          ]}
        />

        <h1
          className="font-display font-medium tracking-[-0.025em] leading-[1.06] text-[var(--text)]"
          style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)' }}
        >
          {entry.title}
        </h1>

        {entry.excerpt && (
          <p className="font-display italic text-xl sm:text-2xl leading-snug text-[var(--text-secondary)]">
            {entry.excerpt}
          </p>
        )}
      </header>

      {entry.coverPublicUrl && (
        <div className="max-w-[1040px] mx-auto px-6 pb-12">
          <CinematicFrame
            src={entry.coverPublicUrl}
            alt={entry.title}
            aspectClass="aspect-[16/9]"
            priority
          />
        </div>
      )}

      <div className="max-w-[780px] mx-auto px-6 py-4">
        <SafeMarkdown content={entry.bodyMarkdown || entry.excerpt} />

        {entry.tags.length > 0 && (
          <footer className="mt-14 pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-4 font-mono text-xs">
            <span className="text-[var(--text-muted)]">Tags</span>
            {entry.tags.map((tag) => (
              <Link
                key={tag}
                to={`/journal?tag=${encodeURIComponent(tag)}`}
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </footer>
        )}
      </div>
    </article>
  );
}
