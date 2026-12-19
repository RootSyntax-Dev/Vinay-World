import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { createSocialProxyRouter, getProxyConfigStatus } from '../server/socialProxy.js';

async function withServer(router, fn) {
  const app = express();
  app.use('/api/proxy', router);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('getProxyConfigStatus detects missing vs configured credentials without leaking values', () => {
  const empty = getProxyConfigStatus({});
  assert.deepEqual(empty, {
    youtubeApiConfigured: false,
    spotifyApiConfigured: false,
    embedsAlwaysAvailable: true,
  });

  const configured = getProxyConfigStatus({
    YOUTUBE_API_KEY: 'yt-secret',
    SPOTIFY_CLIENT_ID: 'sp-id',
    SPOTIFY_CLIENT_SECRET: 'sp-secret',
  });
  assert.equal(configured.youtubeApiConfigured, true);
  assert.equal(configured.spotifyApiConfigured, true);
  assert.equal(JSON.stringify(configured).includes('yt-secret'), false);
  assert.equal(JSON.stringify(configured).includes('sp-secret'), false);
});

test('proxy rejects invalid IDs with 400 and returns 503 when credentials are missing', async () => {
  const router = createSocialProxyRouter({ env: {} });
  await withServer(router, async (base) => {
    const statusRes = await fetch(`${base}/api/proxy/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.youtubeApiConfigured, false);
    assert.equal(statusBody.spotifyApiConfigured, false);

    // Invalid YouTube ID (SSRF / path injection attempt)
    const badYt = await fetch(`${base}/api/proxy/youtube/video?id=https://evil.test`);
    assert.equal(badYt.status, 400);

    // Valid YouTube ID but missing API key -> 503
    const missingYt = await fetch(`${base}/api/proxy/youtube/video?id=dQw4w9WgXcQ`);
    assert.equal(missingYt.status, 503);

    // Invalid Spotify type -> 400
    const badSp = await fetch(`${base}/api/proxy/spotify/user/37i9dQZF1DXcBWIGoYBM5M`);
    assert.equal(badSp.status, 400);

    // Valid Spotify playlist but missing credentials -> 503
    const missingSp = await fetch(`${base}/api/proxy/spotify/playlist/37i9dQZF1DXcBWIGoYBM5M`);
    assert.equal(missingSp.status, 503);
  });
});

test('proxy returns sanitized metadata on mocked upstream success and handles upstream 404/failure', async () => {
  const mockFetch = async (url) => {
    if (url.includes('youtube/v3/videos') && url.includes('dQw4w9WgXcQ')) {
      return new Response(
        JSON.stringify({
          items: [
            {
              snippet: {
                title: 'Sample Video',
                channelTitle: 'Sample Channel',
                description: 'A clean test description.',
                thumbnails: { high: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg' } },
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('youtube/v3/playlists')) {
      return new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('Upstream error', { status: 500 });
  };

  const router = createSocialProxyRouter({
    env: { YOUTUBE_API_KEY: 'test-only-key' },
    fetchImpl: mockFetch,
  });

  await withServer(router, async (base) => {
    const okRes = await fetch(`${base}/api/proxy/youtube/video?id=dQw4w9WgXcQ`);
    assert.equal(okRes.status, 200);
    const data = await okRes.json();
    assert.equal(data.title, 'Sample Video');
    assert.equal(data.thumbnailUrl, 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    assert.equal(data.externalUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');

    const notFoundRes = await fetch(`${base}/api/proxy/youtube/playlist?id=PL1234567890abcdef`);
    assert.equal(notFoundRes.status, 404);
  });
});

test('proxy enforces per-IP rate limiting with 429', async () => {
  const router = createSocialProxyRouter({ env: {} });
  await withServer(router, async (base) => {
    let saw429 = false;
    for (let i = 0; i < 35; i += 1) {
      const res = await fetch(`${base}/api/proxy/status`);
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true);
  });
});
