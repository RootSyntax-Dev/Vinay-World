import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { contentAdapter } from '@/lib/contentAdapter';
import { SocialIntegrationMode } from '@/types/content';
import { EditorialCard } from '@/components/EditorialCard';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  CinematicFrame,
  EDITORIAL_EASE,
  EditorialReveal,
  FigureCaption,
  MetadataLine,
  SectionHeader,
} from '@/components/EditorialPrimitives';

export function HomePage() {
  const spread = contentAdapter.getHomeSpread();
  const socials = contentAdapter.getSocialDirectory();
  const {
    currently,
    hero,
    featuredTravel,
    featuredVisual,
    featuredCulture,
    recentJournal,
    collectionsPreview,
  } = spread;

  return (
    <div className="w-full">
      {/* 1. Full-Bleed Cinematic Hero */}
      <section className="relative w-full min-h-[72vh] md:min-h-[82vh] flex items-end overflow-hidden bg-[#070709]">
        <motion.img
          src={hero.imageUrl}
          alt={hero.alt}
          referrerPolicy="no-referrer"
          initial={{ scale: 1.04 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.1, ease: EDITORIAL_EASE }}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070709]/92 via-[#070709]/45 to-[#070709]/25"
        />

        <div className="relative z-10 w-full max-w-[1360px] mx-auto px-6 md:px-10 pb-12 md:pb-16 pt-28">
          <div className="max-w-3xl space-y-5">
            <p className="font-mono text-[11px] tracking-[0.1em] text-[#d9a441] tabular-nums">
              {hero.eyebrow}
            </p>
            <h1
              className="font-display font-medium tracking-[-0.03em] leading-[0.95] text-[#f3f1ec]"
              style={{ fontSize: 'clamp(3.25rem, 8.5vw, 7rem)' }}
            >
              {hero.title}
            </h1>
            <p className="text-base md:text-lg leading-relaxed text-[#d7d3cb] max-w-xl">
              {hero.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-6">
              <Link
                to={hero.ctaTo}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#f3f1ec] text-[#070709] hover:bg-[#d9a441] hover:text-[#070709] transition-colors duration-200 whitespace-nowrap"
              >
                <span>{hero.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/travels"
                className="editorial-link text-sm text-[#e5e2dc] hover:text-white transition-colors whitespace-nowrap"
              >
                Read travel chapters
              </Link>
            </div>
          </div>
          <p className="mt-10 font-mono text-[11px] text-white/55">{hero.caption}</p>
        </div>
      </section>

      {/* 2. "Currently" Editorial Snapshot Strip (Location hidden unless explicitly enabled) */}
      <section className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
        <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 items-start">
            <div className="space-y-1">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--text-muted)]">
                Listening
              </p>
              <p className="text-sm text-[var(--text)] truncate">{currently.listening}</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--text-muted)]">
                Watching
              </p>
              <p className="text-sm text-[var(--text)] truncate">{currently.watching}</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--text-muted)]">
                Reading
              </p>
              <p className="text-sm text-[var(--text)] truncate">{currently.reading}</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--text-muted)]">
                {currently.location.visible && currently.location.label ? 'Region' : 'Mood'}
              </p>
              <p className="text-sm text-[var(--text)] truncate">
                {currently.location.visible && currently.location.label
                  ? currently.location.label
                  : currently.mood}
              </p>
            </div>
            <div className="col-span-2 lg:col-span-1 flex lg:justify-end items-center lg:pt-0.5">
              <ThemeToggle />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Personal Introduction (Strictly Placeholder Copy) */}
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-24">
        <EditorialReveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start pb-16 border-b border-[var(--border)]">
            <div className="lg:col-span-4 space-y-2">
              <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--text-muted)]">
                00. Introduction
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
                A Living Personal Archive
              </h2>
            </div>
            <div className="lg:col-span-8 space-y-5 max-w-2xl">
              <p className="text-lg sm:text-xl leading-relaxed text-[var(--text-secondary)]">
                [Placeholder introduction] — Vinay.World gathers travel memories, photography,
                soundtracks, daily notes, and curated collections in a calm editorial space built to
                outlast fleeting feeds.
              </p>
              <div className="flex flex-wrap items-center gap-6">
                <Link
                  to="/about"
                  className="editorial-link text-sm text-[var(--text)] hover:text-[var(--accent)] transition-colors"
                >
                  Read the full introduction
                </Link>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  Personal copy added privately in Phase 4
                </span>
              </div>
            </div>
          </div>
        </EditorialReveal>
      </section>

      {/* 4. Asymmetric Curated Spread: Travel Highlights, Featured Visuals & Culture */}
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pt-20 md:pt-24">
        <EditorialReveal>
          <SectionHeader
            indexLabel="01. Selected Spread"
            title="Travels & Featured Visuals"
            action={
              <Link
                to="/travels"
                className="editorial-link text-sm text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                All travel chapters
              </Link>
            }
          />
        </EditorialReveal>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Lead Feature: Travel Highlight */}
          <EditorialReveal className="lg:col-span-7 group">
            <Link to="/travels" className="block">
              <figure>
                <CinematicFrame
                  src={featuredTravel.coverUrl}
                  alt={featuredTravel.alt}
                  aspectClass="aspect-[4/5] sm:aspect-[3/4] lg:aspect-[4/5]"
                  imgClassName="group-hover:scale-[1.025]"
                />
                <FigureCaption
                  text={`${featuredTravel.indexLabel} — ${featuredTravel.title}`}
                />
              </figure>
              <div className="mt-5 space-y-3 max-w-xl">
                <MetadataLine
                  items={[
                    featuredTravel.indexLabel,
                    featuredTravel.regionLabel,
                    featuredTravel.year,
                    featuredTravel.durationLabel,
                  ]}
                />
                <h3 className="font-display text-3xl sm:text-4xl font-medium leading-tight tracking-[-0.02em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                  {featuredTravel.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  {featuredTravel.excerpt}
                </p>
              </div>
            </Link>
          </EditorialReveal>

          {/* Secondary Stack: Featured Visual + Culture Rotation */}
          <div className="lg:col-span-5 flex flex-col gap-12 lg:pt-12">
            <EditorialReveal delay={0.08}>
              <EditorialCard
                to="/visuals"
                imageUrl={featuredVisual.imageUrl}
                imageAlt={featuredVisual.alt}
                aspectClass="aspect-[4/3]"
                meta={['Visual Archive', featuredVisual.series, featuredVisual.dateLabel]}
                title={featuredVisual.title}
                description={featuredVisual.caption}
              />
            </EditorialReveal>

            <div className="border-t border-[var(--border)] pt-10">
              <EditorialReveal delay={0.14} className="group">
                <Link to="/culture" className="grid grid-cols-12 gap-5 items-center">
                  <div className="col-span-5">
                    {featuredCulture.coverUrl && (
                      <CinematicFrame
                        src={featuredCulture.coverUrl}
                        alt={featuredCulture.alt ?? featuredCulture.title}
                        aspectClass="aspect-square"
                        imgClassName="group-hover:scale-[1.04]"
                      />
                    )}
                  </div>
                  <div className="col-span-7 space-y-2">
                    <MetadataLine items={[featuredCulture.type, 'In Rotation']} />
                    <h3 className="font-display text-2xl font-medium leading-snug text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                      {featuredCulture.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                      {featuredCulture.reflection}
                    </p>
                  </div>
                </Link>
              </EditorialReveal>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Memories & Journal Dispatches */}
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pt-24 md:pt-28">
        <EditorialReveal>
          <SectionHeader
            indexLabel="02. Featured Memories"
            title="Notes From Everyday Life"
            action={
              <Link
                to="/journal"
                className="editorial-link text-sm text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                Open journal
              </Link>
            }
          />
        </EditorialReveal>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <EditorialReveal className="lg:col-span-5">
            {spread.featuredJournal.coverUrl && (
              <figure>
                <CinematicFrame
                  src={spread.featuredJournal.coverUrl}
                  alt={spread.featuredJournal.alt ?? spread.featuredJournal.title}
                  aspectClass="aspect-[4/3]"
                />
                <FigureCaption text="Placeholder study for the Journal & Memories section." />
              </figure>
            )}
          </EditorialReveal>

          <div className="lg:col-span-7 divide-y divide-[var(--border)] border-b border-[var(--border)]">
            {recentJournal.map((entry, idx) => (
              <EditorialReveal key={entry.id} delay={idx * 0.05}>
                <Link
                  to="/journal"
                  className="group py-7 first:pt-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-2 max-w-xl">
                    <MetadataLine items={[entry.category, entry.dateLabel, entry.readTime]} />
                    <h3 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.015em] text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                      {entry.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {entry.excerpt}
                    </p>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 mt-1 text-[var(--text-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-1 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Personal Collections Gateway */}
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pt-24 md:pt-28">
        <EditorialReveal>
          <SectionHeader
            indexLabel="03. Curated Shelves"
            title="Collections & Archives"
            action={
              <Link
                to="/collections"
                className="editorial-link text-sm text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                View all shelves
              </Link>
            }
          />
        </EditorialReveal>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-10">
          {collectionsPreview.map((col, idx) => (
            <EditorialReveal key={col.id} delay={idx * 0.06}>
              <EditorialCard
                to="/collections"
                imageUrl={col.coverUrl}
                imageAlt={col.alt ?? col.title}
                aspectClass="aspect-[4/3]"
                meta={[col.indexLabel, col.itemCountLabel]}
                title={col.title}
                description={col.description}
              />
            </EditorialReveal>
          ))}
        </div>
      </section>

      {/* 7. Social Presence Preview (Extensible Directory — Zero Fake Feeds) */}
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 pt-24 md:pt-28">
        <EditorialReveal>
          <SectionHeader
            indexLabel="04. Elsewhere Online"
            title="Social Presence"
            action={
              <Link
                to="/socials"
                className="editorial-link text-sm text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                Open directory
              </Link>
            }
          />
        </EditorialReveal>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
          {socials.map((entry) => (
            <a
              key={entry.id}
              href={entry.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group py-6 border-b border-[var(--border)] flex items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-display text-2xl font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                  {entry.displayName}
                </p>
                <MetadataLine
                  items={[
                    entry.handle,
                    entry.integrationMode === SocialIntegrationMode.OfficialEmbed
                      ? 'Embed ready'
                      : 'Link only',
                  ]}
                />
              </div>
              <ArrowUpRight
                className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors shrink-0"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
