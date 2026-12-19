# Vinay.World — Phase 2 Firebase & Security Setup Guide

This document records the exact provisioned Firebase configuration, security architecture, and manual steps required before Phase 3/4 live data and media uploads.

## 1. Provisioned Resources (Auto-Configured)
- **Project ID**: `stable-invention-h3x0l`
- **Firestore Database ID** *(named database — never use `(default)`)*: `ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3`
- **Auth Domain**: `stable-invention-h3x0l.firebaseapp.com`
- **Storage Bucket Name**: `stable-invention-h3x0l.firebasestorage.app`
- **Auth Provider**: Google Sign-In (`signInWithPopup`) — public registration, email/password, and anonymous auth are disabled.

No paid services or billing accounts were enabled automatically.

---

## 2. Trusted Out-of-Band Owner Bootstrap (`admins/{uid}`)
`firebase/firestore.rules` explicitly forbid all client-side `list`, `create`, `update`, and `delete` operations on `admins/{uid}`.

### Option A — Firebase Console (Recommended)
1. Visit `/admin` in the preview app once and sign in with your verified Google account (you will see "not authorized yet" — this creates your UID in Auth).
2. Open **Firebase Console → Authentication → Users** and copy your exact **User UID**.
3. Open **Firebase Console → Firestore Database** and select database **`ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3`**.
4. Create collection `admins`, document ID = `<YOUR_OWNER_UID>`, with fields:
   - `role` (string): `"owner"`
   - `email` (string): `"<your-verified-google-email>"`
   - `displayName` (string): `"Owner"`
   - `bootstrappedVia` (string): `"console"`
   - `createdAt` (timestamp): current time
5. Return to `/admin` and sign in again — you will see **Owner Verified**.

### Option B — Trusted Offline Admin SDK Script
If your project is a standard Google Cloud project you own with IAM credentials, run `docs/bootstrap-owner.example.mjs` strictly from your local terminal (never commit service account keys).

---

## 3. Firebase Storage Enablement & Billing Check (Manual Approval Required)
Google Firebase Storage for new buckets typically requires upgrading the project to the **Blaze (pay-as-you-go)** plan (which still includes a no-cost tier allowance). Because you instructed **no paid services without explicit approval**, Storage was **not** activated automatically.

Once you explicitly approve enabling Firebase Storage:
1. Open **Firebase Console → Storage → Get Started** on project `stable-invention-h3x0l`.
2. Verify bucket name matches `stable-invention-h3x0l.firebasestorage.app`.
3. **Deploy `firebase/storage.rules`** via Firebase Console or CLI (`firebase deploy --only storage`). Note `firebase/storage.rules` verifies ownership against the **named** Firestore database ID `ai-studio-vinayworld-f56e4231-de67-49f9-8016-754859bfe0e3`.
4. **Apply CORS configuration** from `firebase/storage.cors.json` using Google Cloud CLI:
   ```bash
   gsutil cors set firebase/storage.cors.json gs://stable-invention-h3x0l.firebasestorage.app
   gsutil cors get gs://stable-invention-h3x0l.firebasestorage.app
   ```
   *(Update `origin` in `firebase/storage.cors.json` if you attach a custom production domain.)*

---

## 4. Phase 2 Verification Checklist
- **Automated Checks Run in Container**:
  - ESLint Firebase Security Rules audit (`npx eslint firebase/firestore.rules`) — zero issues.
  - Node.js security suite (`node --test tests/security.test.mjs`) — verifies binary JPEG/PNG/WebP EXIF GPS detection (LE & BE), MIME spoofing rejection, AVIF fail-closed rejection, and `firebase/firestore.rules` / `firebase/storage.rules` invariants.
  - Server-side `POST /api/media/verify-exif` smoke tests (missing token → `401`, invalid token → `401`).
- **Manual Tests Required After Bootstrap & Storage Enablement**:
  1. Sign into `/admin` with a **non-owner** Google account → confirm immediate denial and sign-out.
  2. Sign into `/admin` with the **bootstrapped owner** account → confirm `Owner Verified`.
  3. Upload a private test image via `uploadPrivateMedia()` → confirm object resides at `/private/{ownerUid}/...`, has **no** `firebaseStorageDownloadTokens`, and returns `403` to unauthenticated HTTP requests.
  4. Preview via `fetchPrivatePreviewBlobUrl()` (`getBlob()`) → confirm owner preview renders, then verify `revoke()` invalidates the temporary `blob:` URL.
  5. Promote via `promotePrivateToPublic()` → confirm `/api/media/verify-exif` runs and blocks images with GPS tags or unsupported containers.
  6. Demote via `demotePublicToPrivate()` → confirm `verifyPublicUrlRevoked()` observes `403`/`404` after deleting the `/public/` object.
  7. To run `firebase/firestore.rules.test.ts` locally (requires Java + Firebase CLI), follow the command at the top of that file.

---

## 5. Authorized Domains & Optional Server Env
- In **Firebase Console → Authentication → Settings → Authorized domains**, ensure both your dev/preview host and any future custom domain are listed.
- Optional server-only env var in `.env.example`: `OWNER_EMAIL=` (pins `/api/media/verify-exif` strictly to one verified email in addition to token verification; never prefix with `VITE_`).
