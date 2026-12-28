import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  estimateReadTime,
  fetchPublicJournal,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';

const CATEGORIES = ['all', 'essay', 'moment', 'dispatch'] as const;

export function JournalPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicJournal(50), []);
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const activeTag = searchParams.get('tag') ?? '';

  const entries = data ?? [];

  const allTags = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => e.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [entries]);

  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        const matchCat = category === 'all' || entry.category === category;
        const matchTag = !activeTag || entry.tags.includes(activeTag);
        return matchCat && matchTag;
      }),
    [entries, category, activeTag]
  );

  const toggleTag = (tag: string) => {
    const next = new URLSearchParams(searchParams);
    if (activeTag === tag) {
      next.delete('tag');
    } else {
      next.set('tag', tag);
    }
    setSearchParams(next, { replace: true });
  };

  if (loading) {
    return <EditorialLoadingState label="Loading journal entries" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Journal"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Journal"
        title="Essays, moments & dispatches"
        description="Chronological personal writing in a calm reading format, filtered by category or tag."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-10">
        {entries.length === 0 ? (
          <EditorialEmptyState
            label="Writing"
            title="No published journal entries yet"
            description="Draft notes and private reflections stay hidden until explicitly approved for reading."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[var(--border)] pb-4">
              <div
                role="tablist"
                aria-label="Filter journal by category"
                className="flex flex-wrap items-center gap-6"
              >
                {CATEGORIES.map((cat) => {
                  const selected = cat === category;
                  return (
                    <button
                      key={cat}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      onClick={() => setCategory(cat)}
                      className={`pb-2 text-sm capitalize cursor-pointer transition-colors border-b-2 ${
                        selected
                          ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                  {allTags.slice(0, 10).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`cursor-pointer transition-colors ${
                        activeTag === tag
                          ? 'text-[var(--accent)] font-medium underline underline-offset-4'
                          : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                  {activeTag && (
                    <button
                      type="button"
                      onClick={() => toggleTag(activeTag)}
                      className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer ml-1"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No journal entries match this filter.
              </p>
            ) : (
              <div className="space-y-4">
                {filtered.map((entry, idx) => (
                  <EditorialReveal key={entry.id} delay={Math.min(idx * 0.04, 0.2)}>
                    <Link
                      to={`/journal/${encodeURIComponent(entry.slug)}`}
                      className="group grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 p-6 sm:p-7 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 items-start hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
                    >
                      <div className="md:col-span-3 space-y-2 pt-1">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] capitalize text-[var(--text-secondary)]">
                          {entry.category}
                        </span>
                        <MetadataLine
                          items={[
                            formatEditorialDate(entry.publishedAtIso),
                            estimateReadTime(entry.bodyMarkdown || entry.excerpt),
                          ]}
                        />
                      </div>

                      <div
                        className={`space-y-3 ${
                          entry.coverPublicUrl ? 'md:col-span-6' : 'md:col-span-9'
                        }`}
                      >
                        <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                          {entry.title}
                        </h2>
                        {entry.excerpt && (
                          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                            {entry.excerpt}
                          </p>
                        )}
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors pt-1">
                          Read entry
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </div>

                      {entry.coverPublicUrl && (
                        <div className="md:col-span-3">
                          <CinematicFrame
                            src={entry.coverPublicUrl}
                            alt={entry.title}
                            aspectClass="aspect-[4/3]"
                            imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                          />
                        </div>
                      )}
                    </Link>
                  </EditorialReveal>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
