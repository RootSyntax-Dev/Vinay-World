/**
 * Synchronized TypeScript validation helpers mirroring firebase/firebase-blueprint.json & firebase/firestore.rules.
 */

export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const VALID_SLUG_REGEX = /^[a-z0-9_\-]+$/;
export const VALID_HTTPS_URL_REGEX = /^https:\/\/[^\s]+$/;
export const VALID_PLATFORM_KEY_REGEX = /^[a-z0-9_\-]+$/;

// Detects likely raw latitude/longitude coordinate pairs in manual coarse location labels.
const RAW_COORDINATE_PATTERN = /(-?\d{1,3}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/;

export const LIMITS = {
  idMax: 128,
  slugMax: 120,
  titleMax: 180,
  summaryMax: 600,
  excerptMax: 600,
  bodyMarkdownMax: 50000,
  captionMax: 600,
  altTextMax: 400,
  tagMax: 40,
  tagsMaxCount: 12,
  featuredRefsMax: 8,
  urlMax: 2048,
  locationLabelMax: 80,
  imageMaxBytes: 15 * 1024 * 1024,
  videoMaxBytes: 100 * 1024 * 1024,
} as const;

export const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

export const ALLOWED_VIDEO_MIMES = ['video/mp4', 'video/webm'] as const;

export function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= LIMITS.idMax && VALID_ID_REGEX.test(id);
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 1 && slug.length <= LIMITS.slugMax && VALID_SLUG_REGEX.test(slug);
}

export function isValidHttpsUrl(url: string): boolean {
  return url.length <= LIMITS.urlMax && VALID_HTTPS_URL_REGEX.test(url);
}

export function isSafeCoarseLocationLabel(label: string): boolean {
  if (label.length > LIMITS.locationLabelMax) return false;
  return !RAW_COORDINATE_PATTERN.test(label);
}

export function sanitizeTags(tags: string[]): string[] {
  return tags
    .map((tag) => tag.trim().slice(0, LIMITS.tagMax))
    .filter((tag) => tag.length > 0)
    .slice(0, LIMITS.tagsMaxCount);
}

export function validateMediaPublishInvariant(params: {
  mediaType: 'image' | 'video';
  mimeType: string;
  visibility: 'draft' | 'private' | 'published';
  status: 'active' | 'trashed';
  storageBucketArea: 'private' | 'public';
  storagePath: string;
  publicUrl: string | null;
  exifGpsVerified: boolean;
  ownerUid: string;
}): { ok: true } | { ok: false; reason: string } {
  const isPublicActive = params.visibility === 'published' && params.status === 'active';

  if (params.mediaType === 'image' && !ALLOWED_IMAGE_MIMES.includes(params.mimeType as typeof ALLOWED_IMAGE_MIMES[number])) {
    return { ok: false, reason: 'Invalid image MIME type.' };
  }
  if (params.mediaType === 'video' && !ALLOWED_VIDEO_MIMES.includes(params.mimeType as typeof ALLOWED_VIDEO_MIMES[number])) {
    return { ok: false, reason: 'Invalid video MIME type.' };
  }

  if (isPublicActive) {
    if (params.storageBucketArea !== 'public' || !params.storagePath.startsWith('public/')) {
      return { ok: false, reason: 'Published media must reside under public/.' };
    }
    if (!params.publicUrl || !isValidHttpsUrl(params.publicUrl)) {
      return { ok: false, reason: 'Published media requires a valid HTTPS publicUrl.' };
    }
    if (params.mediaType === 'image' && !params.exifGpsVerified) {
      return { ok: false, reason: 'Image must pass EXIF GPS verification before publishing.' };
    }
    return { ok: true };
  }

  if (
    params.storageBucketArea !== 'private' ||
    !params.storagePath.startsWith(`private/${params.ownerUid}/`)
  ) {
    return { ok: false, reason: 'Private/draft/trashed media must reside under private/{ownerUid}/.' };
  }
  if (params.publicUrl !== null) {
    return { ok: false, reason: 'Private/draft/trashed media must never store a publicUrl.' };
  }
  return { ok: true };
}
