import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  fetchPublicTravelBySlug,
  fetchPublicTravels,
  formatEditorialDate,
} from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { CinematicFrame, EditorialHeroCover, FigureCaption } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { AdjacentNav, EditorialEmptyState, ReadingProgressBar } from '@/components/PublicPagePrimitives';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { SafeMarkdown } from '@/components/SafeMarkdown';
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

export function TravelDetailPage() {
  const { slug = '' } = useParams();
  const { data, loading, error, retry } = useAsyncData(
    async () => {
      const [detail, allChapters] = await Promise.all([
        fetchPublicTravelBySlug(slug),
        fetchPublicTravels(40).catch(() => []),
      ]);
      if (!detail) return null;
      const idx = allChapters.findIndex((c) => c.slug === detail.chapter.slug);
      return {
        ...detail,
        prevChapter: idx > 0 ? allChapters[idx - 1] : null,
        nextChapter: idx >= 0 && idx < allChapters.length - 1 ? allChapters[idx + 1] : null,
      };
    },
    [slug]
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const galleryItems = useMemo(() => {
    if (!data) return [];
    const seen = new Set<string>();
    const list: PublicMedia[] = [];
    for (const block of data.blocks) {
      for (const id of block.mediaIds) {
        if (seen.has(id)) continue;
        const m = data.mediaById[id];
        if (m) {
          seen.add(id);
          list.push(m);
        }
      }
    }
    return list;
  }, [data]);

  const lightboxItems = useMemo(() => galleryItems.map(toLightboxItem), [galleryItems]);
  const indexById = useMemo(() => {
    const map = new Map<string, number>();
    galleryItems.forEach((m, idx) => map.set(m.id, idx));
    return map;
  }, [galleryItems]);

  if (loading) {
    return <EditorialLoadingState label="Loading travel chapter" rows={2} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load chapter"
        description={error}
        onRetry={retry}
      />
    );
  }

  if (!data) {
    return (
      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-20">
        <EditorialEmptyState
          label="Not found"
          title="Travel chapter unavailable"
          description="This chapter may not exist yet or remains private."
          actionLabel="Back to Travels"
          actionTo="/travels"
        />
      </section>
    );
  }

  const { chapter, blocks, mediaById } = data;

  return (
    <article className="w-full">
      <ReadingProgressBar />
      <EditorialHeroCover
        backLink={
          <Link
            to="/travels"
            className="inline-flex items-center gap-2 font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All travel chapters
          </Link>
        }
        actions={<CopyLinkButton />}
        metadataItems={[
          chapter.regionLabel,
          chapter.countryLabel,
          chapter.year,
          formatEditorialDate(chapter.publishedAtIso),
        ]}
        title={chapter.title}
        subtitle={chapter.summary}
        coverUrl={chapter.coverPublicUrl}
      />

      <div className="max-w-4xl mx-auto px-6 sm:px-8 pb-16 pt-10 border-t border-[var(--border)] space-y-14">
        {blocks.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] max-w-3xl mx-auto">
            No story blocks have been added to this published chapter yet.
          </p>
        ) : (
          (() => {
            let proseSectionCount = 0;
            return blocks.map((block) => {
              if (block.type === 'prose') {
                proseSectionCount += 1;
                const sectionNumber = String(proseSectionCount).padStart(2, '0');
                return (
                  <section
                    key={block.id}
                    className={`max-w-[68ch] mx-auto space-y-5 ${
                      proseSectionCount > 1 ? 'pt-10 border-t border-[var(--border)]' : ''
                    }`}
                  >
                    {block.caption && (
                      <header className="space-y-1.5">
                        <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--accent)] tabular-nums">
                          {sectionNumber}
                        </p>
                        <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.025em] leading-[1.1] text-[var(--text)]">
                          {block.caption}
                        </h2>
                      </header>
                    )}
                    <SafeMarkdown content={block.content} />
                  </section>
                );
              }

              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={block.id}
                    className="max-w-[68ch] mx-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/60 px-6 sm:px-10 py-8 sm:py-10 text-center space-y-4"
                  >
                    <span
                      aria-hidden="true"
                      className="block font-display text-4xl leading-none text-[var(--accent)]/70"
                    >
                      “
                    </span>
                    <p className="font-display italic text-2xl sm:text-3xl leading-snug text-[var(--text)]">
                      {block.content}
                    </p>
                    {block.caption && (
                      <footer className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--text-muted)] pt-1">
                        — {block.caption}
                      </footer>
                    )}
                  </blockquote>
                );
              }

              if (block.type === 'note') {
                return (
                  <aside
                    key={block.id}
                    className="max-w-[68ch] mx-auto rounded-r-xl border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-subtle)]/70 p-6 space-y-2.5"
                  >
                    <p className="font-mono text-[10px] tracking-[0.14em] text-[var(--accent)] uppercase">
                      {block.caption || 'Field Note'}
                    </p>
                    <p className="text-[15px] leading-[1.75] text-[var(--text-secondary)]">
                      {block.content}
                    </p>
                  </aside>
                );
              }

              const blockMedia = block.mediaIds
                .map((id) => mediaById[id])
                .filter((m): m is PublicMedia => Boolean(m));

              if (block.type === 'image' && blockMedia[0]) {
                const m = blockMedia[0];
                const idx = indexById.get(m.id) ?? 0;
                return (
                  <figure key={block.id} className="max-w-5xl mx-auto">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group block w-full cursor-pointer text-left rounded-xl overflow-hidden border border-[var(--border)] hover:border-[var(--border-strong)] transition-colors"
                    >
                      <CinematicFrame
                        src={m.publicUrl}
                        alt={m.altText}
                        aspectClass="aspect-[16/10]"
                        className="!rounded-none"
                        imgClassName="group-hover:scale-[1.02]"
                      />
                    </button>
                    {(block.caption || m.caption) && (
                      <FigureCaption text={block.caption || m.caption} />
                    )}
                  </figure>
                );
              }

              if (block.type === 'gallery' && blockMedia.length > 0) {
                return (
                  <figure key={block.id} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {blockMedia.map((m) => {
                        const idx = indexById.get(m.id) ?? 0;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setLightboxIndex(idx)}
                            className="group block w-full text-left cursor-pointer rounded-xl overflow-hidden border border-[var(--border)] hover:border-[var(--border-strong)] transition-colors"
                          >
                            <CinematicFrame
                              src={m.publicUrl}
                              alt={m.altText}
                              aspectClass="aspect-[4/3]"
                              className="!rounded-none"
                              imgClassName="group-hover:scale-[1.03]"
                            />
                          </button>
                        );
                      })}
                    </div>
                    {block.caption && <FigureCaption text={block.caption} />}
                  </figure>
                );
              }

              return null;
            });
          })()
        )}
        <AdjacentNav
          prev={
            data.prevChapter
              ? {
                  label: 'Previous',
                  title: data.prevChapter.title,
                  subtitle: [data.prevChapter.regionLabel, data.prevChapter.year].filter(Boolean).join(' · '),
                  to: `/travels/${encodeURIComponent(data.prevChapter.slug)}`,
                }
              : null
          }
          next={
            data.nextChapter
              ? {
                  label: 'Next',
                  title: data.nextChapter.title,
                  subtitle: [data.nextChapter.regionLabel, data.nextChapter.year].filter(Boolean).join(' · '),
                  to: `/travels/${encodeURIComponent(data.nextChapter.slug)}`,
                }
              : null
          }
        />
      </div>

      <VisualLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </article>
  );
}
