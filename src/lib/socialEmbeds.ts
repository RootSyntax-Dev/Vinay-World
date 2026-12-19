export const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
export const YOUTUBE_PLAYLIST_ID_REGEX = /^(PL|UU|OL|RD|FL)[a-zA-Z0-9_-]{10,64}$/;
export const YOUTUBE_CHANNEL_ID_REGEX = /^UC[a-zA-Z0-9_-]{20,30}$/;
export const SPOTIFY_EMBED_REGEX = /^(track|album|playlist|episode|show)\/[a-zA-Z0-9]{15,32}$/;

export interface ParsedEmbedSpec {
  provider: 'youtube' | 'spotify';
  kind: 'video' | 'playlist' | 'track' | 'album' | 'episode' | 'show';
  id: string;
  canonicalEmbedId: string;
  iframeSrc: string;
  externalUrl: string;
  heightClass: string;
}

/**
 * Strictly validates a canonical embed ID or official YouTube / Spotify URL.
 * Returns null for broken, non-HTTPS, or unsupported inputs (zero arbitrary iframes).
 */
export function parseOfficialEmbed(
  provider: 'youtube' | 'spotify' | 'none',
  rawInput?: string | null
): ParsedEmbedSpec | null {
  if (!rawInput || provider === 'none') return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (provider === 'youtube') {
    // Canonical forms: 11-char video ID, "playlist/<PL...>", or raw PL.../UU.../OL...
    if (YOUTUBE_VIDEO_ID_REGEX.test(trimmed)) {
      return {
        provider: 'youtube',
        kind: 'video',
        id: trimmed,
        canonicalEmbedId: trimmed,
        iframeSrc: `https://www.youtube-nocookie.com/embed/${trimmed}`,
        externalUrl: `https://www.youtube.com/watch?v=${trimmed}`,
        heightClass: 'aspect-video',
      };
    }

    const strippedPlaylist = trimmed.startsWith('playlist/')
      ? trimmed.slice('playlist/'.length)
      : trimmed;
    if (YOUTUBE_PLAYLIST_ID_REGEX.test(strippedPlaylist)) {
      return {
        provider: 'youtube',
        kind: 'playlist',
        id: strippedPlaylist,
        canonicalEmbedId: `playlist/${strippedPlaylist}`,
        iframeSrc: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(strippedPlaylist)}`,
        externalUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(strippedPlaylist)}`,
        heightClass: 'aspect-video',
      };
    }

    // Official URL parsing fallback
    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'https:') return null;
      const host = url.hostname.replace(/^www\./, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = url.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
        if (YOUTUBE_VIDEO_ID_REGEX.test(id)) {
          return parseOfficialEmbed('youtube', id);
        }
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
        const listParam = url.searchParams.get('list');
        if (listParam && YOUTUBE_PLAYLIST_ID_REGEX.test(listParam) && url.pathname.includes('/playlist')) {
          return parseOfficialEmbed('youtube', `playlist/${listParam}`);
        }
        const vParam = url.searchParams.get('v');
        if (vParam && YOUTUBE_VIDEO_ID_REGEX.test(vParam)) {
          return parseOfficialEmbed('youtube', vParam);
        }
        if (url.pathname.startsWith('/embed/')) {
          const id = url.pathname.slice('/embed/'.length).split('/')[0] ?? '';
          if (YOUTUBE_VIDEO_ID_REGEX.test(id)) {
            return parseOfficialEmbed('youtube', id);
          }
        }
        if (url.pathname.startsWith('/shorts/')) {
          const id = url.pathname.slice('/shorts/'.length).split('/')[0] ?? '';
          if (YOUTUBE_VIDEO_ID_REGEX.test(id)) {
            return parseOfficialEmbed('youtube', id);
          }
        }
        if (listParam && YOUTUBE_PLAYLIST_ID_REGEX.test(listParam)) {
          return parseOfficialEmbed('youtube', `playlist/${listParam}`);
        }
      }
    } catch {
      return null;
    }

    return null;
  }

  if (provider === 'spotify') {
    if (SPOTIFY_EMBED_REGEX.test(trimmed)) {
      const [kind, id] = trimmed.split('/') as [
        'track' | 'album' | 'playlist' | 'episode' | 'show',
        string,
      ];
      return {
        provider: 'spotify',
        kind,
        id,
        canonicalEmbedId: `${kind}/${id}`,
        iframeSrc: `https://open.spotify.com/embed/${kind}/${id}?theme=0`,
        externalUrl: `https://open.spotify.com/${kind}/${id}`,
        heightClass: kind === 'playlist' || kind === 'album' ? 'h-[352px]' : 'h-[152px]',
      };
    }

    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'https:') return null;
      if (url.hostname.toLowerCase() !== 'open.spotify.com') return null;
      const parts = url.pathname.split('/').filter(Boolean);
      // Support optional intl prefix like /intl-en/track/<id>
      const offset = parts[0]?.startsWith('intl-') ? 1 : 0;
      const kind = parts[offset] ?? '';
      const id = parts[offset + 1] ?? '';
      const candidate = `${kind}/${id}`;
      if (SPOTIFY_EMBED_REGEX.test(candidate)) {
        return parseOfficialEmbed('spotify', candidate);
      }
    } catch {
      return null;
    }

    return null;
  }

  return null;
}

export interface SocialProxyMetadata {
  provider: 'youtube' | 'spotify';
  kind: string;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnailUrl: string | null;
  externalUrl: string;
  itemCount?: number;
  tracksPreview?: string[];
}

export interface SocialProxyStatus {
  youtubeApiConfigured: boolean;
  spotifyApiConfigured: boolean;
  embedsAlwaysAvailable: boolean;
}

export async function fetchSocialProxyStatus(): Promise<SocialProxyStatus> {
  try {
    const resp = await fetch('/api/proxy/status', { cache: 'no-store' });
    if (!resp.ok) {
      return { youtubeApiConfigured: false, spotifyApiConfigured: false, embedsAlwaysAvailable: true };
    }
    return (await resp.json()) as SocialProxyStatus;
  } catch {
    return { youtubeApiConfigured: false, spotifyApiConfigured: false, embedsAlwaysAvailable: true };
  }
}

export async function fetchSocialProxyMetadata(
  spec: ParsedEmbedSpec
): Promise<SocialProxyMetadata | null> {
  const endpoint =
    spec.provider === 'youtube'
      ? `/api/proxy/youtube/${spec.kind}?id=${encodeURIComponent(spec.id)}`
      : `/api/proxy/spotify/${spec.kind}/${encodeURIComponent(spec.id)}`;

  try {
    const resp = await fetch(endpoint);
    if (!resp.ok) return null;
    return (await resp.json()) as SocialProxyMetadata;
  } catch {
    return null;
  }
}

export const SOCIAL_PLATFORM_PRESETS = [
  { key: 'youtube', displayName: 'YouTube', category: 'Video & Audio', supportsEmbed: true, placeholderUrl: 'https://www.youtube.com/@handle' },
  { key: 'spotify', displayName: 'Spotify', category: 'Video & Audio', supportsEmbed: true, placeholderUrl: 'https://open.spotify.com/user/handle' },
  { key: 'instagram', displayName: 'Instagram', category: 'Visual & Social', supportsEmbed: false, placeholderUrl: 'https://www.instagram.com/handle' },
  { key: 'facebook', displayName: 'Facebook', category: 'Visual & Social', supportsEmbed: false, placeholderUrl: 'https://www.facebook.com/handle' },
  { key: 'x', displayName: 'X', category: 'Visual & Social', supportsEmbed: false, placeholderUrl: 'https://x.com/handle' },
  { key: 'tiktok', displayName: 'TikTok', category: 'Video & Audio', supportsEmbed: false, placeholderUrl: 'https://www.tiktok.com/@handle' },
  { key: 'custom', displayName: 'Custom Platform', category: 'Directory', supportsEmbed: false, placeholderUrl: 'https://' },
] as const;
