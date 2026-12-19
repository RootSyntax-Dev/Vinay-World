# Vinay.World

> A personal digital archive, lifestyle journal, travelogue, culture curation space, and EXIF GPS-verified visual gallery built with a dual-theme neo-editorial aesthetic (**Obsidian Dark** & **Light Paper**).

![React](https://img.shields.io/badge/React-19.3-181715?style=flat-square&logo=react&logoColor=f3f1ec)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-181715?style=flat-square&logo=typescript&logoColor=f3f1ec)
![Vite](https://img.shields.io/badge/Vite-8.4-181715?style=flat-square&logo=vite&logoColor=f3f1ec)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-181715?style=flat-square&logo=tailwindcss&logoColor=f3f1ec)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-181715?style=flat-square&logo=firebase&logoColor=d9a441)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary_Unsigned-181715?style=flat-square)

---

## Project Overview & Design Philosophy

**Vinay.World** is a single-owner personal web platform designed as a calm, long-lived digital archive rather than a portfolio, SaaS product, or social feed. It pairs a high-contrast serif/mono neo-editorial design system (`Cormorant Garamond`, `DM Sans`, `IBM Plex Mono`) with strict privacy-first architecture.

### Core Principles
- **Zero ads & zero algorithms** — chronological, manually curated sections with no recommendation feeds or tracking pixels.
- **Dual-theme reading experience** — defaults to **Obsidian Dark** (`#070709` canvas, `#f3f1ec` ink, `#d9a441` accent) with an optional **Light Paper** reading mode (`#f6f4ef` canvas, `#181715` ink, `#a65c20` accent), persisted in `localStorage`.
- **Privacy-first defaults** — all new content and media records default to `draft`. Publishing requires explicit owner confirmation.
- **No live GPS tracking** — the public **Currently** strip only accepts manually entered coarse location labels (`hidden`, `country`, `region`, `city`, or `custom`). Validation blocks raw latitude/longitude coordinate pairs, and Express sends `Permissions-Policy: geolocation=(), camera=(), microphone=()`.
- **Two-layer EXIF GPS protection** — images undergo client-side canvas re-encoding (EXIF/GPS/XMP removal) before Cloudinary upload, and publishing requires independent server-side binary verification via `POST /api/media/verify-exif` (fail-closed).
- **Single-owner Admin Studio** — public registration is disabled. Administrative access is gated by Google Sign-In and an out-of-band provisioned `admins/{uid}` document enforced by Firestore security rules.

---

## Core Features

### Public Website
All public queries strictly filter for `visibility == 'published'` and `status == 'active'` (and `isVisible == true` on `socials`). Visitors require no login.

| Route | View | Description |
| --- | --- | --- |
| `/` | `HomePage` | Hero introduction, live **Currently** strip (`Listening`, `Watching`, `Reading`, `Mood`), optional coarse manual location label, featured posts, visuals, travels, journal, culture rotation, collections, and `07 Elsewhere` directory preview. |
| `/about` | `AboutPage` | Ordered Markdown-rendered personal chapters fetched from `profile`. |
| `/visuals` | `VisualsPage` | Responsive gallery restricted strictly to published media where `storageBucketArea == 'public'` and images have `exifGpsVerified == true`, with album filters and fullscreen `VisualLightbox` (keyboard navigation & mobile swipe). |
| `/travels` | `TravelsPage` | Archive of travel chapters labeled with coarse region/country names and year. |
| `/travels/:slug` | `TravelDetailPage` | Chapter reading view rendering ordered nested `blocks` (`prose`, `image`, `gallery`, `quote`, `note`). |
| `/journal` | `JournalPage` | Chronological entries supporting category filters (`all`, `essay`, `moment`, `dispatch`) and URL-synced `?tag=` filtering. |
| `/journal/:slug` | `JournalDetailPage` | Distraction-free Markdown reading view with estimated read time and cover media. |
| `/culture` | `CulturePage` | Curated log with type filters (`music`, `playlist`, `film`, `series`, `book`, `game`), an **In Rotation** spotlight section, and official YouTube/Spotify iframe embeds. |
| `/collections` | `CollectionsPage` | Curated shelves ordered manually. |
| `/collections/:slug` | `CollectionDetailPage` | Shelf detail view displaying nested `items` with optional external links, notes, year, and images. |
| `/socials` | `SocialsPage` | Extensible social links directory supporting official YouTube/Spotify embeds and optional server-proxied metadata cards. |
| `*` | `NotFoundPage` | Clean 404 fallback marked `noindex, nofollow`. |

### Private Admin Studio (`/admin/*`)
Lazy-loaded out of the public entry bundle and protected by `AdminAuthGate` (Google Sign-In + server-verified `admins/{uid}` check). Non-owner accounts see a dedicated **Unauthorized Access** page and are signed out automatically. The global footer is hidden inside `/admin/*`.

| Route | View | Capabilities |
| --- | --- | --- |
| `/admin` | `AdminOverview` | Live Firestore counts (published posts/journal/travels, drafts, private items, media, travels, journal, trash) and recently updated activity. |
| `/admin/site` | `SiteConfigView` | Edit site title, tagline, default theme, featured references, **Currently** status, and coarse manual location visibility/precision. |
| `/admin/posts` | `PostsAdminView` | CRUD for featured posts/memories with Markdown body, cover picker, tags, featured flag, and `draft` / `private` / `published` transitions. |
| `/admin/about` | `AboutAdminView` | CRUD for ordered `/about` chapters. |
| `/admin/journal` | `JournalAdminView` | CRUD for `essay`, `moment`, and `dispatch` entries with Markdown editor and tag management. |
| `/admin/travels` | `TravelsAdminView` | CRUD for travel chapters and nested ordered `blocks` (`prose`, `image`, `gallery`, `quote`, `note`). |
| `/admin/culture` | `CultureAdminView` | CRUD for `music`, `playlist`, `film`, `series`, `book`, and `game` entries with official YouTube/Spotify embed configuration and `inRotation` toggle. |
| `/admin/collections` | `CollectionsAdminView` | CRUD for collection shelves and nested ordered `items`. |
| `/admin/media` | `MediaLibraryView` | Cloudinary Unsigned Upload (`auto/upload`) with client-side EXIF GPS stripping before upload, storing `secure_url` and `public_id` in Firestore, direct `secure_url` thumbnails/previews for both public and private items (with a `Private` lock badge when unpublished), safe camera metadata fields, server-verified publishing, and demote/trash controls. Retains fallback handling for legacy Firebase Storage private objects. |
| `/admin/socials` | `SocialsAdminView` | Manage social directory links (`link_only`, `official_embed`, `verified_api`), ordering, visibility, platform presets, and live `/api/proxy/status` state. |
| `/admin/privacy` | `PrivacyView` | Owner privacy defaults (`stripExifGpsDefault`, `requireServerExifVerify`) and public-URL revocation verification check. |
| `/admin/trash` | `TrashView` | 30-day soft-delete recovery view, restore-as-`draft`, permanent deletion with subcollection cascade, and `deletionQueue` retry log (skipping Firebase Storage calls for Cloudinary items). |
| `/admin/export` | `ExportBackupView` | Client-side downloads for full **JSON Archive**, **Markdown Writing Bundle**, and **SHA-256 Media Manifest** (with `public_id` and public URLs). |

---

## Tech Stack & Architecture

### Dependencies (from `package.json`)
- **Frontend:** `react` `19.3.1`, `react-dom` `19.3.1`, `react-router-dom` `7.18.8`, `framer-motion` `15.0.3`, `lucide-react` `1.94.0`, `react-markdown` `10.1.0`, `tailwindcss` `4.3.5`, `@tailwindcss/vite` `4.3.5`.
- **Backend / Runtime:** `express` `4.21.2`, `firebase-admin` `14.7.0` (used strictly for `verifyIdToken` in `/api/media/verify-exif` — requires no IAM permissions).
- **Firebase Client:** `firebase` `13.5.1` (Auth, named Cloud Firestore database, and legacy Storage helper support).
- **Build & Tooling:** `vite` `8.4.4`, `@vitejs/plugin-react` `6.3.1`, `typescript` `7.1.2`, `eslint` `10.17.0`, `@firebase/eslint-plugin-security-rules` `0.0.2`.

### Server Endpoints (`server.js` & `server/socialProxy.js`)
| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Basic runtime health check (`{ status: "ok" }`). |
| `/api/config/status` | `GET` | Reports whether server EXIF verification, storage bucket metadata, and optional YouTube/Spotify API keys are configured (never returns secret values). |
| `/api/media/verify-exif` | `POST` | Token-verified (`Authorization: Bearer <idToken>`, `email_verified === true`, optional `OWNER_EMAIL` pin) binary EXIF GPS checker for `image/jpeg`, `image/png`, `image/webp`, and `image/avif` up to 15 MB. Returns `200` only when verified GPS-free; fails closed with `422` otherwise. |
| `/api/proxy/status` | `GET` | Configuration flags for optional social API proxies (iframe embeds always work without API keys). |
| `/api/proxy/youtube/video?id=` | `GET` | Optional YouTube Data API v3 video metadata proxy (regex-validated ID, 10-min TTL cache, 6s timeout, 30 req/min/IP limit). |
| `/api/proxy/youtube/playlist?id=` | `GET` | Optional YouTube Data API v3 playlist metadata proxy. |
| `/api/proxy/youtube/channel?id=` | `GET` | Optional YouTube Data API v3 channel metadata proxy. |
| `/api/proxy/spotify/:type/:id` | `GET` | Optional Spotify Web API metadata proxy (`track`, `album`, or `playlist` via Client Credentials flow). |
| `/robots.txt` | `GET` | Dynamic robots policy allowing `/` and disallowing `/admin` and `/api/`. |
| `/sitemap.xml` | `GET` | Dynamic XML-escaped sitemap listing the 8 public top-level routes only. |

### Performance & SEO
- Route-level `React.lazy()` + `<Suspense>` splitting separates `/admin/*` from public bundles.
- Rollup `manualChunks` in `vite.config.ts` splits `vendor-firebase`, `vendor-motion`, `vendor-react`, and `vendor-markdown`.
- `index.html` ships OpenGraph, Twitter Card, Schema.org `WebSite` JSON-LD, custom SVG favicon (`/favicon.svg`), and 180×180 Apple touch icon (`/apple-touch-icon.png`).
- `RouteSeoManager` updates `<title>`, description, canonical URL, OpenGraph, Twitter tags per route, and sets `noindex, nofollow` on `/admin/*` and 404 pages.
- Express attaches `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: geolocation=(), camera=(), microphone=()`, and disables `x-powered-by`.

### Media Pipeline (Cloudinary)
1. In `/admin/media`, images (`jpeg`, `png`, `webp`) are optionally re-encoded client-side via `stripExifGpsClientSide()` (enabled by default) to strip EXIF/GPS/XMP metadata before upload.
2. Files upload directly from the browser via **Cloudinary Unsigned Upload**:
   `POST https://api.cloudinary.com/v1_1/${VITE_CLOUDINARY_CLOUD_NAME}/auto/upload` with `upload_preset=${VITE_CLOUDINARY_UPLOAD_PRESET}`.
3. The returned `secure_url` and `public_id` are saved on `media/{mediaId}` in Firestore as a private `draft` (`storageBucketArea: 'private'`, `publicUrl: null`, `exifGpsVerified: false`).
4. Both public and private thumbnails/previews in `/admin/media` render directly from `secure_url` (private items display a `Private` lock badge).
5. Clicking **Verify & Publish** fetches the hosted image bytes, sends them to `POST /api/media/verify-exif`, and only promotes `storageBucketArea: 'public'`, `publicUrl: secure_url`, `exifGpsVerified: true`, and `visibility: 'published'` if the server confirms zero GPS IFD metadata.

---

## Repository Structure

```text
.
├── index.html                        # Base HTML, SEO metadata, favicon & Apple touch icon links
├── server.js                         # Express server (API routes, EXIF verifier, robots/sitemap, SPA host)
├── server/
│   ├── exifVerify.js                 # Fail-closed binary EXIF GPS inspector
│   └── socialProxy.js                # Rate-limited, cached YouTube & Spotify API proxy router
├── public/
│   ├── favicon.svg                   # Custom serif 'V.' monogram SVG favicon
│   └── apple-touch-icon.png          # 180x180 opaque PNG Apple touch icon
├── firestore.rules                   # Hardened Firestore security rules (owner-only writes, public published reads)
├── firestore.rules.test.ts           # Firebase Emulator rules test suite
├── storage.rules                     # Legacy Firebase Storage security rules (private zero-token vault)
├── storage.cors.json                 # Legacy Storage bucket CORS configuration
├── firebase-applet-config.json       # Firebase web client config & explicit named firestoreDatabaseId
├── firebase-blueprint.json           # Firestore schema blueprint
├── security_spec.md                  # Security model & invariants specification
├── eslint.config.js                  # ESLint configuration including security-rules plugin
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite + Tailwind v4 + Rollup manualChunks config
├── package.json                      # Dependencies and npm scripts
├── .env.example                      # Environment variable template (no secrets)
├── docs/
│   ├── FIREBASE_SETUP.md             # Out-of-band owner bootstrap & Storage setup guide
│   ├── SOCIAL_INTEGRATIONS.md        # YouTube/Spotify embeds & optional API setup
│   ├── LAUNCH_READINESS.md           # Phase 6 audit, bundle report & recovery guide
│   └── bootstrap-owner.example.mjs   # Example offline Admin SDK bootstrap script
├── tests/
│   ├── security.test.mjs             # Unit tests for EXIF verifier and rules invariants
│   └── socialProxy.test.mjs          # Unit tests for social proxy validation, caching & rate limits
└── src/
    ├── main.tsx                      # React entry point
    ├── vite-env.d.ts                 # Vite ImportMetaEnv types for Cloudinary vars
    ├── app/
    │   ├── App.tsx                   # Lazy routes, Skip Link, RouteSeoManager, header/footer shell
    │   ├── AuthContext.tsx           # Google Sign-In & admins/{uid} owner verification
    │   ├── ErrorBoundary.tsx         # Top-level error boundary
    │   └── ThemeContext.tsx          # Dark/Light theme provider persisted to localStorage
    ├── assets/images/                # Local static editorial photography assets
    ├── components/                   # SiteHeader, SiteFooter, ThemeToggle, OfficialMediaEmbed,
    │                                 # SafeMarkdown, VisualLightbox, RouteSeoManager, editorial primitives
    ├── data/placeholders.ts          # Fallback hero/editorial copy constants
    ├── features/
    │   ├── home/                     # /
    │   ├── about/                    # /about
    │   ├── visuals/                  # /visuals
    │   ├── travels/                  # /travels & /travels/:slug
    │   ├── culture/                  # /culture
    │   ├── journal/                  # /journal & /journal/:slug
    │   ├── collections/              # /collections & /collections/:slug
    │   ├── socials/                  # /socials
    │   ├── sections/                 # NotFoundPage (*)
    │   └── admin/                    # AdminAuthGate, components/, and 13 studio views/
    ├── lib/                          # firebase.ts, publicRepository.ts, adminRepository.ts,
    │                                 # cloudinaryUpload.ts, mediaStorageAdapter.ts, exifUtils.ts,
    │                                 # adminExport.ts, socialEmbeds.ts, validators.ts, etc.
    ├── styles/index.css              # Tailwind v4 design tokens & utility classes
    └── types/                        # admin.ts, publicData.ts, content.ts
```

---

## Local Development & Environment Variables

### Prerequisites
- Node.js (ESM-capable LTS recommended; `package.json` uses `"type": "module"`).
- A Firebase project configured in `firebase-applet-config.json` with Google Sign-In enabled and your owner `admins/{uid}` document provisioned out-of-band (see `docs/FIREBASE_SETUP.md`).
- A Cloudinary account with an **Unsigned** upload preset (for `/admin/media` uploads).

### Setup
```bash
npm install
cp .env.example .env
# Fill in VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_UPLOAD_PRESET, and any optional server vars
```

### Scripts (`package.json`)
| Command | Action |
| --- | --- |
| `npm run dev` | Starts `node server.js` with Vite middleware in development mode on `http://0.0.0.0:3000`. |
| `npm run build` | Builds the production SPA bundle into `dist/` via `vite build`. |
| `npm start` | Starts `NODE_ENV=production node server.js`, serving `dist/` and all Express API routes. |
| `npm run lint` | Runs `tsc --noEmit && node --check server.js`. |

### Additional Checks
```bash
# Lint Firestore security rules
npx eslint firestore.rules

# Run native Node.js unit tests (EXIF GPS verifier, rules invariants, social proxy)
node --test tests/security.test.mjs tests/socialProxy.test.mjs
```

### Environment Variables
> **Firebase config note:** `src/lib/firebase.ts` reads Firebase client configuration (`projectId`, `apiKey`, `authDomain`, explicit named `firestoreDatabaseId`, etc.) directly from `firebase-applet-config.json`. It does **not** use `VITE_FIREBASE_*` environment variables.

| Variable | Scope | Required | Placeholder | Purpose |
| --- | --- | --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | Client (`import.meta.env`) | Yes (for uploads) | `your_cloud_name` | Cloudinary cloud name used in `POST https://api.cloudinary.com/v1_1/<cloud>/auto/upload`. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Client (`import.meta.env`) | Yes (for uploads) | `your_unsigned_preset` | Client-safe unsigned Cloudinary upload preset (never place a Cloudinary API Secret in `VITE_*`). |
| `PORT` | Server (`process.env`) | No | `3000` | HTTP port bound by Express (`0.0.0.0:${PORT:-3000}`). |
| `NODE_ENV` | Server (`process.env`) | Production | `production` | When `production`, serves static assets from `dist/`. |
| `APP_URL` | Server (`process.env`) | Recommended | `https://your-domain.example` | Canonical HTTPS base URL used in `/robots.txt` and `/sitemap.xml`. |
| `OWNER_EMAIL` | Server (`process.env`) | No | `owner@example.com` | Optional extra server-side email pin restricting `POST /api/media/verify-exif` to a single verified Google account. |
| `YOUTUBE_API_KEY` | Server (`process.env`) | No | `your_youtube_api_key` | Optional YouTube Data API v3 key for `/api/proxy/youtube/*`. Official iframe embeds work without it. |
| `SPOTIFY_CLIENT_ID` | Server (`process.env`) | No | `your_spotify_client_id` | Optional Spotify Web API client ID for `/api/proxy/spotify/*`. Official embeds work without it. |
| `SPOTIFY_CLIENT_SECRET` | Server (`process.env`) | No | `your_spotify_client_secret` | Optional Spotify Web API client secret (server-only). |
| `SPOTIFY_OAUTH_REDIRECT_URI` | Server (`process.env`) | No | `https://your-domain.example/callback` | Placeholder in `.env.example` for optional future owner-only Spotify OAuth; not wired to an active OAuth route. |

---

## Deployment & Security Notes

### Deploying as a Node.js Web Service (e.g., Render)
1. **Build Command:** `npm install && npm run build`
2. **Start Command:** `npm start` (executes `NODE_ENV=production node server.js`, listening on `0.0.0.0:${PORT}`).
3. **Environment Variables:** Configure `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` (available at build time for Vite), plus `APP_URL` and any optional server-only variables (`OWNER_EMAIL`, `YOUTUBE_API_KEY`, `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`).
4. **Firebase Authorized Domains:** Add your production domain (e.g., `your-service.onrender.com` or custom domain) in **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works at `/admin`.

### Security Model Summary
- **Firestore Rules (`firestore.rules`):** Global default-deny fallback (`allow read, write: if false`). Every write requires `isOwner()` (`request.auth.token.email_verified == true` and an existing `admins/{uid}` document). Client reads/writes to `/admins/{uid}` mutations are denied (`list, create, update, delete: if false`). All collections enforce strict `hasAll(...)` / `hasOnly(...)` field allowlists, URL validation (`https://`), and slug/ID regex checks.
- **Draft & Media Invariants:** Creating any content record requires `visibility == 'draft'`, `status == 'active'`, and server timestamps. Media records must be created with `storageBucketArea == 'private'` and `publicUrl == null`. Published images require `storageBucketArea == 'public'`, `publicUrl` (`https://`), and `exifGpsVerified == true`. Optional `secure_url` (`https://`) and `public_id` fields are strictly validated.
- **Cloudinary Unsigned Trade-off:** Because unsigned Cloudinary uploads return public CDN URLs and cannot be deleted from browser code without an API secret, moving a Cloudinary item to **Private** hides it from all public pages and clears `publicUrl` in Firestore immediately; fully revoking the underlying CDN file requires deleting it in the Cloudinary dashboard.
- **Owner Bootstrap & Backups:** Provision `admins/{uid}` strictly out-of-band via the Firebase Console or an offline Admin SDK script (see `docs/FIREBASE_SETUP.md` and `docs/bootstrap-owner.example.mjs`). Export regular archives from `/admin/export`.
- **Additional Docs:** See `docs/FIREBASE_SETUP.md`, `docs/SOCIAL_INTEGRATIONS.md`, `docs/LAUNCH_READINESS.md`, and `security_spec.md`.

---

Crafted & archived by Vinay · No ads, no algorithms