import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { fetchPublicCollectionBySlug, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialHeroCover, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState } from '@/components/PublicPagePrimitives';
import { CopyLinkButton } from '@/components/CopyLinkButton';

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
      <EditorialHeroCover
        backLink={
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All collections
          </Link>
        }
        actions={<CopyLinkButton />}
        metadataItems={[
          'Collection',
          `${items.length} ${items.length === 1 ? 'entry' : 'entries'}`,
          formatEditorialDate(shelf.publishedAtIso),
        ]}
        title={shelf.title}
        subtitle={shelf.description}
        coverUrl={shelf.coverPublicUrl}
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10">
        <hr className="border-0 border-t border-[var(--border)]" />
      </div>

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14">
        {items.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No items have been added to this collection yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((item, idx) => (
              <EditorialReveal key={item.id} delay={Math.min(idx * 0.03, 0.18)} className="h-full">
                <div className="group flex flex-col h-full rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-6 space-y-3.5 hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all duration-200">
                  {item.publicUrl && (
                    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] -mx-1 -mt-1 mb-1">
                      <CinematicFrame
                        src={item.publicUrl}
                        alt={item.title}
                        aspectClass="aspect-[16/10]"
                        className="!rounded-none"
                        imgClassName="object-cover object-[50%_20%] group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                  )}
                  <MetadataLine
                    items={[String(idx + 1).padStart(2, '0'), item.year]}
                  />
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-2xl font-medium tracking-[-0.02em] leading-snug text-[var(--text)]">
                      {item.title}
                    </h2>
                    {item.externalUrl && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${item.title}`}
                        title={`Open ${item.title}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {item.note && (
                    <p className="text-sm leading-[1.7] text-[var(--text-secondary)]">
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
