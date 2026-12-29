import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  estimateReadTime,
  fetchPublicJournal,
  fetchPublicJournalBySlug,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialHeroCover } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { AdjacentNav, EditorialEmptyState, ReadingProgressBar } from '@/components/PublicPagePrimitives';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { SafeMarkdown } from '@/components/SafeMarkdown';

export function JournalDetailPage() {
  const { slug = '' } = useParams();
  const { data, loading, error, retry } = useAsyncData(
    async () => {
      const [entry, allEntries] = await Promise.all([
        fetchPublicJournalBySlug(slug),
        fetchPublicJournal(50).catch(() => []),
      ]);
      const idx = entry ? allEntries.findIndex((item) => item.slug === entry.slug) : -1;
      return {
        entry,
        prev: idx > 0 ? allEntries[idx - 1] : null,
        next: idx >= 0 && idx < allEntries.length - 1 ? allEntries[idx + 1] : null,
      };
    },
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

  const entry = data?.entry ?? null;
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

      <EditorialHeroCover
        backLink={
          <Link
            to="/journal"
            className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Journal
          </Link>
        }
        actions={<CopyLinkButton />}
        metadataItems={[
          entry.category,
          formatEditorialDate(entry.publishedAtIso),
          estimateReadTime(entry.bodyMarkdown || entry.excerpt),
        ]}
        title={entry.title}
        subtitle={entry.excerpt}
        coverUrl={entry.coverPublicUrl}
      />

      <div className="max-w-3xl mx-auto px-6 sm:px-8 pb-16 pt-10 border-t border-[var(--border)]">
        <SafeMarkdown content={entry.bodyMarkdown || entry.excerpt} />

        {entry.tags.length > 0 && (
          <footer className="mt-14 pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="text-[var(--text-muted)] uppercase tracking-[0.12em] mr-1">Tags</span>
            {entry.tags.map((tag) => (
              <Link
                key={tag}
                to={`/journal?tag=${encodeURIComponent(tag)}`}
                className="rounded-full border border-[var(--border)] bg-[var(--bg-subtle)]/70 px-3 py-1 text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </footer>
        )}

        <AdjacentNav
          prev={
            data?.prev
              ? {
                  label: 'Previous',
                  title: data.prev.title,
                  subtitle: data.prev.category,
                  to: `/journal/${encodeURIComponent(data.prev.slug)}`,
                }
              : null
          }
          next={
            data?.next
              ? {
                  label: 'Next',
                  title: data.next.title,
                  subtitle: data.next.category,
                  to: `/journal/${encodeURIComponent(data.next.slug)}`,
                }
              : null
          }
        />
      </div>
    </article>
  );
}
