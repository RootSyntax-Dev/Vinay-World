import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { fetchPublicCulture, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine, SectionHeader } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';
import { OfficialMediaEmbed } from '@/components/OfficialMediaEmbed';

const CATEGORY_LABELS: Record<string, string> = {
  music: 'Music',
  playlist: 'Playlists',
  film: 'Film',
  series: 'Series',
  book: 'Books',
  game: 'Games',
  anime: 'Anime / Film',
  gear: 'Gear / Everyday Carry',
};

function formatCategoryLabel(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (CATEGORY_LABELS[key]) return CATEGORY_LABELS[key];
  return raw
    .trim()
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const CANONICAL_ORDER = ['music', 'playlist', 'film', 'series', 'book', 'game'];

export function CulturePage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicCulture(50), []);
  const [filter, setFilter] = useState<string>('all');

  const items = data ?? [];
  const rotation = useMemo(() => items.filter((item) => item.inRotation), [items]);

  const filterTabs = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const item of items) {
      const rawType = (item.type || 'other').trim();
      const key = rawType.toLowerCase();
      const existing = counts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { label: formatCategoryLabel(rawType), count: 1 });
      }
    }

    const orderedKeys = Array.from(counts.keys()).sort((a, b) => {
      const idxA = CANONICAL_ORDER.indexOf(a);
      const idxB = CANONICAL_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return counts.get(a)!.label.localeCompare(counts.get(b)!.label);
    });

    return [
      { key: 'all', label: 'All', count: items.length },
      ...orderedKeys.map((key) => ({
        key,
        label: counts.get(key)!.label,
        count: counts.get(key)!.count,
      })),
    ];
  }, [items]);

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? items
        : items.filter((item) => (item.type || 'other').trim().toLowerCase() === filter),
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
                <SectionHeader
                  indexLabel="01 // ROTATION"
                  countLabel={`${rotation.length} ${rotation.length === 1 ? 'item' : 'items'}`}
                  title="In Rotation"
                  subtitle="Albums, films, series, and books currently standing out."
                />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {rotation.slice(0, 4).map((item) => (
                    <article
                      key={item.id}
                      className="group flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-6 space-y-4 hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                            {formatCategoryLabel(item.type)}
                          </span>
                          <MetadataLine
                            items={[item.year, formatEditorialDate(item.publishedAtIso)]}
                          />
                        </div>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${item.title}`}
                            title={`Open ${item.title}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--accent)] transition-colors shrink-0"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 hover:translate-x-0.5 hover:-translate-y-0.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-display text-3xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
                          {item.title}
                        </h3>
                        {item.creator && (
                          <p className="text-sm font-medium text-[var(--text-secondary)]">
                            {item.creator}
                          </p>
                        )}
                      </div>

                      {item.reflection && (
                        <p className="text-sm leading-relaxed text-[var(--text-secondary)] editorial-prose">
                          {item.reflection}
                        </p>
                      )}

                      <div className="mt-auto pt-1">
                        <OfficialMediaEmbed
                          provider={item.embedProvider}
                          embedId={item.embedId}
                          title={item.title}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-8">
              <div className="space-y-5">
                <SectionHeader
                  indexLabel="02 // SHELF"
                  countLabel={`${filtered.length} ${filtered.length === 1 ? 'entry' : 'entries'}`}
                  title="Editorial Shelf"
                  subtitle="Browse all saved music, films, books, and references by category."
                />

                {/* Dynamic instant category filter pills */}
                <div
                  role="tablist"
                  aria-label="Filter culture by category"
                  className="flex flex-wrap items-center gap-2.5"
                >
                  {filterTabs.map((tab) => {
                    const selected = filter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        onClick={() => setFilter(tab.key)}
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-200 cursor-pointer ${
                          selected
                            ? 'bg-[var(--text)] text-[var(--bg)] border-[var(--text)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${
                            selected
                              ? 'bg-[var(--bg)]/15 text-[var(--bg)]'
                              : 'bg-[var(--surface)] text-[var(--text-muted)]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-subtle)]/40 px-6 py-12 text-center space-y-3">
                  <p className="text-sm text-[var(--text-secondary)]">
                    No entries published in this category yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                  >
                    Show all entries
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filtered.map((item, idx) => (
                    <EditorialReveal key={item.id} delay={Math.min(idx * 0.03, 0.15)} className="h-full">
                      <article className="group flex flex-col h-full rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 p-5 sm:p-6 space-y-3.5 hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                              {formatCategoryLabel(item.type)}
                            </span>
                            {item.year && (
                              <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                                {item.year}
                              </span>
                            )}
                          </div>
                          {item.externalUrl && (
                            <a
                              href={item.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${item.title}`}
                              title={`Open ${item.title}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--accent)] transition-colors shrink-0"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className="font-display text-2xl sm:text-[26px] font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
                            {item.title}
                          </h3>
                          {item.creator && (
                            <p className="text-xs font-medium uppercase tracking-[0.06em] font-mono text-[var(--text-muted)]">
                              {item.creator}
                            </p>
                          )}
                        </div>

                        {item.reflection && (
                          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                            {item.reflection}
                          </p>
                        )}

                        {item.embedProvider !== 'none' && item.embedId && (
                          <div className="pt-2 mt-auto">
                            <OfficialMediaEmbed
                              provider={item.embedProvider}
                              embedId={item.embedId}
                              title={item.title}
                            />
                          </div>
                        )}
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
