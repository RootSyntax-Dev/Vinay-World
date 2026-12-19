import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowLeft } from 'lucide-react';
import { contentAdapter } from '@/lib/contentAdapter';
import { SocialIntegrationMode, VisualCategory } from '@/types/content';
import {
  CinematicFrame,
  EditorialReveal,
  MetadataLine,
  SectionHeader,
} from '@/components/EditorialPrimitives';
import { VisualLightbox } from '@/components/VisualLightbox';

function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 md:pt-20 pb-12 border-b border-[var(--border)]">
      <div className="max-w-3xl space-y-4">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--accent)]">{eyebrow}</p>
        <h1
          className="font-display font-medium tracking-[-0.025em] leading-[1.02] text-[var(--text)]"
          style={{ fontSize: 'clamp(2.5rem, 5.5vw, 4.5rem)' }}
        >
          {title}
        </h1>
        <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
          {description}
        </p>
      </div>
    </header>
  );
}

const VISUAL_FILTERS: { id: 'all' | VisualCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: VisualCategory.Photography, label: 'Photography' },
  { id: VisualCategory.Film, label: 'Film' },
  { id: VisualCategory.BehindTheScenes, label: 'Behind the Scenes' },
];

export function VisualsPage() {
  const allVisuals = contentAdapter.getVisuals();
  const [filter, setFilter] = useState<'all' | VisualCategory>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return allVisuals;
    return allVisuals.filter((item) => item.category === filter);
  }, [allVisuals, filter]);

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Visual Archive · Phase 1 Preview"
        title="Photos & Moving Frames"
        description="A quiet gallery shell for photography, film stills, and studio notes. Select any plate to inspect it in the fullscreen lightbox. All images shown are placeholder preview frames."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-10">
        <div
          role="tablist"
          aria-label="Filter visuals by category"
          className="flex flex-wrap items-center gap-2 pb-10 border-b border-[var(--border)]"
        >
          {VISUAL_FILTERS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setFilter(tab.id);
                  setLightboxIdx(null);
                }}
                className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--text)] text-[var(--bg)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {filtered.map((item, idx) => (
            <EditorialReveal key={item.id} delay={idx * 0.04} className="group">
              <button
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="w-full text-left cursor-pointer"
              >
                <CinematicFrame
                  src={item.imageUrl}
                  alt={item.alt}
                  aspectClass="aspect-[4/3]"
                  imgClassName="group-hover:scale-[1.03]"
                />
                <div className="mt-4 space-y-1.5">
                  <MetadataLine items={[item.series, item.dateLabel]} />
                  <h2 className="font-display text-2xl font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors">
                    {item.title}
                  </h2>
                </div>
              </button>
            </EditorialReveal>
          ))}
        </div>
      </div>

      <VisualLightbox
        visuals={filtered}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(next) => setLightboxIdx(next)}
      />
    </div>
  );
}

export function TravelsPage() {
  const travels = contentAdapter.getTravels();

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Travel Chapters · Phase 1 Preview"
        title="Places Kept in Memory"
        description="Long-form editorial chapters pairing wide photography with written memories and coarse regional context. Live location and EXIF GPS data are never published."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 space-y-20">
        {travels.map((chapter, idx) => (
          <EditorialReveal key={chapter.id}>
            <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center border-b border-[var(--border)] pb-16">
              <div className={idx % 2 === 1 ? 'lg:col-span-7 lg:order-2' : 'lg:col-span-7'}>
                <CinematicFrame
                  src={chapter.coverUrl}
                  alt={chapter.alt}
                  aspectClass="aspect-[16/10]"
                />
              </div>
              <div className={`space-y-4 ${idx % 2 === 1 ? 'lg:col-span-5 lg:order-1' : 'lg:col-span-5'}`}>
                <MetadataLine
                  items={[chapter.indexLabel, chapter.regionLabel, chapter.year, chapter.durationLabel]}
                />
                <h2 className="font-display text-3xl sm:text-4xl font-medium leading-tight text-[var(--text)]">
                  {chapter.title}
                </h2>
                <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  {chapter.excerpt}
                </p>
                <p className="pt-2 font-mono text-[11px] text-[var(--text-muted)]">
                  Full interactive chapter detail connects in Phase 3.
                </p>
              </div>
            </article>
          </EditorialReveal>
        ))}
      </div>
    </div>
  );
}

export function CulturePage() {
  const items = contentAdapter.getCultureItems();

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Music, Film & Books · Phase 1 Preview"
        title="Culture & Rotation"
        description="A curated personal shelf for music, playlists, films, and reading notes. Official YouTube and Spotify iframe embeds will connect in Phase 3–5 with zero fabricated listening metrics."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {items.map((item, idx) => (
          <EditorialReveal key={item.id} delay={idx * 0.05} className="space-y-4 border-b border-[var(--border)] pb-8">
            {item.coverUrl ? (
              <CinematicFrame
                src={item.coverUrl}
                alt={item.alt ?? item.title}
                aspectClass="aspect-square"
              />
            ) : (
              <div className="aspect-square bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between p-6">
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {item.embedProvider && item.embedProvider !== 'none'
                    ? `Reserved ${item.embedProvider} embed slot`
                    : 'Editorial note'}
                </span>
                <span className="font-display text-3xl text-[var(--text)]">{item.type}</span>
              </div>
            )}
            <MetadataLine items={[item.type, item.creator, item.year]} />
            <h2 className="font-display text-2xl font-medium text-[var(--text)]">{item.title}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {item.reflection}
            </p>
          </EditorialReveal>
        ))}
      </div>
    </div>
  );
}

export function JournalPage() {
  const entries = contentAdapter.getJournalEntries();

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Journal & Dispatches · Phase 1 Preview"
        title="Daily Life & Essays"
        description="Short moments, photo dispatches, and slower essays composed in a calm reading column. Every new entry defaults to Draft until explicitly published in Phase 4."
      />

      <div className="max-w-3xl mx-auto px-6 md:px-10 pt-14 divide-y divide-[var(--border)]">
        {entries.map((entry, idx) => (
          <EditorialReveal key={entry.id} delay={idx * 0.05}>
            <article className="py-10 space-y-4">
              <MetadataLine items={[entry.category, entry.dateLabel, entry.readTime]} />
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[var(--text)]">
                {entry.title}
              </h2>
              <p className="text-[16px] leading-[1.75] text-[var(--text-secondary)]">
                {entry.excerpt}
              </p>
              <p className="font-mono text-[11px] text-[var(--text-muted)]">
                Full markdown reading view connects in Phase 3.
              </p>
            </article>
          </EditorialReveal>
        ))}
      </div>
    </div>
  );
}

export function CollectionsPage() {
  const collections = contentAdapter.getCollections();

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Personal Archives · Phase 1 Preview"
        title="Collections & Shelves"
        description="Organized digital shelves for objects, design references, soundtracks, and time capsules kept outside fast social timelines."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 grid grid-cols-1 md:grid-cols-3 gap-10">
        {collections.map((col, idx) => (
          <EditorialReveal key={col.id} delay={idx * 0.05} className="space-y-4">
            {col.coverUrl && (
              <CinematicFrame
                src={col.coverUrl}
                alt={col.alt ?? col.title}
                aspectClass="aspect-[4/3]"
              />
            )}
            <MetadataLine items={[col.indexLabel, col.itemCountLabel]} />
            <h2 className="font-display text-2xl font-medium text-[var(--text)]">{col.title}</h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {col.description}
            </p>
          </EditorialReveal>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="w-full">
      <PageIntro
        eyebrow="About · Phase 1 Placeholder"
        title="A Personal Digital Universe"
        description="Vinay.World is a living monograph for identity, travels, visual storytelling, music, and everyday archives — never a resume or commercial storefront."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14 grid grid-cols-1 lg:grid-cols-12 gap-14">
        <div className="lg:col-span-7 space-y-6 text-[16px] leading-[1.8] text-[var(--text-secondary)] max-w-2xl">
          <p>
            [Placeholder personal introduction — intentionally kept blank of invented biography. You will author and curate this manifesto privately inside the Admin Studio starting in Phase 4.]
          </p>
          <p>
            Designed around slow reading, generous negative space, and privacy-first defaults: drafts remain private until explicitly approved, public media is verified free of GPS metadata before publication, and social links point only to real profiles.
          </p>
        </div>

        <aside className="lg:col-span-5 space-y-6 border-t lg:border-t-0 lg:border-l border-[var(--border)] pt-8 lg:pt-0 lg:pl-12">
          <SectionHeader indexLabel="Architecture Status" title="Phase 1 Active" />
          <dl className="divide-y divide-[var(--border)] text-sm">
            {[
              ['Design Posture', 'Dark-first + optional light reading mode'],
              ['Content State', 'Clearly labelled [Placeholder] fixtures'],
              ['Backend & Auth', 'Deferred to Phase 2 (not configured)'],
              ['Social Feeds', 'Extensible link directory only'],
            ].map(([label, value]) => (
              <div key={label} className="py-3.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                <dt className="font-mono text-[11px] text-[var(--text-muted)]">{label}</dt>
                <dd className="text-[var(--text)]">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </div>
  );
}

export function SocialsPage() {
  const socials = contentAdapter.getSocialDirectory();

  return (
    <div className="w-full">
      <PageIntro
        eyebrow="Social Presence · Extensible Directory"
        title="Elsewhere Online"
        description="A flexible directory supporting Instagram, YouTube, Spotify, Facebook, X, TikTok, and future platforms without schema changes. Only verified profiles and official embeds are supported."
      />

      <div className="max-w-[1360px] mx-auto px-6 md:px-10 pt-14">
        <div className="divide-y divide-[var(--border)] border-b border-[var(--border)]">
          {socials.map((entry) => (
            <div
              key={entry.id}
              className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
            >
              <div className="md:col-span-4 space-y-1">
                <h2 className="font-display text-3xl font-medium text-[var(--text)]">
                  {entry.displayName}
                </h2>
                <p className="font-mono text-xs text-[var(--text-muted)]">{entry.handle}</p>
              </div>

              <div className="md:col-span-6 space-y-1">
                <MetadataLine
                  items={[
                    entry.category,
                    entry.integrationMode === SocialIntegrationMode.OfficialEmbed
                      ? 'Official Embed Ready'
                      : 'Verified Link Only',
                  ]}
                />
                <p className="text-sm text-[var(--text-secondary)]">{entry.note}</p>
              </div>

              <div className="md:col-span-2 flex md:justify-end">
                <a
                  href={entry.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-[var(--text)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                >
                  <span>Visit</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-[1360px] mx-auto px-6 md:px-10 py-32 space-y-6">
      <p className="font-mono text-xs text-[var(--text-muted)]">404</p>
      <h1 className="font-display text-5xl font-medium text-[var(--text)]">
        This page is not in the archive.
      </h1>
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-[var(--text)] hover:text-[var(--accent)] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Return Home</span>
      </Link>
    </div>
  );
}
