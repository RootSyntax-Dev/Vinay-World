import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import { estimateReadTime, fetchHomePayload, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import {
  CinematicFrame,
  EDITORIAL_EASE,
  EditorialReveal,
  MetadataLine,
  SectionHeader,
} from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState } from '@/components/PublicPagePrimitives';
import { VisualLightbox, type LightboxMediaItem } from '@/components/VisualLightbox';
import type { PublicMedia } from '@/types/publicData';

function toLightboxItem(media: PublicMedia): LightboxMediaItem {
  return {
    id: media.id,
    title: media.title,
    mediaType: media.mediaType,
    src: media.publicUrl,
    alt: media.altText,
    caption: media.caption,
    series: media.series,
    dateLabel: formatEditorialDate(media.publishedAtIso),
    safeExif: media.exifSafe,
  };
}

export function HomePage() {
  const { data, loading, error, retry } = useAsyncData(fetchHomePayload, []);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const heroImageUrl = data?.siteConfig?.heroPublicUrl || null;

  const lightboxItems = useMemo(
    () => (data?.featuredMedia ?? []).map(toLightboxItem),
    [data?.featuredMedia]
  );

  if (loading) {
    return <EditorialLoadingState label="Loading Vinay.World archive" rows={3} />;
  }

  if (error || !data) {
    return (
      <EditorialErrorState
        title="Archive unavailable"
        description={error ?? 'Unable to load published entries right now.'}
        onRetry={retry}
      />
    );
  }

  const {
    siteConfig,
    featuredPosts,
    featuredMedia,
    featuredTravels,
    recentJournal,
    cultureRotation,
    collections,
    counts,
  } = data;

  const siteTitle = siteConfig?.siteTitle?.trim() || 'Vinay.World';
  const tagline =
    siteConfig?.tagline?.trim() ||
    'A personal digital universe and living archive for photography, travel chapters, essays, and curated culture.';

  const currently = siteConfig?.currently;
  const currentlyItems = [
    currently?.listening ? { label: 'Listening', value: currently.listening } : null,
    currently?.watching ? { label: 'Watching', value: currently.watching } : null,
    currently?.reading ? { label: 'Reading', value: currently.reading } : null,
    currently?.mood ? { label: 'State', value: currently.mood } : null,
    currently?.location.visible && currently.location.label
      ? { label: 'Region', value: currently.location.label }
      : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  const hasAnyArchive =
    featuredPosts.length > 0 ||
    featuredMedia.length > 0 ||
    featuredTravels.length > 0 ||
    recentJournal.length > 0 ||
    cultureRotation.length > 0 ||
    collections.length > 0;

  return (
    <div className="w-full">
      {/* Full-Bleed Editorial Hero: identical photo-behind-text format across mobile, tablet, and desktop */}
      {heroImageUrl ? (
        <section className="relative w-full h-[min(78svh,640px)] min-h-[480px] sm:h-[min(78svh,700px)] sm:min-h-[540px] lg:h-[calc(100dvh-4rem)] lg:min-h-[580px] lg:max-h-[860px] overflow-hidden bg-[#0b0b0d] text-[#f6f4ef] flex flex-col justify-end">
          {/* Crisp, un-washed full-bleed cover image */}
          <img
            key={heroImageUrl}
            src={heroImageUrl}
            alt={`${siteTitle} hero cover`}
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-[50%_18%]"
          />

          {/* Bottom-up vignette keeps upper portrait face 100% sharp & vivid while anchoring crisp text */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#070709]/92 via-[#070709]/45 via-[42%] to-transparent"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#070709]/68 via-[#070709]/22 to-transparent"
          />

          {/* Text & sleek pill controls positioned cleanly ON TOP of the lower frame */}
          <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-6 md:px-10 w-full pb-7 sm:pb-10 lg:pb-14">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
              className="max-w-2xl space-y-3 sm:space-y-4 lg:space-y-5"
            >
              <MetadataLine
                className="!text-white/75"
                items={[
                  'Personal Archive',
                  currently?.location.visible && currently.location.label
                    ? currently.location.label
                    : undefined,
                  currently?.updatedAt
                    ? `Updated ${formatEditorialDate(currently.updatedAt)}`
                    : undefined,
                ]}
              />
              <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl tracking-tight leading-[1.02] text-[#f6f4ef]">
                {siteTitle}
              </h1>
              <p className="text-[14px] sm:text-[15px] md:text-base lg:text-lg max-w-xl leading-relaxed text-white/85">
                {tagline}
              </p>
              <div className="pt-1.5 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3.5">
                <Link
                  to="/visuals"
                  className="group inline-flex items-center gap-2.5 pl-4.5 sm:pl-5 pr-1.5 py-1.5 rounded-full text-xs sm:text-sm font-medium tracking-[0.01em] bg-[#f6f4ef] text-[#141413] hover:bg-[#d9a441] hover:text-[#0b0b0d] shadow-lg transition-all duration-200 whitespace-nowrap"
                >
                  <span>Explore Visuals</span>
                  <span className="w-7 h-7 rounded-full bg-[#141413]/12 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  to="/travels"
                  className="group inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium border border-white/30 bg-white/10 backdrop-blur-md text-[#f6f4ef] hover:border-[#d9a441] hover:text-[#d9a441] transition-all duration-200 whitespace-nowrap"
                >
                  <span>Read Travels</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      ) : (
        /* Clean typographic fallback when no hero photo is configured */
        <section className="relative w-full min-h-[420px] sm:min-h-[480px] lg:min-h-[calc(100dvh-4rem)] flex items-center bg-[var(--bg)] text-[var(--text)] transition-colors duration-300">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-6 md:px-10 w-full py-16 lg:py-24">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
              className="max-w-3xl space-y-4 sm:space-y-5 lg:space-y-7"
            >
              <MetadataLine
                className="!text-[var(--text-muted)]"
                items={[
                  'Personal Archive',
                  currently?.location.visible && currently.location.label
                    ? currently.location.label
                    : undefined,
                  currently?.updatedAt
                    ? `Updated ${formatEditorialDate(currently.updatedAt)}`
                    : undefined,
                ]}
              />
              <h1 className="font-display font-medium text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl tracking-tight leading-[1.03] text-[var(--text)]">
                {siteTitle}
              </h1>
              <p className="text-[15px] sm:text-base md:text-lg lg:text-xl max-w-xl leading-relaxed text-[var(--text-secondary)]">
                {tagline}
              </p>
              <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3.5">
                <Link
                  to="/visuals"
                  className="group inline-flex items-center gap-2.5 pl-4.5 sm:pl-5 pr-1.5 py-1.5 rounded-full text-xs sm:text-sm font-medium tracking-[0.01em] bg-[var(--text)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] shadow-sm transition-all duration-200 whitespace-nowrap"
                >
                  <span>Explore Visuals</span>
                  <span className="w-7 h-7 rounded-full bg-[var(--bg)]/18 group-hover:bg-[var(--accent-contrast)]/18 flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  to="/travels"
                  className="group inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium border border-[var(--border-strong)]/80 glass-surface text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all duration-200 whitespace-nowrap"
                >
                  <span>Read Travels</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Below-the-fold Metadata Ledger (hidden until scroll; aligned edge-to-edge with Navbar & sections) */}
      {currentlyItems.length > 0 && (
        <section
          aria-label="Currently"
          className="w-full border-t border-b border-[var(--border)] bg-[var(--bg-subtle)]"
        >
          <div className="max-w-[1360px] mx-auto px-6 md:px-10 w-full py-10">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-0 lg:divide-x lg:divide-[var(--border)] w-full">
              {currentlyItems.map((item) => (
                <div
                  key={item.label}
                  className="lg:px-6 first:lg:pl-0 last:lg:pr-0 space-y-1.5 min-w-0"
                >
                  <p className="font-mono text-[10px] tracking-[0.1em] text-[var(--text-muted)] uppercase">
                    {item.label}
                  </p>
                  <p className="text-sm sm:text-base font-medium text-[var(--text)] leading-snug">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Calm onboarding empty state if no content is published yet */}
      {!hasAnyArchive && (
        <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
          <EditorialEmptyState
            label="Living Archive"
            title="Published chapters appear here"
            description="No public entries have been published yet. Every story, photograph, travel note, and collection starts private by default and appears here only after explicit owner approval."
            actionLabel="Browse About"
            actionTo="/about"
          />
        </section>
      )}

      {/* Featured Personal Stories */}
      {featuredPosts.length > 0 && (
        <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
          <SectionHeader
            indexLabel="01. Stories"
            title="Featured Stories"
            subtitle="Long-form reflections and milestone essays highlighted from the archive."
            action={
              <Link
                to="/journal"
                className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {counts?.posts ?? featuredPosts.length}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {featuredPosts.map((post) => (
              <Link
                key={post.id}
                to={`/stories/${encodeURIComponent(post.slug)}`}
                className="group flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all duration-200"
              >
                {post.coverPublicUrl && (
                  <CinematicFrame
                    src={post.coverPublicUrl}
                    alt={post.title}
                    aspectClass="aspect-[16/10]"
                    className="!rounded-none"
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                  />
                )}
                <div className="p-6 flex flex-col flex-1 space-y-3">
                  <MetadataLine
                    items={[
                      estimateReadTime(post.bodyMarkdown || post.summary),
                      formatEditorialDate(post.publishedAtIso),
                      ...post.tags.slice(0, 2),
                    ]}
                  />
                  <h3 className="font-display font-medium tracking-[-0.025em] text-2xl sm:text-3xl text-[var(--text)] group-hover:text-[var(--accent)] transition-colors leading-[1.08]">
                    {post.title}
                  </h3>
                  {post.summary && (
                    <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl line-clamp-3">
                      {post.summary}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors pt-2 mt-auto">
                    Read story
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </EditorialReveal>
      )}

      {/* Travel Highlights */}
      {featuredTravels.length > 0 && (
        <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
          <SectionHeader
            indexLabel="02. Travels"
            title="Travel Highlights"
            subtitle="Journey chapters organized chronologically with broad region labels and field notes."
            action={
              <Link
                to="/travels"
                className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {counts?.travels ?? featuredTravels.length}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredTravels.map((travel) => (
              <Link
                key={travel.id}
                to={`/travels/${encodeURIComponent(travel.slug)}`}
                className="group flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all duration-200"
              >
                {travel.coverPublicUrl ? (
                  <CinematicFrame
                    src={travel.coverPublicUrl}
                    alt={travel.title}
                    aspectClass="aspect-[4/5]"
                    className="!rounded-none"
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                  />
                ) : (
                  <div className="aspect-[4/5] bg-[var(--surface)] border-b border-[var(--border)] flex flex-col justify-end p-6">
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {travel.year || 'Travel chapter'}
                    </span>
                  </div>
                )}
                <div className="p-5 flex flex-col flex-1 space-y-2.5">
                  <MetadataLine items={[travel.year, travel.regionLabel, travel.countryLabel]} />
                  <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {travel.title}
                  </h3>
                  {travel.summary && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                      {travel.summary}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </EditorialReveal>
      )}

      {/* Featured Visuals */}
      {featuredMedia.length > 0 && (
        <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
          <SectionHeader
            indexLabel="03. Visuals"
            title="Visuals"
            subtitle="Location-stripped photography and motion verified before publishing."
            action={
              <Link
                to="/visuals"
                className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {counts?.media ?? featuredMedia.length}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredMedia.map((media, idx) => (
              <button
                key={media.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group text-left flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
              >
                <div className="relative overflow-hidden bg-[var(--surface)] aspect-[4/3] w-full">
                  {media.mediaType === 'video' ? (
                    <>
                      <video
                        src={media.publicUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                        <Play className="w-8 h-8" aria-hidden="true" />
                      </span>
                    </>
                  ) : (
                    <img
                      src={media.publicUrl}
                      alt={media.altText}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[50%_20%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <MetadataLine items={[media.series, formatEditorialDate(media.publishedAtIso)]} />
                  <p className="font-display text-xl text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {media.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </EditorialReveal>
      )}

      {/* Latest Journal & Culture Rotation split */}
      {(recentJournal.length > 0 || cultureRotation.length > 0) && (
        <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
            {recentJournal.length > 0 && (
              <div className="lg:col-span-7">
                <SectionHeader
                  indexLabel="04. Journal"
                  title="Latest Journal"
                  subtitle="Essays, moments, and dispatches in reverse chronological order."
                  action={
                    <Link
                      to="/journal"
                      className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore all</span>
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {counts?.journal ?? recentJournal.length}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  }
                />
                <ul className="divide-y divide-[var(--border)]">
                  {recentJournal.map((entry) => (
                    <li key={entry.id}>
                      <Link
                        to={`/journal/${encodeURIComponent(entry.slug)}`}
                        className="group block py-6 space-y-2"
                      >
                        <MetadataLine
                          items={[entry.category, formatEditorialDate(entry.publishedAtIso)]}
                        />
                        <h3 className="font-display text-2xl sm:text-3xl font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                          {entry.title}
                        </h3>
                        {entry.excerpt && (
                          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-xl">
                            {entry.excerpt}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {cultureRotation.length > 0 && (
              <div className={recentJournal.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'}>
                <SectionHeader
                  indexLabel="05. Culture"
                  title="In Rotation"
                  subtitle="Music, films, books, and games currently lingering."
                  action={
                    <Link
                      to="/culture"
                      className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore all</span>
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {counts?.culture ?? cultureRotation.length}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  }
                />
                <ul className="divide-y divide-[var(--border)]">
                  {cultureRotation.map((item) => (
                    <li key={item.id} className="py-5 space-y-1.5">
                      <MetadataLine items={[item.type, item.year]} />
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-display text-2xl font-medium text-[var(--text)]">
                          {item.title}
                        </h3>
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${item.title}`}
                            className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors shrink-0"
                          >
                            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      {item.creator && (
                        <p className="text-xs text-[var(--text-secondary)]">{item.creator}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </EditorialReveal>
      )}

      {/* Collections Preview */}
      {collections.length > 0 && (
        <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
          <SectionHeader
            indexLabel="06. Collections"
            title="Collections"
            subtitle="Themed shelves grouping books, links, tools, and visual references."
            action={
              <Link
                to="/collections"
                className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/70 font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {counts?.collections ?? collections.length}
                </span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {collections.map((shelf) => (
              <Link
                key={shelf.id}
                to={`/collections/${encodeURIComponent(shelf.slug)}`}
                className="group flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 overflow-hidden hover:border-[var(--border-strong)] hover:-translate-y-0.5 transition-all duration-200"
              >
                {shelf.coverPublicUrl && (
                  <CinematicFrame
                    src={shelf.coverPublicUrl}
                    alt={shelf.title}
                    aspectClass="aspect-[16/9]"
                    className="!rounded-none"
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-500"
                  />
                )}
                <div className="p-6 flex flex-col flex-1 space-y-3">
                  <h3 className="font-display text-3xl font-medium tracking-[-0.025em] leading-[1.08] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {shelf.title}
                  </h3>
                  {shelf.description && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {shelf.description}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors pt-2 mt-auto">
                    Open shelf
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </EditorialReveal>
      )}

      <VisualLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
