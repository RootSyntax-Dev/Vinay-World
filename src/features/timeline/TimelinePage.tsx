import { MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchPublicTimeline } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EDITORIAL_EASE, EditorialReveal } from '@/components/EditorialPrimitives';
import { EditorialLoadingState } from '@/components/EditorialStates';
import { PublicPageIntro } from '@/components/PublicPagePrimitives';
import { EditorialLinkButton } from '@/components/EditorialButton';
import type { PublicTimelineEntry } from '@/types/publicData';

// Curated editorial fallback displayed until timeline milestones are published from Admin Studio.
const CURATED_MILESTONES: PublicTimelineEntry[] = [
  {
    id: 'curated-singrauli',
    yearLabel: 'Roots',
    period: 'Early Years',
    locationLabel: 'Singrauli, Madhya Pradesh',
    title: 'Growing up in a quiet industrial town',
    summary:
      'Long evenings, borrowed books, first cameras, and learning to notice stillness inside familiar places.',
    order: 10,
  },
  {
    id: 'curated-bhopal',
    yearLabel: 'Chapters',
    period: 'College Years',
    locationLabel: 'Bhopal, Madhya Pradesh',
    title: 'Lakeside roads, late-night playlists & craft',
    summary:
      'Years shaped by friendships, weekend detours, building things on the web, and discovering a taste for slow visual storytelling.',
    order: 20,
  },
  {
    id: 'curated-bengaluru',
    yearLabel: 'Now',
    period: 'Present Day',
    locationLabel: 'Bengaluru, Karnataka',
    title: 'A life in motion & this living archive',
    summary:
      'Settling into a new rhythm—collecting essays, photographs, road chapters, and recommendations in one calm, ad-free corner of the internet.',
    order: 30,
  },
];

export function TimelinePage() {
  const { data, loading } = useAsyncData(() => fetchPublicTimeline(60), []);
  const hasPublished = Boolean(data && data.length > 0);
  const milestones = hasPublished ? data! : CURATED_MILESTONES;

  if (loading) {
    return <EditorialLoadingState label="Loading timeline" rows={2} />;
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Footprints"
        title="Milestones & Chapters"
        description="A vertical trace of places lived, seasons turned, and small turning points along the road — kept coarse, calm, and personal."
      />

      <section className="max-w-[960px] mx-auto px-6 md:px-10 py-16 md:py-24">
        <div className="relative pl-8 sm:pl-12">
          {/* Continuous vertical hairline */}
          <div
            aria-hidden="true"
            className="absolute left-[7px] sm:left-[11px] top-2 bottom-2 w-px bg-black/15 dark:bg-white/15"
          />

          <ol className="space-y-12 md:space-y-16">
            {milestones.map((item, idx) => (
              <li key={item.id} className="relative">
                {/* Animated milestone dot */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scale: 0.4, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.06, 0.25), ease: EDITORIAL_EASE }}
                  className="absolute -left-8 sm:-left-12 top-2.5 flex items-center justify-center w-[15px] h-[15px] sm:w-[23px] sm:h-[23px]"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--bg)]" />
                </motion.span>

                <EditorialReveal delay={Math.min(idx * 0.05, 0.2)}>
                  <article className="bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25 transition-colors duration-300 p-6 sm:p-8 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.06em] uppercase">
                        <span className="text-[var(--accent)] font-medium">{item.yearLabel}</span>
                        {item.period && (
                          <>
                            <span className="text-[var(--border-strong)]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[var(--text-muted)]">{item.period}</span>
                          </>
                        )}
                      </div>

                      {item.locationLabel && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                          <MapPin className="w-3 h-3 text-[var(--accent)] opacity-80" aria-hidden="true" />
                          <span>{item.locationLabel}</span>
                        </span>
                      )}
                    </div>

                    <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] leading-snug text-[var(--text)]">
                      {item.title}
                    </h2>

                    {item.summary && (
                      <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
                        {item.summary}
                      </p>
                    )}
                  </article>
                </EditorialReveal>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-16 pt-8 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-[11px] text-[var(--text-muted)]">
            {hasPublished
              ? `${milestones.length} published ${milestones.length === 1 ? 'milestone' : 'milestones'} archived`
              : 'Showing curated overview milestones'}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <EditorialLinkButton to="/about" variant="secondary" size="sm">
              Read About
            </EditorialLinkButton>
            <EditorialLinkButton to="/travels" variant="ghost" size="sm">
              Explore Travels
            </EditorialLinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}
