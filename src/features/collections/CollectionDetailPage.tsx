import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { fetchPublicCollectionBySlug, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState } from '@/components/PublicPagePrimitives';

export function CollectionDetailPage() {
  const { slug = '' } = useParams();
  const { data, loading, error, retry } = useAsyncData(
    () => fetchPublicCollectionBySlug(slug),
    [slug]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading collection shelf" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load collection"
        description={error}
        onRetry={retry}
      />
    );
  }

  if (!data) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
        <EditorialEmptyState
          label="Not found"
          title="Collection unavailable"
          description="This collection may not exist yet or remains private."
          actionLabel="Back to Collections"
          actionTo="/collections"
        />
      </section>
    );
  }

  const { shelf, items } = data;

  return (
    <article className="w-full">
      <header className="max-w-[1360px] mx-auto px-6 md:px-10 pt-12 md:pt-16 pb-12 border-b border-[var(--border)] space-y-6">
        <Link
          to="/collections"
          className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          All collections
        </Link>

        <div className="max-w-3xl space-y-4">
          <MetadataLine
            items={[
              'Collection',
              `${items.length} ${items.length === 1 ? 'entry' : 'entries'}`,
              formatEditorialDate(shelf.publishedAtIso),
            ]}
          />
          <h1
            className="font-display font-medium tracking-[-0.025em] leading-[1.04] text-[var(--text)]"
            style={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.75rem)' }}
          >
            {shelf.title}
          </h1>
          {shelf.description && (
            <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
              {shelf.description}
            </p>
          )}
        </div>
      </header>

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No items have been added to this collection yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {items.map((item, idx) => (
              <EditorialReveal key={item.id} delay={Math.min(idx * 0.03, 0.18)}>
                <div className="space-y-3 border-t border-[var(--border)] pt-5">
                  {item.publicUrl && (
                    <CinematicFrame
                      src={item.publicUrl}
                      alt={item.title}
                      aspectClass="aspect-[4/3]"
                      className="mb-4"
                    />
                  )}
                  <MetadataLine
                    items={[String(idx + 1).padStart(2, '0'), item.year]}
                  />
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-display text-2xl font-medium text-[var(--text)]">
                      {item.title}
                    </h2>
                    {item.externalUrl && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title}`}
                        className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {item.note && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.note}
                    </p>
                  )}
                </div>
              </EditorialReveal>
            ))}
          </div>
        )}
      </section>
    </article>
  );
}
