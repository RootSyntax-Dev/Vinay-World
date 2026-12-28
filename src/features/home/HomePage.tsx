import { useEffect, useMemo, useState } from 'react';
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
import { EditorialLinkButton } from '@/components/EditorialButton';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, SocialPlatformIcon } from '@/components/PublicPagePrimitives';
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
  const [heroOrientation, setHeroOrientation] = useState<'none' | 'loading' | 'portrait' | 'landscape'>(
    'none'
  );

  const applyHeroOrientation = (width: number, height: number) => {
    if (width > 0 && height > 0) {
      setHeroOrientation(height > width ? 'portrait' : 'landscape');
    }
  };

  useEffect(() => {
    if (!heroImageUrl) {
      setHeroOrientation('none');
      return;
    }
    let cancelled = false;
    setHeroOrientation('loading');
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      if (cancelled) return;
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        setHeroOrientation(probe.naturalHeight > probe.naturalWidth ? 'portrait' : 'landscape');
      } else {
        setHeroOrientation('none');
      }
    };
    probe.onerror = () => {
      if (!cancelled) setHeroOrientation('none');
    };
    probe.src = heroImageUrl;
    if (probe.complete && probe.naturalWidth > 0 && probe.naturalHeight > 0) {
      setHeroOrientation(probe.naturalHeight > probe.naturalWidth ? 'portrait' : 'landscape');
    }
    return () => {
      cancelled = true;
    };
  }, [heroImageUrl]);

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
    socials,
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

  const showLandscapeHero = Boolean(heroImageUrl) && heroOrientation === 'landscape';
  const showPortraitHero = Boolean(heroImageUrl) && heroOrientation === 'portrait';

  const hasAnyArchive =
    featuredPosts.length > 0 ||
    featuredMedia.length > 0 ||
    featuredTravels.length > 0 ||
    recentJournal.length > 0 ||
    cultureRotation.length > 0 ||
    collections.length > 0;

  return (
    <div className="w-full">
      {/* Full-Screen Above-the-Fold Hero (strictly fills viewport minus 4rem sticky header) */}
      <section
        className={`relative w-full min-h-[calc(100dvh-4rem)] flex items-center overflow-hidden transition-colors duration-300 ${
          showLandscapeHero
            ? 'bg-[#f6f4ef] text-[#141413] dark:bg-[#070709] dark:text-[#f3f1ec]'
            : 'bg-[var(--bg)] text-[var(--text)]'
        }`}
      >
        {/* Case B: Landscape / Wide full-bleed background with left-to-right readability scrim */}
        {showLandscapeHero && heroImageUrl && (
          <div className="absolute inset-0">
            <img
              key={heroImageUrl}
              src={heroImageUrl}
              alt={`${siteTitle} hero cover`}
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              onLoad={(e) =>
                applyHeroOrientation(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)
              }
              className="w-full h-full object-cover object-[50%_20%] opacity-95 dark:opacity-80 transition-opacity duration-500"
            />
            {/* Light theme scrim: nuanced gradient so the photograph stays rich and clear */}
            <div
              aria-hidden="true"
              className="dark:hidden absolute inset-0 bg-gradient-to-b from-[#f6f4ef]/65 via-[#f6f4ef]/45 to-[#f6f4ef]/75 md:bg-gradient-to-r md:from-[#f6f4ef]/78 md:via-[#f6f4ef]/42 md:to-[#f6f4ef]/10"
            />
            <div
              aria-hidden="true"
              className="dark:hidden absolute inset-0 bg-gradient-to-t from-[#f6f4ef]/30 via-transparent to-[#f6f4ef]/10"
            />
            {/* Dark theme scrim: rich obsidian readability gradient */}
            <div
              aria-hidden="true"
              className="hidden dark:block absolute inset-0 bg-gradient-to-r from-[#070709]/92 via-[#070709]/58 to-transparent"
            />
            <div
              aria-hidden="true"
              className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#070709]/70 via-transparent to-[#070709]/25"
            />
          </div>
        )}

        <div className="relative z-10 max-w-[1360px] mx-auto px-6 md:px-10 w-full py-12 sm:py-16 lg:py-20">
          {showPortraitHero && heroImageUrl ? (
            /* Case A: Portrait / Vertical Hero — Balanced 2-Column Editorial Split */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
                className="lg:col-span-7 space-y-6 lg:space-y-8"
              >
                <MetadataLine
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
                <h1 className="font-display font-medium text-5xl sm:text-6xl lg:text-7xl xl:text-8xl tracking-tight leading-[1.03] text-[var(--text)]">
                  {siteTitle}
                </h1>
                <p className="text-lg sm:text-xl lg:text-2xl max-w-2xl leading-relaxed text-[var(--text-secondary)]">
                  {tagline}
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <EditorialLinkButton to="/visuals" size="lg" className="group">
                    Explore Visuals
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                  </EditorialLinkButton>
                  <EditorialLinkButton to="/travels" variant="secondary" size="lg">
                    Read Travels
                  </EditorialLinkButton>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.08, ease: EDITORIAL_EASE }}
                className="lg:col-span-5"
              >
                <div className="w-full max-w-md lg:max-w-full mx-auto aspect-[3/4] max-h-[72vh] rounded-2xl overflow-hidden shadow-2xl border border-black/10 dark:border-white/10 bg-[var(--surface)]">
                  <img
                    key={heroImageUrl}
                    src={heroImageUrl}
                    alt={`${siteTitle} hero cover`}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onLoad={(e) =>
                      applyHeroOrientation(
                        e.currentTarget.naturalWidth,
                        e.currentTarget.naturalHeight
                      )
                    }
                    className="block w-full h-full object-cover object-top"
                  />
                </div>
              </motion.div>
            </div>
          ) : (
            /* Case B (Landscape overlay text) & Case C (No hero image — commanding typographic hero) */
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
              className="max-w-4xl space-y-6 lg:space-y-8"
            >
              <MetadataLine
                className={
                  showLandscapeHero
                    ? '!text-[#1c1b18] font-medium dark:!text-neutral-300 dark:font-normal'
                    : '!text-[var(--text-muted)]'
                }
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
              <h1
                className={`font-display font-medium text-5xl sm:text-6xl lg:text-7xl xl:text-8xl tracking-tight leading-[1.03] ${
                  showLandscapeHero
                    ? 'text-[#141413] dark:text-[#f3f1ec]'
                    : 'text-[var(--text)]'
                }`}
              >
                {siteTitle}
              </h1>
              <p
                className={`text-lg sm:text-xl lg:text-2xl max-w-2xl leading-relaxed ${
                  showLandscapeHero
                    ? 'text-[#1c1b18] font-medium dark:text-neutral-200 dark:font-normal'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tagline}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <EditorialLinkButton
                  to="/visuals"
                  size="lg"
                  className={`group ${
                    showLandscapeHero
                      ? '!bg-[#141413] !text-[#f6f4ef] hover:!bg-[#a65c20] hover:!text-[#faf8f4] dark:!bg-[#f3f1ec] dark:!text-[#070709] dark:hover:!bg-[#d9a86c] dark:hover:!text-[#070709]'
                      : ''
                  }`}
                >
                  Explore Visuals
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </EditorialLinkButton>
                <EditorialLinkButton
                  to="/travels"
                  variant="secondary"
                  size="lg"
                  className={
                    showLandscapeHero
                      ? '!border-[#141413]/45 !text-[#141413] bg-[#f6f4ef]/80 backdrop-blur-[2px] hover:!border-[#a65c20] hover:!text-[#a65c20] dark:!border-white/30 dark:!text-[#f3f1ec] dark:bg-black/25 dark:hover:!border-[#d9a86c] dark:hover:!text-[#d9a86c]'
                      : ''
                  }
                >
                  Read Travels
                </EditorialLinkButton>
              </div>
            </motion.div>
          )}
        </div>
      </section>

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
            indexLabel="01 // STORIES"
            title="Featured Stories"
            subtitle="Long-form reflections and milestone essays highlighted from the archive."
            action={
              <Link
                to="/journal"
                className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
                className="group flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 overflow-hidden hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                      {estimateReadTime(post.bodyMarkdown || post.summary)}
                    </span>
                    <MetadataLine
                      items={[formatEditorialDate(post.publishedAtIso), ...post.tags.slice(0, 2)]}
                    />
                  </div>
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
            indexLabel="02 // TRAVELS"
            title="Travel Highlights"
            subtitle="Journey chapters organized chronologically with broad region labels and field notes."
            action={
              <Link
                to="/travels"
                className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
                className="group flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 overflow-hidden hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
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
                  <div className="flex flex-wrap items-center gap-2">
                    {travel.year && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                        {travel.year}
                      </span>
                    )}
                    <MetadataLine items={[travel.regionLabel, travel.countryLabel]} />
                  </div>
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
            indexLabel="03 // VISUALS"
            title="Visuals"
            subtitle="Location-stripped photography and motion verified before publishing."
            action={
              <Link
                to="/visuals"
                className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
                className="group text-left flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 overflow-hidden hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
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
                  <div className="flex flex-wrap items-center gap-2">
                    {media.series && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] text-[var(--text-secondary)]">
                        {media.series}
                      </span>
                    )}
                    <MetadataLine items={[formatEditorialDate(media.publishedAtIso)]} />
                  </div>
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
                  indexLabel="04 // JOURNAL"
                  title="Latest Journal"
                  subtitle="Essays, moments, and dispatches in reverse chronological order."
                  action={
                    <Link
                      to="/journal"
                      className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore all</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
                  indexLabel="05 // CULTURE"
                  title="In Rotation"
                  subtitle="Music, films, books, and games currently lingering."
                  action={
                    <Link
                      to="/culture"
                      className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Explore all</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
            indexLabel="06 // COLLECTIONS"
            title="Collections"
            subtitle="Themed shelves grouping books, links, tools, and visual references."
            action={
              <Link
                to="/collections"
                className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all</span>
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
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
                className="group flex flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]/50 overflow-hidden hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:-translate-y-0.5 transition-all duration-200"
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

      {/* Socials Directory Preview */}
      <EditorialReveal className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-28">
        <SectionHeader
          indexLabel="07 // ELSEWHERE"
          title="Elsewhere"
          subtitle="Verified official profiles across the web."
          action={
            <Link
              to="/socials"
              className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 hover:text-[var(--text)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore all</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface)] text-[10px] tabular-nums text-[var(--text)]">
                {counts?.socials ?? socials.length}
              </span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          }
        />
        {socials.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-2">
            {socials.slice(0, 8).map((social) => (
              <a
                key={social.id}
                href={social.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 py-5 border-b border-[var(--border)] hover:border-[var(--accent)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <SocialPlatformIcon
                    platformKey={social.platformKey}
                    className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text)] truncate">
                      {social.displayName}
                    </p>
                    {social.handle && (
                      <p className="font-mono text-[11px] text-[var(--text-muted)] truncate">
                        {social.handle}
                      </p>
                    )}
                  </div>
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                  aria-hidden="true"
                />
              </a>
            ))}
          </div>
        ) : (
          <p className="mt-8 text-sm text-[var(--text-secondary)]">
            Official profile links appear here once added and enabled in the directory.
          </p>
        )}
      </EditorialReveal>

      <VisualLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
