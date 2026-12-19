import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  fetchSocialProxyMetadata,
  parseOfficialEmbed,
  type SocialProxyMetadata,
} from '@/lib/socialEmbeds';

interface OfficialMediaEmbedProps {
  provider: 'youtube' | 'spotify' | 'none';
  embedId?: string | null;
  title: string;
  showMetadataFallback?: boolean;
}

/**
 * Renders official privacy-respecting iframe embeds ONLY when provider and ID/URL pass strict allowlist checks.
 * Supports YouTube videos & playlists plus Spotify tracks, albums, playlists, episodes, and shows.
 * Never fabricates playback widgets or scrapes third-party pages.
 */
export function OfficialMediaEmbed({
  provider,
  embedId,
  title,
  showMetadataFallback = false,
}: OfficialMediaEmbedProps) {
  const spec = parseOfficialEmbed(provider, embedId);
  if (!spec) {
    if (showMetadataFallback && embedId && provider !== 'none') {
      return (
        <div className="border border-[var(--border)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-muted)]">
          Embed preview unavailable — check that the {provider === 'youtube' ? 'YouTube video/playlist' : 'Spotify track/album/playlist'} ID or official URL is valid.
        </div>
      );
    }
    return null;
  }

  if (spec.provider === 'youtube') {
    return (
      <div className={`relative w-full ${spec.heightClass} bg-[var(--surface)] border border-[var(--border)] overflow-hidden`}>
        <iframe
          src={spec.iframeSrc}
          title={title}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation"
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
      <iframe
        src={spec.iframeSrc}
        title={title}
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        className={`w-full ${spec.heightClass} border-0`}
      />
    </div>
  );
}

/**
 * Optional server-proxied metadata card for verified_api mode.
 * Silently renders nothing if optional API credentials are absent or the upstream call fails.
 */
export function VerifiedSocialMetadataCard({
  provider,
  embedId,
}: {
  provider: 'youtube' | 'spotify' | 'none';
  embedId?: string | null;
}) {
  const [meta, setMeta] = useState<SocialProxyMetadata | null>(null);
  const spec = parseOfficialEmbed(provider, embedId);

  useEffect(() => {
    if (!spec) {
      setMeta(null);
      return;
    }
    let cancelled = false;
    void fetchSocialProxyMetadata(spec).then((data) => {
      if (!cancelled) setMeta(data);
    });
    return () => {
      cancelled = true;
    };
  }, [spec?.provider, spec?.kind, spec?.id]);

  if (!meta) return null;

  return (
    <a
      href={meta.externalUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col sm:flex-row gap-4 border border-[var(--border)] bg-[var(--bg-subtle)] p-4 hover:border-[var(--accent)] transition-colors"
    >
      {meta.thumbnailUrl && (
        <div className="w-full sm:w-28 aspect-video sm:aspect-square shrink-0 overflow-hidden bg-[var(--surface)]">
          <img
            src={meta.thumbnailUrl}
            alt={meta.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--text-muted)]">
            {meta.provider} · {meta.kind}
            {typeof meta.itemCount === 'number' ? ` · ${meta.itemCount} items` : ''}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0" aria-hidden="true" />
        </div>
        <p className="font-display text-xl text-[var(--text)] truncate">{meta.title}</p>
        {meta.subtitle && <p className="text-xs text-[var(--text-secondary)] truncate">{meta.subtitle}</p>}
        {meta.tracksPreview && meta.tracksPreview.length > 0 && (
          <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
            {meta.tracksPreview.join(' · ')}
          </p>
        )}
      </div>
    </a>
  );
}
