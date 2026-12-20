import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { fetchPublicMedia, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal, MetadataLine } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';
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

export function VisualsPage() {
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicMedia(60), []);
  const [activeSeries, setActiveSeries] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const allMedia = data ?? [];
  const seriesList = useMemo(() => {
    const names = Array.from(new Set(allMedia.map((m) => m.series).filter(Boolean))).sort();
    return ['All', ...names];
  }, [allMedia]);

  const filtered = useMemo(
    () => (activeSeries === 'All' ? allMedia : allMedia.filter((m) => m.series === activeSeries)),
    [allMedia, activeSeries]
  );

  const lightboxItems = useMemo(() => filtered.map(toLightboxItem), [filtered]);

  if (loading) {
    return <EditorialLoadingState label="Loading visual archive" rows={3} />;
  }

  if (error) {
    return (
      <EditorialErrorState
        title="Unable to load Visuals"
        description={error}
        onRetry={retry}
      />
    );
  }

  return (
    <div className="w-full">
      <PublicPageIntro
        eyebrow="Visuals"
        title="Photographs & motion frames"
        description="Published albums and contact sheets. Every public image passes EXIF GPS verification before leaving private storage."
      />

      <section className="max-w-[1360px] mx-auto px-6 md:px-10 py-12 md:py-16 space-y-10">
        {allMedia.length === 0 ? (
          <EditorialEmptyState
            label="Gallery"
            title="No published visuals yet"
            description="Private uploads remain inaccessible to visitors. Public photographs and clips appear here once GPS-verified and approved for publishing."
            actionLabel="Return Home"
            actionTo="/"
          />
        ) : (
          <>
            {/* Album / series underline tabs */}
            {seriesList.length > 2 && (
              <div
                role="tablist"
                aria-label="Filter visuals by album"
                className="flex flex-wrap items-center gap-6 border-b border-[var(--border)]"
              >
                {seriesList.map((series) => {
                  const selected = series === activeSeries;
                  return (
                    <button
                      key={series}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveSeries(series);
                        setLightboxIndex(null);
                      }}
                      className={`pb-3.5 text-sm transition-colors cursor-pointer border-b-2 -mb-[1px] ${
                        selected
                          ? 'border-[var(--accent)] text-[var(--text)] font-medium'
                          : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      {series}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Responsive bento / masonry editorial rhythm */}
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
              {filtered.map((item, idx) => (
                <EditorialReveal
                  key={item.id}
                  delay={Math.min((idx % 6) * 0.04, 0.2)}
                  className="break-inside-avoid"
                >
                  <figure className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      className="group relative block w-full overflow-hidden bg-[var(--surface)] cursor-pointer text-left"
                    >
                      {item.mediaType === 'video' ? (
                        <div className="relative aspect-video">
                          <video
                            src={item.publicUrl}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white transition-colors group-hover:bg-black/25">
                            <Play className="w-9 h-9" aria-hidden="true" />
                          </span>
                        </div>
                      ) : (
                        <img
                          src={item.publicUrl}
                          alt={item.altText}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-auto object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
                        />
                      )}
                    </button>
                    <figcaption className="space-y-1">
                      <MetadataLine
                        items={[
                          item.series,
                          item.mediaType === 'video' ? 'Motion' : undefined,
                          formatEditorialDate(item.publishedAtIso),
                        ]}
                      />
                      <p className="font-display text-xl text-[var(--text)] leading-snug">
                        {item.title}
                      </p>
                      {item.caption && (
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.caption}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                </EditorialReveal>
              ))}
            </div>
          </>
        )}
      </section>

      <VisualLightbox
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}
