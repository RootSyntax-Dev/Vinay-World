import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { sniffImageMimeType, verifyImageExifGpsFree } from './server/exifVerify.js';
import { createSocialProxyRouter, getProxyConfigStatus } from './server/socialProxy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const ALLOWED_VERIFY_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

async function initTokenVerifier() {
  try {
    const raw = await fs.readFile(path.join(__dirname, 'firebase', 'firebase-applet-config.json'), 'utf-8');
    const cfg = JSON.parse(raw);
    if (!cfg?.projectId || cfg.projectId === 'remixed-project-id') {
      return { enabled: false, storageBucket: null };
    }
    const app = getApps().length ? getApp() : initializeApp({ projectId: cfg.projectId });
    return {
      enabled: true,
      auth: getAuth(app),
      storageBucket: cfg.storageBucket || null,
    };
  } catch {
    return { enabled: false, storageBucket: null };
  }
}

async function startServer() {
  const app = express();
  const verifier = await initTokenVerifier();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
    next();
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL?.replace(/\/+$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    res
      .type('text/plain')
      .send(
        [
          'User-agent: *',
          'Allow: /',
          'Disallow: /admin',
          'Disallow: /api/',
          `Sitemap: ${baseUrl}/sitemap.xml`,
          '',
        ].join('\n')
      );
  });

  app.get('/sitemap.xml', (req, res) => {
    const rawBase =
      process.env.APP_URL?.replace(/\/+$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const escapeXml = (s) =>
      String(s).replace(/[<>&'"]/g, (ch) => {
        switch (ch) {
          case '<': return '&lt;';
          case '>': return '&gt;';
          case '&': return '&amp;';
          case "'": return '&apos;';
          case '"': return '&quot;';
          default: return ch;
        }
      });
    const publicRoutes = [
      '/',
      '/about',
      '/timeline',
      '/visuals',
      '/travels',
      '/culture',
      '/journal',
      '/collections',
      '/socials',
    ];
    const urls = publicRoutes
      .map(
        (route) =>
          `  <url>\n    <loc>${escapeXml(`${rawBase}${route}`)}</loc>\n    <changefreq>weekly</changefreq>\n  </url>`
      )
      .join('\n');
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/config/status', (_req, res) => {
    res.json({
      exifVerifyEndpoint: verifier.enabled,
      storageBucketConfigured: Boolean(verifier.storageBucket),
      socialProxy: getProxyConfigStatus(),
    });
  });

  // Official server-side social API proxy (optional YouTube Data API & Spotify Web API).
  app.use('/api/proxy', createSocialProxyRouter());

  async function authenticateOwnerRequest(req, res) {
    if (!verifier.enabled || !verifier.auth) {
      res.status(503).json({ error: 'Token verifier is not configured.' });
      return null;
    }

    const authHeader = req.get('Authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing bearer authorization token.' });
      return null;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    let decoded;
    try {
      decoded = await verifier.auth.verifyIdToken(idToken);
    } catch {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
      return null;
    }

    if (decoded.email_verified !== true) {
      res.status(403).json({ error: 'Verified email is required.' });
      return null;
    }

    if (process.env.OWNER_EMAIL && decoded.email !== process.env.OWNER_EMAIL) {
      res.status(403).json({ error: 'Forbidden.' });
      return null;
    }

    return decoded;
  }

  // Server-side EXIF GPS verification endpoint (no IAM needed — verifies ID token only).
  app.post(
    '/api/media/verify-exif',
    express.raw({ type: ['image/*', 'application/octet-stream'], limit: MAX_IMAGE_BYTES }),
    async (req, res) => {
      const owner = await authenticateOwnerRequest(req, res);
      if (!owner) return;

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty image payload.' });
      }

      const rawContentType = (req.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
      const sniffed = sniffImageMimeType(req.body);
      const contentType =
        ALLOWED_VERIFY_MIMES.has(rawContentType)
          ? rawContentType
          : sniffed || rawContentType;

      if (!ALLOWED_VERIFY_MIMES.has(contentType)) {
        return res.status(415).json({ error: 'Unsupported image content type.' });
      }

      const result = verifyImageExifGpsFree(req.body, contentType);
      const statusCode = result.verified && result.gpsFree ? 200 : 422;
      return res.status(statusCode).json(result);
    }
  );

  // Same-origin Cloudinary URL verifier so browser CORS never blocks publishing clean images.
  app.post('/api/media/verify-exif-url', express.json({ limit: '4kb' }), async (req, res) => {
    const owner = await authenticateOwnerRequest(req, res);
    if (!owner) return;

    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return res.status(400).json({ error: 'Invalid image URL.' });
    }

    if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
      return res.status(400).json({ error: 'Only HTTPS Cloudinary asset URLs are permitted.' });
    }

    let upstream;
    try {
      upstream = await fetch(parsed.toString(), {
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      return res.status(502).json({ error: 'Unable to fetch image from Cloudinary.' });
    }

    if (!upstream.ok) {
      return res.status(502).json({ error: `Cloudinary returned HTTP ${upstream.status}.` });
    }

    const declaredLength = Number(upstream.headers.get('content-length') || 0);
    if (declaredLength > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Image exceeds the 15 MB verification limit.' });
    }

    let buf;
    try {
      buf = Buffer.from(await upstream.arrayBuffer());
    } catch {
      return res.status(502).json({ error: 'Failed to read image bytes from Cloudinary.' });
    }

    if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) {
      return res.status(400).json({ error: 'Image payload size is invalid.' });
    }

    const headerMime = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const effectiveMime = sniffImageMimeType(buf) || headerMime;
    if (!ALLOWED_VERIFY_MIMES.has(effectiveMime)) {
      return res.status(415).json({ error: 'Unsupported image format returned from Cloudinary.' });
    }

    const result = verifyImageExifGpsFree(buf, effectiveMime);
    const statusCode = result.verified && result.gpsFree ? 200 : 422;
    return res.status(statusCode).json(result);
  });

  if (isProd) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const templatePath = path.join(__dirname, 'index.html');
        let template = await fs.readFile(templatePath, 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (err) {
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Vinay.World listening on http://${HOST}:${PORT}`);
  });
}

startServer();
