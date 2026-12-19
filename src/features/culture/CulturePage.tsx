import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { fetchPublicCulture, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine, SectionHeader } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';
import { OfficialMediaEmbed } from '@/components/OfficialMediaEmbed';

const CULTURE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'music', label: 'Music' },
  { key: 'playlist', label: 'Playlists' },
  { key: 'film', label: 'Film' },
  { key: 'series', label: 'Series' },
  { key: 'book', label: 'Books' },
  { key: 'game', label: 'Games' },
] as const;

export function CulturePage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicCulture(50), []);
  const [filter, setFilter] = useState<(typeof CULTURE_FILTERS)[number]['key']>('all');

  const items = data ?? [];
  const rotation = useMemo(() => items.filter((item) => item.inRotation), [items]);
  const filtered = useMemo(
    () => (filter === 'all' ? items : items.filter((item) => item.type === filter)),
    [items, filter]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading culture archive" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Culture"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Culture"
        title="Music, cinema, books & rotation"
        description="Personal listening notes, films, series, reading lists, and official YouTube or Spotify embeds where supported."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-16">
        {items.length === 0 ? (
          <EditorialEmptyState
            label="Library"
            title="No published culture entries yet"
            description="Recommendations, playlists, and notes appear here once approved for public display."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            {rotation.length > 0 && (
              <div className="space-y-8">
                <SectionHeader indexLabel="Spotlight" title="In Rotation" />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  {rotation.slice(0, 4).map((item) => (
                    <article key={item.id} className="space-y-4">
                      <MetadataLine
                        items={[item.type, item.year, formatEditorialDate(item.publishedAtIso)]}
                      />
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-display text-3xl font-medium text-[var(--text)]">
                          {item.title}
                        </h3>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${item.title}`}
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors shrink-0"
                          >
                            Link
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      {item.creator && (
                        <p className="text-sm text-[var(--text-secondary)]">{item.creator}</p>
                      )}
                      {item.reflection && (
                        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                          {item.reflection}
                        </p>
                      )}
                      <OfficialMediaEmbed
                        provider={item.embedProvider}
                        embedId={item.embedId}
                        title={item.title}
                      />
                    </article>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-8">
              <div
                role="tablist"
                aria-label="Filter culture by medium"
                className="flex flex-wrap items-center gap-6 border-b border-[var(--border)]"
              >
                {CULTURE_FILTERS.map((tab) => {
                  const selected = filter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      onClick={() => setFilter(tab.key)}
                      className={`pb-3.5 text-sm cursor-pointer transition-colors border-b-2 -mb-[1px] ${
                        selected
                          ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {filtered.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  No entries published in this medium yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {filtered.map((item, idx) => (
                    <EditorialReveal key={item.id} delay={Math.min(idx * 0.03, 0.15)}>
                      <article className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-3 space-y-1 pt-1">
                          <MetadataLine items={[item.type, item.year]} />
                          {item.creator && (
                            <p className="text-xs text-[var(--text-secondary)]">{item.creator}</p>
                          )}
                        </div>

                        <div className="lg:col-span-5 space-y-2.5">
                          <h3 className="font-display text-3xl font-medium text-[var(--text)]">
                            {item.title}
                          </h3>
                          {item.reflection && (
                            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                              {item.reflection}
                            </p>
                          )}
                          {item.externalUrl && (
                            <a
                              href={item.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors pt-1"
                            >
                              Open reference
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <div className="lg:col-span-4">
                          <OfficialMediaEmbed
                            provider={item.embedProvider}
                            embedId={item.embedId}
                            title={item.title}
                          />
                        </div>
                      </article>
                    </EditorialReveal>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
