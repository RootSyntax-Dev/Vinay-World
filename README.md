# Vinay.World

A personal digital archive, lifestyle journal, travelogue, culture curation space, and EXIF GPS-verified visual gallery built with a dual-theme neo-editorial aesthetic (**Obsidian Dark** & **Light Paper**).

![React](https://img.shields.io/badge/React-19.3-181715?style=flat-square&logo=react&logoColor=f3f1ec)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-181715?style=flat-square&logo=typescript&logoColor=f3f1ec)
![Vite](https://img.shields.io/badge/Vite-8.4-181715?style=flat-square&logo=vite&logoColor=f3f1ec)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-181715?style=flat-square&logo=tailwindcss&logoColor=f3f1ec)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-181715?style=flat-square&logo=firebase&logoColor=d9a441)
![Cloudinary](https://img.shields.io/badge/Media-Cloudinary_Unsigned-181715?style=flat-square)
[![Live Preview](https://img.shields.io/badge/Live_Preview-Render-d9a441?style=flat-square&logo=render&logoColor=181715)](https://vinay-world.onrender.com/)

**Live Preview:** [https://vinay-world.onrender.com/](https://vinay-world.onrender.com/)

---

## Highlights

- **Calm & Algorithm-Free:** Zero ads, zero tracking pixels, and chronological manual curation throughout.
- **Dual Themes:** **Obsidian Dark** (default) and **Light Paper** reading modes persisted in `localStorage`.
- **Privacy-First Media:** Client-side EXIF GPS stripping before Cloudinary upload plus fail-closed server verification (`POST /api/media/verify-exif`) before publishing; coarse manual location labels only (no live GPS).
- **Built-In Admin Studio (`/admin`):** Owner-only CMS (Google Sign-In + `admins/{uid}`) with `Draft` / `Private` / `Published` workflows, live previews, and JSON, Markdown, and SHA-256 manifest exports.

---

## Pages & Sections

| Route | Purpose |
| --- | --- |
| `/` | Hero intro, live **Currently** strip, coarse location label, and previews across every section. |
| `/about` | Ordered Markdown-powered personal chapters. |
| `/travels` | Travel archive with coarse region labels and story blocks (`/travels/:slug`). |
| `/journal` | Essays, moments, and dispatches with category and tag filtering (`/journal/:slug`). |
| `/culture` | Music, playlists, film, series, books, and games with official YouTube/Spotify embeds. |
| `/collections` | Curated shelves containing nested items and notes (`/collections/:slug`). |
| `/visuals` | Public photography archive restricted to EXIF GPS-verified media, with fullscreen lightbox. |
| `/socials` | Personal directory, official embeds, and optional API-backed metadata cards. |
| `/admin` | Lazy-loaded, owner-only Admin Studio (13 views including Media Library, Privacy, Trash, and Export). |

---

## Tech Stack & Folder Structure

- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, React Router v7, Framer Motion, Lucide Icons, `react-markdown`.
- **Backend:** Node.js / Express 4 (`server.js`) handling SPA hosting, EXIF GPS verification, rate-limited social proxies, and dynamic `robots.txt` / `sitemap.xml`.
- **Database & Auth:** Firebase Authentication (Google Sign-In) and Cloud Firestore (named database) enforced by `firebase/firestore.rules`.
- **Media Storage:** Cloudinary Unsigned Upload (`auto/upload`) with `secure_url` and `public_id` stored on Firestore `media` records (plus legacy Firebase Storage helpers).

```text
.
├── src/            # React app, routes, public & /admin views, components, lib, styles
├── server/         # Server-side EXIF verifier and rate-limited social metadata proxy
├── firebase/       # Firebase config, schema blueprint, security rules, CORS & tests
├── public/         # SVG favicon and 180×180 Apple touch icon
├── docs/           # Setup, social integrations, launch readiness & bootstrap example
├── tests/          # Native Node.js unit tests (EXIF, rules invariants, social proxy)
├── server.js       # Express entry point (dev middleware & production static host)
└── .env.example    # Environment variable template (no secrets)
```

---

## Quick Start & Environment Variables

```bash
npm install
cp .env.example .env
# Add your Cloudinary and optional server variables to .env

npm run dev     # Development server on http://localhost:3000
npm run build   # Production build into dist/
npm start       # Serve production build via Express
```

Optional checks: `npm run lint`, `npx eslint firebase/firestore.rules`, and `node --test tests/security.test.mjs tests/socialProxy.test.mjs`.

> **Firebase config:** Client Firebase settings (including the named `firestoreDatabaseId`) are read directly from `firebase/firebase-applet-config.json` rather than `VITE_FIREBASE_*` environment variables.

| Variable | Scope | Placeholder | Purpose |
| --- | --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | Client | `your_cloud_name` | Cloudinary cloud name for unsigned uploads in `/admin/media`. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Client | `your_unsigned_preset` | Client-safe unsigned Cloudinary upload preset (never put API secrets here). |
| `APP_URL` | Server | `https://your-domain.example` | Canonical HTTPS base URL used in `/robots.txt` and `/sitemap.xml`. |
| `OWNER_EMAIL` | Server | `owner@example.com` | Optional extra email pin for `POST /api/media/verify-exif`. |
| `YOUTUBE_API_KEY` | Server | `your_youtube_api_key` | Optional YouTube Data API v3 key for metadata cards (embeds work without it). |
| `SPOTIFY_CLIENT_ID` | Server | `your_spotify_client_id` | Optional Spotify Web API client ID (embeds work without it). |
| `SPOTIFY_CLIENT_SECRET` | Server | `your_spotify_client_secret` | Optional Spotify Web API client secret (server-only). |

---

## Deployment (Render)

- **Live Preview:** [https://vinay-world.onrender.com/](https://vinay-world.onrender.com/)
- **Build Command:** `npm install && npm run build` (ensure `VITE_CLOUDINARY_*` variables are set at build time).
- **Start Command:** `npm start` (runs `NODE_ENV=production node server.js` on `0.0.0.0:${PORT:-3000}`).
- **Firebase Auth:** Add your Render domain (and any custom domain) under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on `/admin`.

---

See `docs/FIREBASE_SETUP.md`, `docs/SOCIAL_INTEGRATIONS.md`, and `docs/LAUNCH_READINESS.md` for detailed setup and recovery notes.

*Crafted & archived by Vinay · No ads, no algorithms*