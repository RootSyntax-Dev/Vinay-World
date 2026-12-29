import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { fetchPublicProfile, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  EditorialEmptyState,
  PublicPageIntro,
  ReadingProgressBar,
} from '@/components/PublicPagePrimitives';
import { SafeMarkdown } from '@/components/SafeMarkdown';

const CITIES_MILESTONES = [
  { city: 'Singrauli', note: 'Origins' },
  { city: 'Satna', note: 'Roots & Schooling' },
  { city: 'Bhopal', note: 'Growth' },
  { city: 'Bengaluru', note: 'Present Chapter' },
] as const;

export function AboutPage() {
  const profileState = useAsyncData(fetchPublicProfile, []);
  const [activeSlug, setActiveSlug] = useState<string>('');

  const chapters = profileState.data ?? [];

  useEffect(() => {
    if (chapters.length === 0) return;

    const hashSlug = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    const initial =
      hashSlug && chapters.some((c) => c.slug === hashSlug) ? hashSlug : chapters[0].slug;
    setActiveSlug((prev) => (prev && chapters.some((c) => c.slug === prev) ? prev : initial));

    const elements = chapters
      .map((c) => document.getElementById(c.slug))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSlug(visible[0].target.id);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));

    const handleScrollEnd = () => {
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (nearBottom) {
        setActiveSlug(chapters[chapters.length - 1].slug);
      }
    };
    window.addEventListener('scroll', handleScrollEnd, { passive: true });

    const handleHashChange = () => {
      const next = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      if (next && chapters.some((c) => c.slug === next)) {
        setActiveSlug(next);
      }
    };
    window.addEventListener('hashchange', handleHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleScrollEnd);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [chapters]);

  if (profileState.loading) {
    return <EditorialLoadingState label="Loading about chapters" rows={2} />;
  }

  if (profileState.error || !profileState.data) {
    return (
      <EditorialErrorState
        title="Unable to load About"
        description={profileState.error ?? 'Please try again shortly.'}
        onRetry={profileState.retry}
      />
    );
  }

  return (
    <div className="w-full">
      <ReadingProgressBar />
      <PublicPageIntro
        eyebrow="About"
        title="Personal identity & chapters"
        description="Notes on background, interests, routines, and evolving preferences — organized as living chapters rather than a résumé."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-14 md:py-20">
        {chapters.length === 0 ? (
          <EditorialEmptyState
            label="Profile"
            title="No published profile chapters yet"
            description="Personal introduction, timeline, and preference blocks stay private until explicitly published."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Sticky chapter rail — desktop only so mobile never shows duplicate lists */}
            <aside className="hidden lg:block lg:col-span-3">
              <div className="lg:sticky lg:top-24 space-y-6">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Chapters
                </p>
                <nav aria-label="About chapters" className="flex flex-col space-y-1">
                  {chapters.map((chapter, idx) => {
                    const isActive = activeSlug === chapter.slug;
                    return (
                      <a
                        key={chapter.id}
                        href={`#${encodeURIComponent(chapter.slug)}`}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => setActiveSlug(chapter.slug)}
                        className={`py-2.5 px-3 rounded-lg flex items-baseline gap-3 text-sm transition-colors duration-200 ${
                          isActive
                            ? 'bg-[var(--surface)] font-medium text-[var(--text)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]'
                        }`}
                      >
                        <span
                          className={`font-mono text-[11px] tabular-nums transition-colors ${
                            isActive
                              ? 'text-[var(--accent)] font-medium'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{chapter.title}</span>
                      </a>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Main reading column with Cities & Milestones strip, mobile jump rail, dividers, and pull-quotes */}
            <div className="lg:col-span-9 space-y-8 lg:space-y-12 min-w-0">
              {/* Compact Cities & Milestones timeline strip */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/70 p-5 sm:p-6 space-y-4">
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Cities & Milestones
                </p>
                <ol className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:items-center sm:gap-y-4 sm:gap-x-3 md:gap-x-4">
                  {CITIES_MILESTONES.map((step, idx) => {
                    const isCurrent = idx === CITIES_MILESTONES.length - 1;
                    return (
                      <li key={step.city} className="flex items-center gap-3 md:gap-4 min-w-0">
                        <div className="flex flex-col min-w-0">
                          <span className="sm:hidden font-mono text-[10px] tabular-nums text-[var(--text-muted)] mb-0.5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={`font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-tight truncate ${
                              isCurrent
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-[var(--text)]'
                            }`}
                          >
                            {step.city}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] truncate">
                            {step.note}
                          </span>
                        </div>
                        {idx < CITIES_MILESTONES.length - 1 && (
                          <ArrowRight
                            className="hidden sm:block w-4 h-4 text-[var(--border-strong)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Single compact horizontal chapter rail for mobile & tablet (< lg) */}
              <nav
                aria-label="Jump to chapter"
                className="lg:hidden sticky top-16 z-20 -mx-6 px-6 py-3 bg-[var(--bg)]/90 backdrop-blur-md border-y border-[var(--border)] flex items-center gap-2 overflow-x-auto no-scrollbar"
              >
                {chapters.map((chapter, idx) => {
                  const isActive = activeSlug === chapter.slug;
                  return (
                    <a
                      key={chapter.id}
                      href={`#${encodeURIComponent(chapter.slug)}`}
                      onClick={() => setActiveSlug(chapter.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap shrink-0 transition-colors ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--surface)] text-[var(--text)] font-medium'
                          : 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isActive ? 'text-[var(--accent)] font-medium' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{chapter.title}</span>
                    </a>
                  );
                })}
              </nav>

              {/* Chapter stack with crisp border-t dividers and highlighted pull-quotes */}
              <div className="space-y-12">
                {chapters.map((chapter, idx) => (
                  <EditorialReveal
                    key={chapter.id}
                    delay={Math.min(idx * 0.05, 0.2)}
                  >
                    <article
                      id={chapter.slug}
                      className={`scroll-mt-32 lg:scroll-mt-24 space-y-5 ${
                        idx === 0 ? '' : 'border-t border-[var(--border)] pt-12'
                      }`}
                    >
                      <MetadataLine
                        items={[
                          String(idx + 1).padStart(2, '0'),
                          chapter.updatedAtIso
                            ? `Updated ${formatEditorialDate(chapter.updatedAtIso)}`
                            : undefined,
                        ]}
                      />
                      <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)]">
                        {chapter.title}
                      </h2>
                      <div className="[&_blockquote]:my-8 [&_blockquote]:py-5 [&_blockquote]:px-6 [&_blockquote]:border [&_blockquote]:border-[var(--border)] [&_blockquote]:bg-[var(--bg-subtle)]/60 [&_blockquote]:rounded-xl">
                        <SafeMarkdown content={chapter.body} />
                      </div>
                    </article>
                  </EditorialReveal>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
