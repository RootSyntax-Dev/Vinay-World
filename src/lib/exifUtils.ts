import { auth } from './firebase';

export interface ServerExifVerificationResult {
  gpsFree: boolean;
  verified: boolean;
  format: string;
  reason: string;
  exifSegmentsChecked?: number;
  sha256?: string;
  byteSize?: number;
  checkedAt?: string;
}

/**
 * Computes a hex SHA-256 checksum for media backup manifests.
 */
export async function computeSha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Client-side defense-in-depth metadata stripping.
 * Re-encodes raster images through a clean canvas context (which discards EXIF/GPS/XMP segments).
 * IMPORTANT: Never treat this client step as the sole security guarantee; always pass the output
 * through verifyExifGpsOnServer() before publishing any image to public storage.
 */
export async function stripExifGpsClientSide(
  blob: Blob,
  targetMimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Unable to initialize canvas context for EXIF stripping.');
    }
    ctx.drawImage(bitmap, 0, 0);

    const sanitized = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMimeType, targetMimeType === 'image/png' ? undefined : quality)
    );
    if (!sanitized) {
      throw new Error('Image re-encoding failed during EXIF stripping.');
    }
    return sanitized;
  } finally {
    bitmap.close();
  }
}

/**
 * Calls the authenticated server-side binary EXIF verifier (POST /api/media/verify-exif).
 * Fails closed: returns { gpsFree: false, verified: false } if the server rejects or cannot parse.
 */
export async function verifyExifGpsOnServer(
  blob: Blob,
  contentType: string
): Promise<ServerExifVerificationResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Authentication required before verifying media metadata.');
  }

  const idToken = await user.getIdToken();
  const response = await fetch('/api/media/verify-exif', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': contentType,
    },
    body: blob,
  });

  const payload = (await response.json().catch(() => null)) as
    | ServerExifVerificationResult
    | { error?: string }
    | null;

  if (!response.ok) {
    if (payload && 'verified' in payload) {
      return payload;
    }
    const message = payload && 'error' in payload && payload.error ? payload.error : 'EXIF verification failed.';
    return {
      gpsFree: false,
      verified: false,
      format: contentType,
      reason: message,
    };
  }

  return payload as ServerExifVerificationResult;
}
