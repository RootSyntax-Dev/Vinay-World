import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  estimateReadTime,
  fetchPublicJournalBySlug,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { AdaptiveCoverImage, MetadataLine } from '@/components/EditorialPrimitives';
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
    <article className="w-full max-w-4xl mx-auto px-6 sm:px-8 pt-12 md:pt-16 pb-16">
      <ReadingProgressBar />

      <header className="space-y-6">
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

        <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl leading-[1.08] tracking-tight text-[var(--text)]">
          {entry.title}
        </h1>

        {entry.excerpt && (
          <p className="font-display italic text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)] max-w-3xl">
            {entry.excerpt}
          </p>
        )}
      </header>

      {entry.coverPublicUrl && (
        <div className="mt-8 mb-10">
          <AdaptiveCoverImage
            src={entry.coverPublicUrl}
            alt={entry.title}
            priority
          />
        </div>
      )}

      <div className={`max-w-3xl ${entry.coverPublicUrl ? '' : 'mt-10'}`}>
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
