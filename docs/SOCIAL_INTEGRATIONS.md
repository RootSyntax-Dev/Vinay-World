# Vinay.World — Social Media Integrations Guide

Vinay.World uses **official, officially supported integrations only**. No scraping, no fabricated follower counts, and no fake activity feeds are used anywhere in the application.

## 1. Zero-Credential Official Embeds (Always Available)

These work immediately without any API key or OAuth login:

- **YouTube Video Embed** (`https://www.youtube-nocookie.com/embed/{videoId}`)
  - Accepted in Admin Studio: 11-character video ID or any official `youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`, or `youtube.com/embed/...` URL.
- **YouTube Playlist Embed** (`https://www.youtube-nocookie.com/embed/videoseries?list={playlistId}`)
  - Accepted in Admin Studio: `playlist/PL...`, raw `PL...` / `UU...` / `OL...`, or `https://www.youtube.com/playlist?list=...`.
- **Spotify Track / Album / Playlist / Episode / Show Embed** (`https://open.spotify.com/embed/{type}/{id}?theme=0`)
  - Accepted in Admin Studio: `track/{id}`, `album/{id}`, `playlist/{id}`, or full `https://open.spotify.com/{type}/{id}` URL.
- **YouTube Channel Links & Public Spotify Playlist Links**
  - Stored as validated `https://` links in the `socials` directory.

## 2. Optional Server-Side Metadata APIs (`/api/proxy/*`)

API keys are strictly **server-only** environment variables (never prefix with `VITE_`). Requests are validated with strict ID regex allowlists, cached for 10 minutes, capped with a 6-second timeout, and rate-limited to **30 requests/minute per IP**.

When keys are not configured, `/api/proxy/*` returns HTTP `503` cleanly and the public site silently omits optional metadata cards while keeping official embeds and links working.

### YouTube Data API v3 (`YOUTUBE_API_KEY`)
1. Open Google Cloud Console and select your project.
2. Enable **YouTube Data API v3**.
3. Create an API key and restrict it to **YouTube Data API v3** only (and server IP if deploying to a fixed host).
4. Set `YOUTUBE_API_KEY` in your server environment (never in client code or Git).

Endpoints exposed:
- `GET /api/proxy/status`
- `GET /api/proxy/youtube/video?id={11-char-id}`
- `GET /api/proxy/youtube/playlist?id={playlist-id}`
- `GET /api/proxy/youtube/channel?id={UC-channel-id}`

### Spotify Web API (`SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`)
1. Open the Spotify Developer Dashboard and create an app.
2. Copy the **Client ID** and **Client Secret**.
3. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` in your server environment.
4. The Express proxy exchanges them via the official **Client Credentials** flow and caches the token in memory.

Endpoint exposed:
- `GET /api/proxy/spotify/{track|album|playlist}/{id}`

### Optional Future Spotify OAuth (Private Account Data Only)
Public playlists, albums, tracks, and embeds do **not** require user OAuth. If you later choose to display private Spotify data (such as recently played tracks):
1. Configure a redirect URI in the Spotify Developer Dashboard matching `SPOTIFY_OAUTH_REDIRECT_URI`.
2. Use the Authorization Code flow with PKCE and `state` CSRF protection.
3. Limit scopes strictly to the minimum needed (for example, `user-read-recently-played`), and store refresh tokens encrypted server-side only for the owner account.

## 3. Manual Social Directory Platforms

Platforms that restrict third-party APIs or require intrusive app reviews are intentionally maintained as clean, manually curated profile links in `/admin/socials`:

- Instagram
- Facebook
- X
- TikTok
- Any future custom platform (via the `platformKey` field without schema changes)

## 4. What Is Intentionally Excluded
- Web scraping or unofficial private API wrappers
- Fake follower counts, views, or engagement metrics
- Fabricated activity streams
- Forced connections to every platform
