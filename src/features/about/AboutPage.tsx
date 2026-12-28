import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { fetchPublicProfile, fetchPublicSocials, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import {
  EditorialEmptyState,
  PublicPageIntro,
  ReadingProgressBar,
  SocialPlatformIcon,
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
  const socialsState = useAsyncData(() => fetchPublicSocials(12), []);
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

  const socials = socialsState.data ?? [];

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
            {/* Sticky chapter rail on desktop */}
            <aside className="lg:col-span-3">
              <div className="lg:sticky lg:top-24 space-y-6">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Chapters
                </p>
                <nav aria-label="About chapters" className="flex flex-col divide-y divide-[var(--border)]">
                  {chapters.map((chapter, idx) => {
                    const isActive = activeSlug === chapter.slug;
                    return (
                      <a
                        key={chapter.id}
                        href={`#${encodeURIComponent(chapter.slug)}`}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => setActiveSlug(chapter.slug)}
                        className={`py-3 pl-3 border-l-2 flex items-baseline gap-3 text-sm transition-all duration-200 ${
                          isActive
                            ? 'border-amber-700 dark:border-amber-500 font-medium text-[#141413] dark:text-[#f5f3ef] opacity-100'
                            : 'border-transparent text-[var(--text-secondary)] opacity-60 hover:opacity-100 hover:text-[var(--text)]'
                        }`}
                      >
                        <span
                          className={`font-mono text-[11px] tabular-nums transition-colors ${
                            isActive
                              ? 'text-amber-700 dark:text-amber-500 font-semibold'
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

                {socials.length > 0 && (
                  <div className="pt-6 border-t border-[var(--border)] space-y-3">
                    <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                      Elsewhere
                    </p>
                    <ul className="space-y-2">
                      {socials.slice(0, 6).map((social) => (
                        <li key={social.id}>
                          <a
                            href={social.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                          >
                            <SocialPlatformIcon platformKey={social.platformKey} className="w-3.5 h-3.5" />
                            <span>{social.displayName}</span>
                            <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </aside>

            {/* Main reading column with Cities & Milestones strip, dividers, and pull-quotes */}
            <div className="lg:col-span-9 space-y-12">
              {/* Compact Cities & Milestones horizontal timeline strip */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/60 p-5 sm:p-6 space-y-4">
                <p className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)]">
                  Cities & Milestones
                </p>
                <ol className="flex flex-wrap items-center gap-y-4 gap-x-3 sm:gap-x-4">
                  {CITIES_MILESTONES.map((step, idx) => {
                    const isCurrent = idx === CITIES_MILESTONES.length - 1;
                    return (
                      <li key={step.city} className="flex items-center gap-3 sm:gap-4">
                        <div className="flex flex-col">
                          <span
                            className={`font-display text-xl sm:text-2xl font-medium tracking-[-0.02em] leading-tight ${
                              isCurrent
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-[var(--text)]'
                            }`}
                          >
                            {step.city}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                            {step.note}
                          </span>
                        </div>
                        {idx < CITIES_MILESTONES.length - 1 && (
                          <ArrowRight
                            className="w-4 h-4 text-[var(--border-strong)] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Mobile quick-jump pills */}
              <nav
                aria-label="Quick jump to chapter"
                className="flex lg:hidden flex-wrap items-center gap-2"
              >
                {chapters.map((chapter, idx) => {
                  const isActive = activeSlug === chapter.slug;
                  return (
                    <a
                      key={chapter.id}
                      href={`#${encodeURIComponent(chapter.slug)}`}
                      onClick={() => setActiveSlug(chapter.slug)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                        isActive
                          ? 'border-amber-700 dark:border-amber-500 bg-[var(--bg-subtle)] text-[var(--text)] font-medium'
                          : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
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
                      className={`scroll-mt-24 space-y-5 ${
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
                      <div className="[&_blockquote]:my-8 [&_blockquote]:py-4 [&_blockquote]:pl-6 [&_blockquote]:pr-5 [&_blockquote]:border-y-0 [&_blockquote]:border-l-2 [&_blockquote]:border-amber-700/80 dark:[&_blockquote]:border-amber-400/80 [&_blockquote]:bg-[var(--bg-subtle)]/50 [&_blockquote]:rounded-r-md">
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
