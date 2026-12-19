import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { verifyImageExifGpsFree } from './server/exifVerify.js';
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

  // Server-side EXIF GPS verification endpoint (no IAM needed — verifies ID token only).
  app.post(
    '/api/media/verify-exif',
    express.raw({ type: ['image/*'], limit: MAX_IMAGE_BYTES }),
    async (req, res) => {
      if (!verifier.enabled || !verifier.auth) {
        return res.status(503).json({ error: 'Token verifier is not configured.' });
      }

      const authHeader = req.get('Authorization') || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing bearer authorization token.' });
      }

      const idToken = authHeader.slice('Bearer '.length).trim();
      let decoded;
      try {
        decoded = await verifier.auth.verifyIdToken(idToken);
      } catch {
        return res.status(401).json({ error: 'Invalid or expired authentication token.' });
      }

      if (decoded.email_verified !== true) {
        return res.status(403).json({ error: 'Verified email is required.' });
      }

      // Optional additional server-side email pin when OWNER_EMAIL env var is configured.
      if (process.env.OWNER_EMAIL && decoded.email !== process.env.OWNER_EMAIL) {
        return res.status(403).json({ error: 'Forbidden.' });
      }

      const contentType = (req.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_VERIFY_MIMES.has(contentType)) {
        return res.status(415).json({ error: 'Unsupported image content type.' });
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty image payload.' });
      }

      const result = verifyImageExifGpsFree(req.body, contentType);
      const statusCode = result.verified && result.gpsFree ? 200 : 422;
      return res.status(statusCode).json(result);
    }
  );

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
