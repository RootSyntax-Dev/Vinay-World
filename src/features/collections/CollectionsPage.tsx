import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  fetchPublicCollectionBySlug,
  fetchPublicCollections,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';

async function fetchShelvesWithItems() {
  const shelves = await fetchPublicCollections(40);
  if (shelves.length === 0) return [];

  const details = await Promise.allSettled(
    shelves.map((shelf) => fetchPublicCollectionBySlug(shelf.slug))
  );

  return shelves.map((shelf, index) => {
    const result = details[index];
    const items = result?.status === 'fulfilled' && result.value ? result.value.items : [];
    return { shelf, items };
  });
}

export function CollectionsPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchShelvesWithItems(), []);
  const shelfEntries = data ?? [];

  const scrollToShelf = (slug: string) => {
    const el = document.getElementById(`shelf-${slug}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-12">
        {shelfEntries.length === 0 ? (
          <EditorialEmptyState
            label="Archive"
            title="No published collections yet"
            description="Private shelves remain hidden until approved and published."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            {/* Quick jump pills for all published shelves */}
            {shelfEntries.length > 0 && (
              <nav
                aria-label="Jump to collection shelf"
                className="flex flex-wrap items-center gap-2.5 pb-6 border-b border-[var(--border)]"
              >
                <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] mr-1">
                  Shelves
                </span>
                {shelfEntries.map(({ shelf, items }, idx) => (
                  <button
                    key={shelf.id}
                    type="button"
                    onClick={() => scrollToShelf(shelf.slug)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-amber-500/40 hover:text-[var(--text)] transition-all duration-200 cursor-pointer"
                  >
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{shelf.title}</span>
                    <span className="font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[var(--text-muted)]">
                      {items.length}
                    </span>
                  </button>
                ))}
              </nav>
            )}

            {/* Anchored shelf sections with banner cover + inline item grid */}
            <div className="space-y-16 md:space-y-20">
              {shelfEntries.map(({ shelf, items }, idx) => (
                <EditorialReveal
                  key={shelf.id}
                  delay={Math.min(idx * 0.04, 0.16)}
                >
                  <article
                    id={`shelf-${shelf.slug}`}
                    className="scroll-mt-24 space-y-8 border-b border-[var(--border)] pb-14 last:border-b-0 last:pb-0"
                  >
                    {/* Shelf header with cover banner/thumbnail + description */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
                      <div className="md:col-span-5">
                        <Link
                          to={`/collections/${encodeURIComponent(shelf.slug)}`}
                          className="group block overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-amber-500/40 transition-colors"
                        >
                          {shelf.coverPublicUrl ? (
                            <CinematicFrame
                              src={shelf.coverPublicUrl}
                              alt={shelf.title}
                              aspectClass="aspect-[16/10]"
                              className="!rounded-none"
                              imgClassName="object-cover object-[50%_20%] group-hover:scale-[1.03] transition-transform duration-500"
                            />
                          ) : (
                            <div className="aspect-[16/10] bg-[var(--surface)] flex flex-col justify-between p-6">
                              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                                SHELF {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="font-display text-2xl text-[var(--text-secondary)]">
                                {shelf.title}
                              </span>
                            </div>
                          )}
                        </Link>
                      </div>

                      <div className="md:col-span-7 space-y-4">
                        <MetadataLine
                          items={[
                            `Shelf ${String(idx + 1).padStart(2, '0')}`,
                            `${items.length} ${items.length === 1 ? 'item' : 'items'}`,
                            formatEditorialDate(shelf.publishedAtIso),
                          ]}
                        />
                        <h2 className="font-display text-3xl md:text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
                          <Link
                            to={`/collections/${encodeURIComponent(shelf.slug)}`}
                            className="hover:text-[var(--accent)] transition-colors"
                          >
                            {shelf.title}
                          </Link>
                        </h2>
                        {shelf.description && (
                          <p className="text-sm md:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                            {shelf.description}
                          </p>
                        )}
                        <div className="pt-1">
                          <Link
                            to={`/collections/${encodeURIComponent(shelf.slug)}`}
                            className="group inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-1.5 font-mono text-xs text-[var(--text)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--accent)] transition-colors duration-200"
                          >
                            Open shelf
                            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Curated items grid */}
                    {items.length === 0 ? (
                      <p className="text-sm text-[var(--text-muted)] italic">
                        No curated items added to this shelf yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {items.map((item, itemIdx) => (
                          <div
                            key={item.id}
                            className="group flex flex-col h-full rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-5 space-y-3 hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
                          >
                            {item.publicUrl && (
                              <div className="overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] -mx-1 -mt-1 mb-1">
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
                              items={[String(itemIdx + 1).padStart(2, '0'), item.year]}
                            />

                            <div className="flex items-start justify-between gap-3">
                              <h3 className="font-display text-xl font-medium leading-snug text-[var(--text)]">
                                {item.title}
                              </h3>
                              {item.externalUrl && (
                                <a
                                  href={item.externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open ${item.title}`}
                                  title={`Open ${item.title}`}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:border-amber-500/40 hover:text-[var(--accent)] transition-colors shrink-0"
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )}
                            </div>

                            {item.note && (
                              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                                {item.note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                </EditorialReveal>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
