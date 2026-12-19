import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchPublicCollections, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';

export function CollectionsPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicCollections(40), []);
  const shelves = data ?? [];

  if (loading) {
    return <EditorialLoadingState label="Loading collections" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Collections"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Collections"
        title="Curated shelves & personal archives"
        description="Themed sets of objects, references, keepsakes, and notes collected over time."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-20">
        {shelves.length === 0 ? (
          <EditorialEmptyState
            label="Archive"
            title="No published collections yet"
            description="Private shelves remain hidden until approved and published."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-14">
            {shelves.map((shelf, idx) => (
              <EditorialReveal key={shelf.id} delay={Math.min(idx * 0.04, 0.2)}>
                <Link
                  to={`/collections/${encodeURIComponent(shelf.slug)}`}
                  className="group block space-y-4"
                >
                  {shelf.coverPublicUrl ? (
                    <CinematicFrame
                      src={shelf.coverPublicUrl}
                      alt={shelf.title}
                      aspectClass="aspect-[4/3]"
                      imgClassName="group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="aspect-[4/3] bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between p-6">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display text-2xl text-[var(--text-secondary)]">
                        {shelf.title}
                      </span>
                    </div>
                  )}

                  <MetadataLine
                    items={[
                      String(idx + 1).padStart(2, '0'),
                      formatEditorialDate(shelf.publishedAtIso),
                    ]}
                  />
                  <h2 className="font-display text-3xl font-medium tracking-[-0.02em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {shelf.title}
                  </h2>
                  {shelf.description && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {shelf.description}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors pt-1">
                    Open shelf
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </EditorialReveal>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
