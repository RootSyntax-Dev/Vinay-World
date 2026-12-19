# Vinay.World Security Specification (Phase 2)

## Data Invariants
1. **Trusted Out-of-Band Admin Bootstrap**: `admins/{uid}` is never writable, creatable, updatable, deletable, or listable by any client SDK call.
2. **Privacy-First Create**: Every newly created record in `profile`, `posts`, `media`, `travels`, `culture`, `journal`, and `collections` must start with `visibility: "draft"` and `status: "active"`.
3. **Public Read Boundary**: Unauthenticated visitors and non-owner users can read only records where `visibility == "published"` and `status == "active"` (or `isVisible == true` on `socials`, or `siteConfig/public`).
4. **Private Media Token Isolation**: Whenever a `media` document is `draft`, `private`, or `trashed`, `storageBucketArea` must be `"private"` and `publicUrl` must be `null`.
5. **Verified GPS Removal Before Publish**: Transitioning a `media` record with `mediaType == "image"` to `visibility == "published"` requires `storageBucketArea == "public"`, `exifGpsVerified == true`, and a valid `https://` `publicUrl`.
6. **Subcollection Master Gate**: Reading `travels/{travelId}/blocks/{blockId}` or `collections/{collectionId}/items/{itemId}` publicly requires the parent document to exist and satisfy `visibility == "published" && status == "active"`.
7. **Location Privacy**: `siteConfig/public.currently.location.visible` defaults to `false`, and only manual coarse strings are allowed — zero coordinates or automatic geolocation fields exist.
8. **Temporal & Identity Integrity**: `createdAt == request.time` on create, `createdAt` immutable on update, `updatedAt == request.time` on every write, and `ownerId == request.auth.uid` immutable on update.

## The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Admin Creation**: Non-owner writes `admins/attackerUid` with `{ role: "owner", email: "evil@example.com" }`.
2. **Unverified Email Spoofing**: Auth token has `email_verified: false` attempting any write to `posts/p1`.
3. **Bypassing Draft Default on Create**: Owner creates `journal/j1` directly with `visibility: "published"`.
4. **Shadow Field Injection**: Owner updates `posts/p1` with an extra undeclared field `{ isVerified: true }`.
5. **Value Poisoning**: Owner updates `posts/p1` setting `title` to a number `12345` or a 10KB string.
6. **Private Media URL Leak**: Owner creates or updates `media/m1` with `visibility: "private"` and `publicUrl: "https://firebasestorage.googleapis.com/..."`.
7. **Unverified GPS Publish**: Owner updates `media/m1` to `visibility: "published"` with `exifGpsVerified: false`.
8. **Owner UID Immutability Violation**: Owner updates `travels/t1` attempting to rewrite `ownerId` to another UID.
9. **Client Timestamp Forgery**: Owner creates `culture/c1` with backdated `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp.
10. **ID Poisoning**: Owner creates `posts/` doc with a 200-char ID or invalid characters (`../evil`).
11. **Public Scraping of Draft/Trashed List**: Anonymous visitor executes unrestricted `collection('journal')` list query without `where('visibility','==','published')` + `where('status','==','active')`.
12. **Public Read of Private Config or Admin Record**: Anonymous or non-owner client calls `get('siteConfig/private')` or `get('admins/ownerUid')`.
