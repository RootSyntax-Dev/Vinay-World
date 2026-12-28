import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchPublicTravels, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';

export function TravelsPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicTravels(40), []);
  const [regionFilter, setRegionFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  const chapters = data ?? [];

  const regions = useMemo(() => {
    const vals = Array.from(
      new Set(chapters.map((c) => c.regionLabel || c.countryLabel).filter(Boolean))
    ).sort();
    return ['All', ...vals];
  }, [chapters]);

  const years = useMemo(() => {
    const vals = Array.from(new Set(chapters.map((c) => c.year).filter(Boolean))).sort((a, b) =>
      b.localeCompare(a)
    );
    return ['All', ...vals];
  }, [chapters]);

  const filtered = useMemo(
    () =>
      chapters.filter((chapter) => {
        const regionMatch =
          regionFilter === 'All' ||
          chapter.regionLabel === regionFilter ||
          chapter.countryLabel === regionFilter;
        const yearMatch = yearFilter === 'All' || chapter.year === yearFilter;
        return regionMatch && yearMatch;
      }),
    [chapters, regionFilter, yearFilter]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading travel chapters" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Travels"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Travels"
        title="Destination archive & chapters"
        description="Curated journeys organized by broad region and year — never exposing precise home or live coordinates."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-12">
        {chapters.length === 0 ? (
          <EditorialEmptyState
            label="Archive"
            title="No published travel chapters yet"
            description="Draft itineraries and private photo logs stay hidden until published as finished travel chapters."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            {(regions.length > 2 || years.length > 2) && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[var(--border)]">
                {regions.length > 2 && (
                  <div className="flex flex-wrap items-center gap-5">
                    {regions.map((region) => (
                      <button
                        key={region}
                        type="button"
                        onClick={() => setRegionFilter(region)}
                        className={`text-sm cursor-pointer transition-colors ${
                          regionFilter === region
                            ? 'text-[var(--text)] font-medium underline underline-offset-8 decoration-[var(--accent)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                )}

                {years.length > 2 && (
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
                    {years.map((year) => (
                      <button
                        key={year}
                        type="button"
                        onClick={() => setYearFilter(year)}
                        className={`cursor-pointer transition-colors ${
                          yearFilter === year
                            ? 'text-[var(--accent)] font-medium'
                            : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {filtered.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No travel chapters match the selected region and year.
              </p>
            ) : (
              <div className="space-y-8">
                {filtered.map((chapter, idx) => {
                  const imageLeft = idx % 2 === 0;
                  return (
                    <EditorialReveal key={chapter.id}>
                      <Link
                        to={`/travels/${encodeURIComponent(chapter.slug)}`}
                        className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 p-5 sm:p-7 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 items-center hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
                      >
                        <div
                          className={`lg:col-span-7 ${
                            imageLeft ? 'lg:order-1' : 'lg:order-2'
                          }`}
                        >
                          {chapter.coverPublicUrl ? (
                            <CinematicFrame
                              src={chapter.coverPublicUrl}
                              alt={chapter.title}
                              aspectClass="aspect-[16/10]"
                              imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                            />
                          ) : (
                            <div className="aspect-[16/10] rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-end p-8">
                              <MetadataLine
                                items={[chapter.regionLabel, chapter.countryLabel, chapter.year]}
                              />
                            </div>
                          )}
                        </div>

                        <div
                          className={`lg:col-span-5 space-y-4 ${
                            imageLeft ? 'lg:order-2' : 'lg:order-1'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            {chapter.year && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                                {chapter.year}
                              </span>
                            )}
                            <MetadataLine
                              items={[
                                chapter.regionLabel,
                                chapter.countryLabel,
                                formatEditorialDate(chapter.publishedAtIso),
                              ]}
                            />
                          </div>
                          <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                            {chapter.title}
                          </h2>
                          {chapter.summary && (
                            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
                              {chapter.summary}
                            </p>
                          )}
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors pt-2">
                            Read chapter
                            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </EditorialReveal>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
