import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { fetchPublicMedia, formatEditorialDate } from '@/lib/publicRepository';
import { useAsyncData } from '@/lib/useAsyncData';
import { EditorialReveal } from '@/components/EditorialPrimitives';
import { EditorialErrorState, EditorialLoadingState } from '@/components/EditorialStates';
import { EditorialEmptyState, PublicPageIntro } from '@/components/PublicPagePrimitives';
import { VisualLightbox, type LightboxMediaItem } from '@/components/VisualLightbox';
import type { PublicMedia } from '@/types/publicData';

const CANONICAL_ALBUMS = ['Journal', 'Travels', 'Collections', 'Featured Stories'] as const;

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

interface AlbumFilterOption {
  label: string;
  count: number;
}

function ShimmerGalleryImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const el = imgRef.current;
    setLoaded(Boolean(el && el.complete && el.naturalWidth > 0));
  }, [src]);

  return (
    <div className={`relative w-full bg-[var(--bg-subtle)] ${loaded ? '' : 'min-h-[220px]'}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--bg-subtle)] animate-pulse"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        className={`w-full h-auto block object-cover transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

export function VisualsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, retry } = useAsyncData(() => fetchPublicMedia(60), []);
  const requestedSeries = searchParams.get('series') ?? 'All';
  const [activeSeries, setActiveSeries] = useState<string>(requestedSeries);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setActiveSeries(requestedSeries);
    setLightboxIndex(null);
  }, [requestedSeries]);

  const allMedia = data ?? [];

  const filterOptions = useMemo<AlbumFilterOption[]>(() => {
    const countsByLower = new Map<string, { label: string; count: number }>();

    for (const item of allMedia) {
      const raw = item.series?.trim();
      if (!raw) continue;
      const key = raw.toLowerCase();
      const existing = countsByLower.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        countsByLower.set(key, { label: raw, count: 1 });
      }
    }

    const ordered: AlbumFilterOption[] = [{ label: 'All', count: allMedia.length }];
    const usedKeys = new Set<string>();

    for (const canonical of CANONICAL_ALBUMS) {
      const key = canonical.toLowerCase();
      const match = countsByLower.get(key);
      ordered.push({
        label: match ? match.label : canonical,
        count: match ? match.count : 0,
      });
      usedKeys.add(key);
    }

    const extras = Array.from(countsByLower.entries())
      .filter(([key]) => !usedKeys.has(key))
      .map(([, val]) => val)
      .sort((a, b) => a.label.localeCompare(b.label));

    return [...ordered, ...extras];
  }, [allMedia]);

  const activeNormalized = useMemo(() => {
    if (activeSeries === 'All') return 'All';
    const match = filterOptions.find(
      (opt) => opt.label.toLowerCase() === activeSeries.trim().toLowerCase()
    );
    return match ? match.label : activeSeries;
  }, [activeSeries, filterOptions]);

  const filtered = useMemo(() => {
    if (activeNormalized === 'All') return allMedia;
    const target = activeNormalized.toLowerCase();
    return allMedia.filter((m) => (m.series?.trim().toLowerCase() ?? '') === target);
  }, [allMedia, activeNormalized]);

  const lightboxItems = useMemo(() => filtered.map(toLightboxItem), [filtered]);

  const handleSelectSeries = (series: string) => {
    setActiveSeries(series);
    setLightboxIndex(null);
    const nextParams = new URLSearchParams(searchParams);
    if (series === 'All') {
      nextParams.delete('series');
    } else {
      nextParams.set('series', series);
    }
    setSearchParams(nextParams, { replace: true });
  };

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
            {/* Album filter pills with live counts */}
            <div
              role="tablist"
              aria-label="Filter visuals by album"
              className="flex flex-wrap items-center gap-2.5"
            >
              {filterOptions.map((option) => {
                const selected = option.label.toLowerCase() === activeNormalized.toLowerCase();
                return (
                  <button
                    key={option.label}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => handleSelectSeries(option.label)}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all duration-200 cursor-pointer ${
                      selected
                        ? 'bg-[var(--text)] text-[var(--bg)] border-[var(--text)] shadow-sm'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border)] hover:border-amber-500/40 hover:text-[var(--text)]'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${
                        selected
                          ? 'bg-[var(--bg)]/15 text-[var(--bg)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      {option.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-subtle)]/40 px-6 py-16 text-center space-y-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  {activeNormalized}
                </p>
                <p className="font-display text-2xl text-[var(--text)]">
                  No frames in this album yet
                </p>
                <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Switch back to view all published photographs and motion frames across the archive.
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectSeries('All')}
                  className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--text)] hover:border-amber-500/40 transition-colors cursor-pointer"
                >
                  Show all visuals
                </button>
              </div>
            ) : (
              /* Balanced responsive masonry grid with subtle hover captions */
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
                {filtered.map((item, idx) => (
                  <EditorialReveal
                    key={item.id}
                    delay={Math.min((idx % 6) * 0.04, 0.2)}
                    className="mb-6 break-inside-avoid"
                  >
                    <figure className="relative">
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        aria-label={`Open ${item.title}${item.series ? ` (${item.series})` : ''}`}
                        className="group relative block w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] dark:hover:border-amber-500/40 transition-colors duration-300 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
                      >
                        {item.mediaType === 'video' ? (
                          <div className="relative aspect-video">
                            <video
                              src={item.publicUrl}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white transition-colors group-hover:bg-black/20">
                              <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-black/55 backdrop-blur-sm border border-white/20">
                                <Play className="w-5 h-5 translate-x-[1px]" aria-hidden="true" />
                              </span>
                            </span>
                          </div>
                        ) : (
                          <ShimmerGalleryImage src={item.publicUrl} alt={item.altText} />
                        )}

                        {/* Subtle hover caption scrim */}
                        <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pt-12 pb-3.5 opacity-0 translate-y-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
                          <div className="flex items-end justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-display text-lg text-white leading-snug truncate">
                                {item.title}
                              </p>
                              {item.series && (
                                <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-300 mt-0.5 truncate">
                                  {item.series}
                                  {item.mediaType === 'video' ? ' · Motion' : ''}
                                </p>
                              )}
                            </div>
                          </div>
                        </figcaption>
                      </button>
                    </figure>
                  </EditorialReveal>
                ))}
              </div>
            )}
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
