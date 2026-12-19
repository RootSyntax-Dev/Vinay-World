# Vinay.World — Launch Readiness & Architecture Report (Phase 6)

> **Status:** Phase 6 complete. Not published. No paid cloud infrastructure (e.g., Firebase Storage Blaze billing) has been enabled. `README.md` remains untouched (`# Vinay-World`).

---

## 1. Final Project Architecture

Vinay.World is a single-owner neo-editorial personal digital universe built as a React + TypeScript + Vite SPA served behind a hardened Node.js/Express server, backed by Firebase Authentication, Cloud Firestore (named database), and Firebase Storage (when enabled by the owner).

### Technology Stack
- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons, React Router v7, `react-markdown`.
- **Server:** Express 4 (`server.js`) serving Vite middleware in development and static `dist/` in production, plus token-verified EXIF verification, rate-limited social metadata proxy, dynamic `robots.txt` / `sitemap.xml`, and security headers.
- **Database & Auth:** Firebase Authentication (Google Sign-In, single-owner bootstrap via `admins/{uid}`) and Cloud Firestore using the named database `ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3` (never `(default)`).
- **Storage Vault:** Designed for Firebase Storage bucket `stable-invention-h3x0l.firebasestorage.app` with private-vault vs. public-published prefix separation (`firebase/storage.rules` + `firebase/storage.cors.json`).

### Directory Layout
```text
/
├── index.html                        # Base HTML, OpenGraph, Twitter Card, Schema.org WebSite JSON-LD
├── server.js                         # Express server, headers, robots.txt, sitemap.xml, APIs, SPA host
├── server/
│   ├── exifVerify.js                 # Server-side binary EXIF GPS verification (fail-closed)
│   └── socialProxy.js                # Rate-limited /api/proxy/* connectors for YouTube & Spotify APIs
├── firebase/
│   ├── firestore.rules               # Deployed Firestore security rules (ESLint clean)
│   ├── firestore.rules.test.ts       # Emulator rules test suite (run locally with Java)
│   ├── storage.rules                 # Firebase Storage rules (private vault zero-token enforcement)
│   ├── storage.cors.json             # Bucket CORS config for authenticated getBlob() previews
│   ├── firebase-applet-config.json   # Firebase web app config & named database ID
│   ├── firebase-blueprint.json       # Firestore schema blueprint
│   └── security_spec.md              # Threat model & security invariants
├── .env.example                      # Server-only optional environment variable template
├── tests/
│   ├── security.test.mjs             # EXIF GPS verifier & security logic unit tests
│   └── socialProxy.test.mjs          # Social proxy validation, caching, rate limit tests
├── docs/
│   ├── FIREBASE_SETUP.md             # Out-of-band owner bootstrap & Storage setup guide
│   ├── SOCIAL_INTEGRATIONS.md        # YouTube/Spotify API & embed configuration guide
│   ├── bootstrap-owner.example.mjs   # Offline Admin SDK bootstrap script example
│   └── LAUNCH_READINESS.md           # This report
└── src/
    ├── app/                          # App.tsx (lazy routes, SEO manager, skip link), AuthContext, ThemeContext
    ├── assets/images/                # Local editorial photography assets
    ├── components/                   # Header, Footer, SafeMarkdown, OfficialMediaEmbed, RouteSeoManager, primitives
    ├── features/
    │   ├── home/                     # /
    │   ├── about/                    # /about
    │   ├── visuals/                  # /visuals (masonry gallery + lightbox)
    │   ├── travels/                  # /travels & /travels/:slug
    │   ├── culture/                  # /culture
    │   ├── journal/                  # /journal & /journal/:slug
    │   ├── collections/              # /collections & /collections/:slug
    │   ├── socials/                  # /socials
    │   ├── sections/                 # NotFoundPage (*)
    │   └── admin/                    # Lazy-loaded /admin/* Studio (auth gate + 13 views)
    ├── lib/                          # Firebase init, repositories, validators, EXIF utils, storage adapter, social embeds, export
    ├── styles/                       # Tailwind v4 design tokens (dark-first obsidian + optional warm-paper light)
    └── types/                        # Public and Admin TypeScript domain types
```

### Runtime Flow
- **Public Visitors:** Read-only access to Firestore documents strictly filtered by `visibility == 'published'` and `status == 'active'` (plus `isVisible == true` on `socials`). Zero visitor login required.
- **Owner Admin (`/admin/*`):** Lazy-loaded chunk separated from the public entry bundle, guarded by Google Sign-In + server-verified `admins/{uid}` check with a dedicated Unauthorized Access page.
- **Private vs. Public Media:** All uploads default to `draft` inside a private Storage path with zero download tokens and authenticated `getBlob()` previews (revoking Object URLs on close/unmount). Publishing requires server-side EXIF GPS verification (`POST /api/media/verify-exif`) before promotion.

---

## 2. Completed Feature Checklist (Phases 1–6)

- [x] **Phase 1 — Frontend Foundation**
  - Dark-first obsidian (`#070709`) theme with optional warm-paper (`#f6f4ef`) light reading mode.
  - `Cormorant Garamond` / `DM Sans` / `IBM Plex Mono` typographic hierarchy and hairline editorial grid.
  - Three-zone header, responsive mobile navigation, footer, and reusable editorial primitives.
  - Preserved `README.md` untouched.
- [x] **Phase 2 — Firebase & Security**
  - Firebase web app provisioned and named Firestore database configured (`ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3`).
  - Deployed `firebase/firestore.rules` (exact `hasOnly(...)` allowlists, owner-only writes, public read restricted to published/active).
  - Authored `firebase/storage.rules`, `firebase/storage.cors.json`, `docs/FIREBASE_SETUP.md`, and `docs/bootstrap-owner.example.mjs`.
  - Built fail-closed `POST /api/media/verify-exif` binary verifier requiring a verified Firebase ID token.
  - Created `firebase/security_spec.md` and `tests/security.test.mjs`.
- [x] **Phase 3 — Public Website (11 Routes)**
  - Home (`/`), About (`/about`), Visuals (`/visuals` with masonry gallery & lightbox supporting keyboard nav and mobile swipe).
  - Travels (`/travels` & `/travels/:slug`), Culture (`/culture`), Journal (`/journal` & `/journal/:slug`).
  - Collections (`/collections` & `/collections/:slug`), Socials (`/socials`), and 404 fallback.
  - Live Firestore-backed footer social links and safe Markdown rendering (`react-markdown`).
- [x] **Phase 4 — Private Admin Studio (`/admin/*`)**
  - Protected owner-only Google Sign-In gate + Unauthorized Access screen; global footer hidden on `/admin/*`.
  - 13 views: Overview, Site Config (Homepage + Currently + manual coarse location picker rejecting raw GPS coordinates), Posts, About, Journal, Travels (+ nested `blocks`), Culture, Collections (+ nested `items`), Media Library (private vault upload, `getBlob()` preview, EXIF GPS verify, promote/demote), Socials, Privacy, Trash (30-day recovery window + cascading `deletionQueue`), and Export & Backup (JSON, Markdown, SHA-256 media manifest).
  - Custom confirmation dialogs and toasts (zero `window.alert` / `window.confirm` / `window.prompt`).
- [x] **Phase 5 — Social Media Integrations**
  - Official YouTube (video & playlist) and Spotify (track, album, playlist, episode, show) iframe embeds requiring zero API keys.
  - Optional server-side Express proxy under `/api/proxy/*` (`status`, `youtube/video`, `youtube/playlist`, `youtube/channel`, `spotify/:type/:id`) with sliding-window rate limiting (30 req/min/IP → `429` + `Retry-After`), 10-min TTL cache, 6s upstream timeout, and strict regex ID validation.
  - Flexible Socials directory supporting Instagram, Facebook, X, TikTok, YouTube, Spotify, and custom future platforms.
  - `.env.example` and `docs/SOCIAL_INTEGRATIONS.md`.
- [x] **Phase 6 — Performance, SEO & Launch Readiness**
  - Route-level `React.lazy()` + `<Suspense>` code splitting separating `/admin/*` from public visitors.
  - Rollup `manualChunks` (`vendor-firebase`, `vendor-motion`, `vendor-react`, `vendor-markdown`).
  - `fetchPriority="high"` on the Home hero image.
  - Full OpenGraph, Twitter Card, and Schema.org `WebSite` JSON-LD in `index.html`, plus dynamic per-route metadata via `RouteSeoManager.tsx` (`noindex, nofollow` on `/admin/*` and 404).
  - Dynamic `/robots.txt` (disallowing `/admin` and `/api/`) and XML-escaped `/sitemap.xml` (8 public top-level routes only).
  - Accessible skip-to-main-content link (`#main-content`) and `Permissions-Policy` security header.

---

## 3. Verification & Test Results (Measured)

| Check | Result |
| --- | --- |
| `compile_applet` (`vite build`) | **Passed** |
| `lint_applet` (`tsc --noEmit && node --check server.js`) | **Passed** |
| `node --test tests/security.test.mjs tests/socialProxy.test.mjs` | **12/12 passed** |
| `npx eslint firebase/firestore.rules` | **0 errors, 0 warnings** |
| `bun audit` | **0 vulnerabilities (521 packages checked)** |
| Static security grep (`dangerouslySetInnerHTML`, `innerHTML`, `window.alert/confirm/prompt`, `navigator.geolocation`, hardcoded keys) | **Clean** (1 JSDoc comment match in `AdminPrimitives.tsx:155` only) |
| Live HTTP route & API check (15 public/admin routes + `/api/health`, `/api/config/status`, `/api/proxy/status`) | **All `200 OK`** |
| Unauthenticated `POST /api/media/verify-exif` | **`401 Unauthorized`** |
| `/robots.txt` & `/sitemap.xml` | **`200 OK`** (`/admin` and `/api/` disallowed; 8 public top-level URLs) |
| Security response headers verified | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), camera=(), microphone=()` |

### Production Bundle Breakdown (`dist/assets/`, 4.1 MB total uncompressed)
- **Shared vendor chunks:** `vendor-firebase` (`1.4M`), `vendor-react` (`534K`), `vendor-motion` (`463K`), `vendor-markdown` (`437K`).
- **Static media:** `hero_alpine_dusk_1797660017556.jpg` (`680K`).
- **Admin Studio (lazy, owner-only):** `AdminAuthGate` (`310K`).
- **Public entry & styles:** `index.js` (`99K`), `EditorialButton` (`93K`), `index.css` (`60K`).
- **Public route chunks:** `OfficialMediaEmbed` (`11K`), `TravelDetailPage` (`8.2K`), `CulturePage` (`7.9K`), `JournalPage` (`7.2K`), `SocialsPage` (`6.9K`), `TravelsPage` (`6.3K`), `VisualsPage` (`5.6K`), `AboutPage` (`5.0K`), `CollectionDetailPage` (`4.0K`), `JournalDetailPage` (`4.0K`), `CollectionsPage` (`3.4K`), `SafeMarkdown` (`1.5K`), `NotFoundPage` (`654B`).

---

## 4. Known Limitations

1. **Owner bootstrap not yet executed:** The initial `admins/{uid}` document must be provisioned out-of-band by the owner (see `docs/FIREBASE_SETUP.md` and `docs/bootstrap-owner.example.mjs`).
2. **Firebase Storage bucket not yet enabled:** Enabling Cloud Storage may require upgrading to the Blaze plan, so it was intentionally left untouched. `firebase/storage.rules` and `firebase/storage.cors.json` are ready to apply once enabled.
3. **Optional API credentials unset:** YouTube Data API and Spotify Web API metadata cards require server-side keys (`YOUTUBE_API_KEY`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`); official iframe embeds work without them.
4. **Tests requiring external runtimes:**
   - `firebase/firestore.rules.test.ts` requires Java + Firebase Local Emulator, which is unavailable in this container.
   - Lighthouse CLI scores and authenticated end-to-end Firebase CRUD/Storage upload browser verification must be run after owner bootstrap and Storage enablement.
5. **Scheduled auto-publishing:** Architecture is schedule-ready in the Admin UI, but automated time-triggered publishing requires a future server-side cron/worker (kept out of Firestore rules to preserve strict `hasOnly(...)` allowlists).
6. **Future bundle polish (optional):** `vendor-firebase` (`1.4M` uncompressed) and the hero JPEG (`680K`) can be further reduced (e.g., WebP conversion and dynamic Auth/Storage imports) if desired after launch.

---

## 5. Security Review

- **Firestore Rules:** Strict `hasOnly(...)` key allowlists on collections, owner-only write checks tied to `admins/{uid}`, public reads scoped strictly to `visibility == 'published'` and `status == 'active'` (`isVisible == true` on `socials`). No client-side admin creation or modification permitted.
- **Storage Vault:** Private uploads omit public download tokens and require authenticated owner access (`getBlob()` preview). Promotion to public paths requires explicit owner action and verified EXIF GPS removal.
- **EXIF GPS Verification:** `POST /api/media/verify-exif` enforces bearer Firebase ID token verification, `email_verified === true`, optional `OWNER_EMAIL` pin, MIME allowlist (`jpeg`, `png`, `webp`, `avif`), 15 MB size limit, and fail-closed binary parsing returning `422` when GPS tags are present or unreadable.
- **Social Proxy:** `/api/proxy/*` validates all IDs with strict regexes (no arbitrary URL fetching / SSRF), limits traffic to 30 req/min/IP (`429` + `Retry-After`), caches responses for 10 minutes, and times out upstream calls after 6 seconds. All credentials stay server-side (never `VITE_`).
- **Location Privacy:** Public Currently section uses manually selected coarse location only; Admin validation blocks raw GPS coordinates. `Permissions-Policy` disables browser geolocation, camera, and microphone APIs.
- **HTTP Headers & Iframe Compatibility:** `x-powered-by` disabled; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: geolocation=(), camera=(), microphone=()` enabled. `X-Frame-Options` is intentionally omitted so preview environments can embed the app cleanly; configure frame-ancestors at your reverse proxy/CDN in production if you do not need embedding.
- **SEO Privacy Gate:** `/admin/*` and `404` emit `noindex, nofollow`; `/robots.txt` disallows `/admin` and `/api/`; `/sitemap.xml` emits only 8 static public routes (no drafts, private records, or owner email).
- **Dependencies:** `bun audit` reported `0` vulnerabilities across 521 packages.

---

## 6. Deployment Guide

> **Do not publish until you explicitly approve launch and complete Steps 1–3 below.**

### Step 1: Sync Repository
Push/sync the project to your GitHub repository (`RootSyntax-Dev/Vinay-World`) and verify `README.md` remains intact and no `.env` secrets are committed.

### Step 2: Bootstrap Owner & Deploy Firebase Rules
1. Follow `docs/FIREBASE_SETUP.md` to create the initial `admins/{uid}` document out-of-band in Firestore database `ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3` (using Firebase Console or `docs/bootstrap-owner.example.mjs`).
2. Verify Firestore rules are deployed:
   ```bash
   firebase deploy --only firestore:rules --project stable-invention-h3x0l
   ```
3. Once you approve enabling Firebase Storage for `stable-invention-h3x0l.firebasestorage.app`, deploy Storage rules and CORS:
   ```bash
   firebase deploy --only storage --project stable-invention-h3x0l
   gcloud storage buckets update gs://stable-invention-h3x0l.firebasestorage.app --cors-file=firebase/storage.cors.json
   ```

### Step 3: Hosting & Runtime Configuration
- **Build command:** `npm run build`
- **Start command:** `npm start` (runs `NODE_ENV=production node server.js`, listening on `0.0.0.0:${PORT:-3000}`)
- **Node environment variables** (server-only, never prefix with `VITE_`):
  - `APP_URL` — canonical public HTTPS URL (e.g., `https://vinay.world`) used by `/robots.txt` and `/sitemap.xml`.
  - `OWNER_EMAIL` — optional extra server-side email pin for `/api/media/verify-exif`.
  - `YOUTUBE_API_KEY` — optional YouTube Data API v3 key for `/api/proxy/youtube/*`.
  - `SPOTIFY_CLIENT_ID` & `SPOTIFY_CLIENT_SECRET` — optional Spotify Web API credentials for `/api/proxy/spotify/*`.
  - `SPOTIFY_OAUTH_REDIRECT_URI` — optional future redirect URI if owner Spotify OAuth is added later.

### Step 4: Custom Domain & Auth Domains
1. Attach your custom domain (e.g., `vinay.world`) to your Node.js host (Cloud Run / VPS / hosting platform) with HTTPS enforced.
2. Add the production domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on `/admin`.
3. Confirm `https://<your-domain>/robots.txt`, `/sitemap.xml`, `/api/health`, and `/admin` sign-in all work before opening publicly.

---

## 7. Backup & Recovery Guide

### Built-In Admin Studio Exports (`/admin/export`)
- **JSON Archive:** Full export of Firestore content collections (posts, journal, travels + blocks, culture, collections + items, socials, site config, media metadata) for point-in-time archival.
- **Markdown Bundle:** Human-readable export of Journal and Travel stories for long-term portability.
- **SHA-256 Media Manifest:** Checksum manifest of media records to verify integrity when mirroring Storage files.

### Media Bucket Backup (after Storage is enabled)
Mirror both private and public prefixes to an offline backup directory or secondary cold bucket:
```bash
gcloud storage cp -r gs://stable-invention-h3x0l.firebasestorage.app ./backups/vinay-world-media-$(date +%F)
```

### Soft Delete & Trash Recovery (`/admin/trash`)
- Deleted items move to the Trash view with a **30-day recovery window**.
- Restoring an item places it back as a **`draft`** (never auto-published) so you can review it before republishing.
- Permanent deletion queues related records in `deletionQueue` for cascading cleanup.

### Disaster Recovery Procedure
1. Redeploy source code from GitHub (`npm ci && npm run build && npm start`) and re-apply `firebase/firestore.rules` / `firebase/storage.rules`.
2. Re-create the single `admins/{uid}` document out-of-band if restoring into a fresh Firebase project.
3. Restore Firestore documents from the latest Admin Studio JSON archive (or Firestore managed export if enabled).
4. Re-upload mirrored media files and verify checksums against the SHA-256 manifest before promoting any item to public status.
