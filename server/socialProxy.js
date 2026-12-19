import express from 'express';

const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_ID_RE = /^(PL|UU|OL|RD|FL)[a-zA-Z0-9_-]{10,64}$/;
const YOUTUBE_CHANNEL_ID_RE = /^UC[a-zA-Z0-9_-]{20,30}$/;
const SPOTIFY_TYPE_SET = new Set(['track', 'album', 'playlist']);
const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{15,32}$/;

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX_ENTRIES = 120;
const UPSTREAM_TIMEOUT_MS = 6_000;

/**
 * Simple bounded in-memory sliding-window rate limiter per client IP.
 */
export function createRateLimiter({ windowMs = RATE_WINDOW_MS, max = RATE_MAX_REQUESTS } = {}) {
  const hits = new Map();

  return function rateLimit(req, res, next) {
    const ip = (req.ip || req.socket?.remoteAddress || 'unknown').toString();
    const now = Date.now();
    const cutoff = now - windowMs;

    const existing = hits.get(ip) || [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Rate limit exceeded. Please wait before trying again.',
        retryAfterSeconds: retryAfterSec,
      });
    }

    recent.push(now);
    hits.set(ip, recent);

    // Opportunistic cleanup so memory stays bounded.
    if (hits.size > 500) {
      for (const [key, list] of hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) hits.delete(key);
      }
    }

    next();
  };
}

function createTtlCache({ ttlMs = CACHE_TTL_MS, maxEntries = CACHE_MAX_ENTRIES } = {}) {
  const store = new Map();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return null;
      }
      return entry.value;
    },
    set(key, value) {
      if (store.size >= maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) store.delete(oldestKey);
      }
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
    },
  };
}

function safeHttpsThumb(url) {
  if (typeof url !== 'string') return null;
  return url.startsWith('https://') ? url : null;
}

export function getProxyConfigStatus(env = process.env) {
  return {
    youtubeApiConfigured: Boolean(env.YOUTUBE_API_KEY && env.YOUTUBE_API_KEY.trim().length > 0),
    spotifyApiConfigured: Boolean(
      env.SPOTIFY_CLIENT_ID &&
        env.SPOTIFY_CLIENT_ID.trim().length > 0 &&
        env.SPOTIFY_CLIENT_SECRET &&
        env.SPOTIFY_CLIENT_SECRET.trim().length > 0
    ),
    embedsAlwaysAvailable: true,
  };
}

export function createSocialProxyRouter({ fetchImpl = fetch, env = process.env } = {}) {
  const router = express.Router();
  const cache = createTtlCache();
  let spotifyToken = { value: null, expiresAt: 0 };

  router.use(createRateLimiter());

  router.get('/status', (_req, res) => {
    res.json(getProxyConfigStatus(env));
  });

  async function getSpotifyAppToken() {
    const now = Date.now();
    if (spotifyToken.value && now < spotifyToken.expiresAt - 30_000) {
      return spotifyToken.value;
    }

    const clientId = env.SPOTIFY_CLIENT_ID?.trim();
    const clientSecret = env.SPOTIFY_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) return null;

    const basic = Buffer.from(`${clientId}:${clientSecret}`, 'utf-8').toString('base64');
    const resp = await fetchImpl('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!resp.ok) {
      throw new Error(`spotify_token_http_${resp.status}`);
    }

    const json = await resp.json();
    const expiresInMs = Math.max(60, Number(json.expires_in) || 3600) * 1000;
    spotifyToken = {
      value: json.access_token,
      expiresAt: now + expiresInMs,
    };
    return spotifyToken.value;
  }

  async function fetchYouTube(endpointPath, params) {
    const apiKey = env.YOUTUBE_API_KEY?.trim();
    if (!apiKey) {
      return { status: 503, body: { configured: false, provider: 'youtube', error: 'YouTube Data API key is not configured on the server.' } };
    }

    const url = new URL(`https://www.googleapis.com/youtube/v3/${endpointPath}`);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
    url.searchParams.set('key', apiKey);

    try {
      const resp = await fetchImpl(url.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!resp.ok) {
        const status = resp.status === 404 ? 404 : resp.status === 403 ? 429 : 502;
        return {
          status,
          body: {
            provider: 'youtube',
            error:
              status === 429
                ? 'YouTube API quota exceeded or key restricted.'
                : 'Unable to fetch metadata from YouTube API.',
          },
        };
      }
      return { status: 200, body: await resp.json() };
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      return {
        status: isTimeout ? 504 : 502,
        body: { provider: 'youtube', error: isTimeout ? 'YouTube API timed out.' : 'YouTube API request failed.' },
      };
    }
  }

  // GET /api/proxy/youtube/video?id=XXXXXXXXXXX
  router.get('/youtube/video', async (req, res) => {
    const id = String(req.query.id || '').trim();
    if (!YOUTUBE_VIDEO_ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid YouTube video ID.' });
    }

    const cacheKey = `yt:video:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const result = await fetchYouTube('videos', { part: 'snippet', id });
    if (result.status !== 200) return res.status(result.status).json(result.body);

    const item = result.body?.items?.[0];
    if (!item?.snippet) {
      return res.status(404).json({ error: 'YouTube video not found.' });
    }

    const payload = {
      provider: 'youtube',
      kind: 'video',
      id,
      title: item.snippet.title || '',
      subtitle: item.snippet.channelTitle || '',
      description: String(item.snippet.description || '').slice(0, 280),
      thumbnailUrl: safeHttpsThumb(
        item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url
      ),
      externalUrl: `https://www.youtube.com/watch?v=${id}`,
    };
    cache.set(cacheKey, payload);
    return res.json(payload);
  });

  // GET /api/proxy/youtube/playlist?id=PL...
  router.get('/youtube/playlist', async (req, res) => {
    const id = String(req.query.id || '').trim();
    if (!YOUTUBE_PLAYLIST_ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid YouTube playlist ID.' });
    }

    const cacheKey = `yt:playlist:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const result = await fetchYouTube('playlists', { part: 'snippet,contentDetails', id });
    if (result.status !== 200) return res.status(result.status).json(result.body);

    const item = result.body?.items?.[0];
    if (!item?.snippet) {
      return res.status(404).json({ error: 'YouTube playlist not found.' });
    }

    const payload = {
      provider: 'youtube',
      kind: 'playlist',
      id,
      title: item.snippet.title || '',
      subtitle: item.snippet.channelTitle || '',
      description: String(item.snippet.description || '').slice(0, 280),
      itemCount: Number(item.contentDetails?.itemCount) || 0,
      thumbnailUrl: safeHttpsThumb(
        item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url
      ),
      externalUrl: `https://www.youtube.com/playlist?list=${id}`,
    };
    cache.set(cacheKey, payload);
    return res.json(payload);
  });

  // GET /api/proxy/youtube/channel?id=UC...
  router.get('/youtube/channel', async (req, res) => {
    const id = String(req.query.id || '').trim();
    if (!YOUTUBE_CHANNEL_ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid YouTube channel ID.' });
    }

    const cacheKey = `yt:channel:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const result = await fetchYouTube('channels', { part: 'snippet', id });
    if (result.status !== 200) return res.status(result.status).json(result.body);

    const item = result.body?.items?.[0];
    if (!item?.snippet) {
      return res.status(404).json({ error: 'YouTube channel not found.' });
    }

    const payload = {
      provider: 'youtube',
      kind: 'channel',
      id,
      title: item.snippet.title || '',
      subtitle: item.snippet.customUrl || '',
      description: String(item.snippet.description || '').slice(0, 280),
      thumbnailUrl: safeHttpsThumb(
        item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url
      ),
      externalUrl: `https://www.youtube.com/channel/${id}`,
    };
    cache.set(cacheKey, payload);
    return res.json(payload);
  });

  // GET /api/proxy/spotify/:type/:id
  router.get('/spotify/:type/:id', async (req, res) => {
    const type = String(req.params.type || '').trim().toLowerCase();
    const id = String(req.params.id || '').trim();

    if (!SPOTIFY_TYPE_SET.has(type) || !SPOTIFY_ID_RE.test(id)) {
      return res.status(400).json({ error: 'Invalid Spotify type or resource ID.' });
    }

    if (!getProxyConfigStatus(env).spotifyApiConfigured) {
      return res.status(503).json({
        configured: false,
        provider: 'spotify',
        error: 'Spotify API credentials are not configured on the server.',
      });
    }

    const cacheKey = `sp:${type}:${id}`;
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    try {
      const token = await getSpotifyAppToken();
      if (!token) {
        return res.status(503).json({ configured: false, provider: 'spotify', error: 'Spotify credentials unavailable.' });
      }

      const resp = await fetchImpl(`https://api.spotify.com/v1/${type}s/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });

      if (resp.status === 404) {
        return res.status(404).json({ error: `Spotify ${type} not found.` });
      }
      if (!resp.ok) {
        return res.status(502).json({ error: 'Unable to fetch metadata from Spotify API.' });
      }

      const data = await resp.json();
      const subtitle =
        type === 'playlist'
          ? data.owner?.display_name || ''
          : Array.isArray(data.artists)
            ? data.artists.map((a) => a.name).filter(Boolean).join(', ')
            : '';

      const thumb =
        type === 'track'
          ? safeHttpsThumb(data.album?.images?.[0]?.url)
          : safeHttpsThumb(data.images?.[0]?.url);

      const tracksPreview =
        type === 'playlist' && Array.isArray(data.tracks?.items)
          ? data.tracks.items
              .slice(0, 5)
              .map((entry) => entry?.track?.name)
              .filter((name) => typeof name === 'string')
          : type === 'album' && Array.isArray(data.tracks?.items)
            ? data.tracks.items
                .slice(0, 5)
                .map((t) => t?.name)
                .filter((name) => typeof name === 'string')
            : [];

      const payload = {
        provider: 'spotify',
        kind: type,
        id,
        title: data.name || '',
        subtitle,
        description: typeof data.description === 'string' ? data.description.slice(0, 280) : '',
        thumbnailUrl: thumb,
        externalUrl: safeHttpsThumb(data.external_urls?.spotify) || `https://open.spotify.com/${type}/${id}`,
        tracksPreview,
      };
      cache.set(cacheKey, payload);
      return res.json(payload);
    } catch (err) {
      const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      return res.status(isTimeout ? 504 : 502).json({
        provider: 'spotify',
        error: isTimeout ? 'Spotify API timed out.' : 'Spotify API request failed.',
      });
    }
  });

  return router;
}
