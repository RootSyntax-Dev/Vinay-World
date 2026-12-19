const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const SPOTIFY_EMBED_REGEX = /^(track|album|playlist|episode|show)\/[a-zA-Z0-9]{15,32}$/;

interface OfficialMediaEmbedProps {
  provider: 'youtube' | 'spotify' | 'none';
  embedId?: string | null;
  title: string;
}

/**
 * Renders official privacy-respecting iframe embeds ONLY when provider and ID pass strict allowlist checks.
 * Never fabricates playback widgets or scrapes third-party pages.
 */
export function OfficialMediaEmbed({ provider, embedId, title }: OfficialMediaEmbedProps) {
  if (!embedId || provider === 'none') return null;
  const trimmed = embedId.trim();

  if (provider === 'youtube' && YOUTUBE_ID_REGEX.test(trimmed)) {
    return (
      <div className="relative w-full aspect-video bg-[var(--surface)] border border-[var(--border)] overflow-hidden">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${trimmed}`}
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

  if (provider === 'spotify' && SPOTIFY_EMBED_REGEX.test(trimmed)) {
    return (
      <div className="w-full overflow-hidden border border-[var(--border)] bg-[var(--surface)]">
        <iframe
          src={`https://open.spotify.com/embed/${trimmed}?theme=0`}
          title={title}
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="w-full h-[152px] border-0"
        />
      </div>
    );
  }

  return null;
}
