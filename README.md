# Vinay.World

A personal digital archive, lifestyle journal, travelogue, culture shelf, and EXIF GPS-verified visual gallery with a dual-theme neo-editorial design (**Obsidian Dark** & **Light Paper**).

![React](https://img.shields.io/badge/React-19.3-181715?style=flat-square&logo=react&logoColor=f3f1ec)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-181715?style=flat-square&logo=typescript&logoColor=f3f1ec)
![Vite](https://img.shields.io/badge/Vite-8.4-181715?style=flat-square&logo=vite&logoColor=f3f1ec)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-181715?style=flat-square&logo=tailwindcss&logoColor=f3f1ec)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-181715?style=flat-square&logo=firebase&logoColor=d9a441)
[![Live Preview](https://img.shields.io/badge/Live_Preview-Render-d9a441?style=flat-square&logo=render&logoColor=181715)](https://vinay-world.onrender.com/)

---

## Highlights

- **Consistent Responsive UI:** Full-bleed hero with bottom-anchored text & pill controls across mobile, tablet, and desktop, frosted-glass popup menus/modals, shimmer image loading, and dual **Obsidian Dark** / **Light Paper** themes (`localStorage`).
- **Smart Social Links:** Auto-detects platforms by key, URL, or name (including future custom links) and applies official brand SVG icons, authentic colors, and hover animations across the footer and directory.
- **Privacy-First Media:** Zero ads or tracking pixels, client-side EXIF GPS stripping plus server verification (`POST /api/media/verify-exif`), and coarse region labels only.
- **Dedicated Admin Studio (`/admin`):** Standalone owner-only workspace (Google Sign-In + `admins/{uid}`) with responsive master-detail editors, inline travel block editing, media/privacy controls, trash recovery, exports, and a translucent owner-only `Return to Admin` button on public pages.

---

## Routes

| Route | Description |
| --- | --- |
| `/` | Full-bleed hero, **Currently** strip, and curated previews across sections. |
| `/visuals` | EXIF-verified photography & motion gallery with viewport-contained lightbox. |
| `/travels` | Travel chapters with broad region labels and story blocks (`/travels/:slug`). |
| `/culture` | Filterable shelf for music, film, books, and favorites with official embeds. |
| `/journal` | Essays, moments, and dispatches with filtering (`/journal/:slug`). |
| `/collections` | Curated shelves and nested items (`/collections/:slug`). |
| `/stories/:slug` | Long-form featured personal stories. |
| `/timeline` | Chronological milestones and journey highlights. |
| `/about` | Living personal chapters with sticky navigation and milestone strip. |
| `/socials` | Brand-colored social directory with official YouTube/Spotify embeds. |
| `/privacy`, `/terms` | Project-accurate Privacy Policy and Terms of Use pages. |
| `/admin` | Owner-only Admin Studio (no public navbar/footer). |

---

## Stack & Structure

- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, React Router v7, Framer Motion, Lucide Icons, `react-markdown`.
- **Backend:** Express 4 (`server.js`) for SPA hosting, EXIF GPS verification, rate-limited social proxies, and dynamic `robots.txt` / `sitemap.xml`.
- **Data & Media:** Firebase Auth & Firestore (`firebase/firestore.rules`) plus Cloudinary Unsigned Upload (and legacy Firebase Storage support).

```text
.
├── src/            # App shell, routes, public & /admin features, components, styles
├── server/         # EXIF verifier & social metadata proxy
├── firebase/       # Config, blueprint, rules & tests
├── public/         # Icons and static assets
├── docs/           # Setup & launch notes
├── tests/          # Security & proxy unit tests
├── server.js       # Express entry point
└── .env.example    # Environment variable template
```

---

## Quick Start

```bash
npm install
cp .env.example .env

npm run dev     # http://localhost:3000
npm run build   # Production build to dist/
npm start       # Serve production build via Express
npm run lint    # Type-check & server syntax check
```

> Firebase client settings are read from `firebase/firebase-applet-config.json`.

### Key Environment Variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `VITE_CLOUDINARY_CLOUD_NAME` | Client | Cloudinary cloud name for uploads. |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Client | Unsigned Cloudinary upload preset. |
| `APP_URL` | Server | Canonical HTTPS URL for `robots.txt` / `sitemap.xml`. |
| `OWNER_EMAIL` | Server | Optional extra owner pin for `POST /api/media/verify-exif`. |
| `YOUTUBE_API_KEY` | Server | Optional YouTube metadata API key. |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | Server | Optional Spotify metadata API credentials. |

---

## Deployment (Render)

- **Build:** `npm install && npm run build` (set `VITE_CLOUDINARY_*` at build time).
- **Start:** `npm start` (`0.0.0.0:${PORT:-3000}`).
- **Auth:** Add your production domain to Firebase Console → Authentication → Authorized domains.

See `docs/FIREBASE_SETUP.md`, `docs/SOCIAL_INTEGRATIONS.md`, and `docs/LAUNCH_READINESS.md` for detailed guides.

*© 2026 vinay.world. All rights reserved.*