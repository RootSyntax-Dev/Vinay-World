import { auth } from './firebase';

export interface ServerExifVerificationResult {
  gpsFree: boolean;
  verified: boolean;
  gpsFound?: boolean;
  format: string;
  reason: string;
  exifSegmentsChecked?: number;
  sha256?: string;
  byteSize?: number;
  checkedAt?: string;
  serverUnavailable?: boolean;
}

const TIFF_TAG_GPS_IFD = 0x8825;
const TIFF_TAG_EXIF_IFD = 0x8769;
const XMP_GPS_PATTERN = /(?:exif:)?GPS(?:Latitude|Longitude|Info)\b/i;

function readAscii(bytes: Uint8Array, start: number, end: number): string {
  let out = '';
  const limit = Math.min(end, bytes.length);
  for (let i = start; i < limit; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function readUtf8(bytes: Uint8Array, start: number, end: number): string {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(start, Math.min(end, bytes.length)));
  } catch {
    return readAscii(bytes, start, end);
  }
}

function hasXmpGpsTags(text: string): boolean {
  return text.length > 0 && XMP_GPS_PATTERN.test(text);
}

export function sniffImageMimeFromBytes(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

function parseTiffForGps(
  bytes: Uint8Array,
  start: number,
  length: number
): { safe: boolean; gpsFound: boolean; reason: string } {
  if (start < 0 || length < 8 || start + length > bytes.length) {
    return { safe: false, gpsFound: false, reason: 'truncated_tiff_header' };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset + start, length);
  const endian = readAscii(bytes, start, start + 2);
  let littleEndian: boolean;
  if (endian === 'II') {
    littleEndian = true;
  } else if (endian === 'MM') {
    littleEndian = false;
  } else {
    return { safe: false, gpsFound: false, reason: 'invalid_tiff_endian' };
  }

  if (view.getUint16(2, littleEndian) !== 42) {
    return { safe: false, gpsFound: false, reason: 'invalid_tiff_magic' };
  }

  const firstIfd = view.getUint32(4, littleEndian);
  const visited = new Set<number>();
  const queue = [firstIfd];

  while (queue.length > 0) {
    const ifdOff = queue.pop()!;
    if (ifdOff === 0 || visited.has(ifdOff)) continue;
    visited.add(ifdOff);

    if (ifdOff < 0 || ifdOff + 2 > length) {
      return { safe: false, gpsFound: false, reason: 'truncated_ifd_directory' };
    }

    const entryCount = view.getUint16(ifdOff, littleEndian);
    if (entryCount > 2048 || ifdOff + 2 + entryCount * 12 > length) {
      return { safe: false, gpsFound: false, reason: 'malformed_ifd_entries' };
    }

    for (let i = 0; i < entryCount; i += 1) {
      const entryOff = ifdOff + 2 + i * 12;
      const tag = view.getUint16(entryOff, littleEndian);
      if (tag === TIFF_TAG_GPS_IFD) {
        return { safe: false, gpsFound: true, reason: 'gps_ifd_present' };
      }
      if (tag === TIFF_TAG_EXIF_IFD) {
        const subOff = view.getUint32(entryOff + 8, littleEndian);
        if (subOff > 0 && subOff < length) {
          queue.push(subOff);
        }
      }
    }

    const nextIfdPtrOff = ifdOff + 2 + entryCount * 12;
    if (nextIfdPtrOff + 4 <= length) {
      const nextIfd = view.getUint32(nextIfdPtrOff, littleEndian);
      if (nextIfd > 0 && nextIfd < length) {
        queue.push(nextIfd);
      }
    }
  }

  return { safe: true, gpsFound: false, reason: 'verified_no_gps_ifd' };
}

function inspectJpegBytes(bytes: Uint8Array): ServerExifVerificationResult {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return { gpsFree: false, verified: false, gpsFound: false, format: 'jpeg', reason: 'invalid_jpeg_magic' };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  let exifSegmentsChecked = 0;

  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      return { gpsFree: false, verified: false, gpsFound: false, format: 'jpeg', reason: 'malformed_jpeg_marker' };
    }
    while (offset < bytes.length && bytes[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= bytes.length) break;

    const marker = bytes[offset];
    offset += 1;

    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) {
      return { gpsFree: false, verified: false, gpsFound: false, format: 'jpeg', reason: 'truncated_jpeg_segment' };
    }

    const segLen = view.getUint16(offset, false);
    if (segLen < 2 || offset + segLen > bytes.length) {
      return { gpsFree: false, verified: false, gpsFound: false, format: 'jpeg', reason: 'invalid_jpeg_segment_length' };
    }

    if (marker === 0xe1 && segLen >= 8) {
      const header = readAscii(bytes, offset + 2, offset + 8);
      if (header === 'Exif\0\0') {
        exifSegmentsChecked += 1;
        const tiffLen = segLen - 8;
        if (tiffLen > 0) {
          const tiff = parseTiffForGps(bytes, offset + 8, tiffLen);
          if (!tiff.safe) {
            return {
              gpsFree: false,
              verified: false,
              gpsFound: tiff.gpsFound,
              format: 'jpeg',
              reason: tiff.reason,
            };
          }
        }
      } else if (segLen >= 31 && readAscii(bytes, offset + 2, offset + 31) === 'http://ns.adobe.com/xap/1.0/\0') {
        exifSegmentsChecked += 1;
        const xmpText = readUtf8(bytes, offset + 31, offset + segLen);
        if (hasXmpGpsTags(xmpText)) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: true,
            format: 'jpeg',
            reason: 'xmp_gps_present',
          };
        }
      }
    }

    offset += segLen;
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'jpeg',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

function inspectPngBytes(bytes: Uint8Array): ServerExifVerificationResult {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || !sig.every((b, idx) => bytes[idx] === b)) {
    return { gpsFree: false, verified: false, gpsFound: false, format: 'png', reason: 'invalid_png_magic' };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 8;
  let exifSegmentsChecked = 0;

  while (offset + 12 <= bytes.length) {
    const chunkLen = view.getUint32(offset, false);
    const chunkType = readAscii(bytes, offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLen;
    if (dataEnd + 4 > bytes.length) {
      return { gpsFree: false, verified: false, gpsFound: false, format: 'png', reason: 'truncated_png_chunk' };
    }

    if (chunkType === 'eXIf') {
      exifSegmentsChecked += 1;
      if (chunkLen > 0) {
        const tiff = parseTiffForGps(bytes, dataStart, chunkLen);
        if (!tiff.safe) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: tiff.gpsFound,
            format: 'png',
            reason: tiff.reason,
          };
        }
      }
    } else if (chunkType === 'iTXt' || chunkType === 'tEXt') {
      const text = readUtf8(bytes, dataStart, dataEnd);
      if (text.includes('XML:com.adobe.xmp') || text.includes('xmpmeta')) {
        exifSegmentsChecked += 1;
        if (hasXmpGpsTags(text)) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: true,
            format: 'png',
            reason: 'xmp_gps_present',
          };
        }
      }
    }

    if (chunkType === 'IEND') break;
    offset = dataEnd + 4;
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'png',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

function inspectWebpBytes(bytes: Uint8Array): ServerExifVerificationResult {
  if (bytes.length < 16 || readAscii(bytes, 0, 4) !== 'RIFF' || readAscii(bytes, 8, 12) !== 'WEBP') {
    return { gpsFree: false, verified: false, gpsFound: false, format: 'webp', reason: 'invalid_webp_magic' };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let exifSegmentsChecked = 0;

  while (offset + 8 <= bytes.length) {
    const chunkType = readAscii(bytes, offset, offset + 4);
    const chunkLen = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkLen;
    if (dataEnd > bytes.length) {
      return { gpsFree: false, verified: false, gpsFound: false, format: 'webp', reason: 'truncated_webp_chunk' };
    }

    if (chunkType === 'EXIF') {
      exifSegmentsChecked += 1;
      const prefix = chunkLen >= 6 ? readAscii(bytes, dataStart, dataStart + 6) : '';
      const tiffStart = prefix === 'Exif\0\0' ? dataStart + 6 : dataStart;
      const tiffLen = prefix === 'Exif\0\0' ? chunkLen - 6 : chunkLen;
      if (tiffLen > 0) {
        const tiff = parseTiffForGps(bytes, tiffStart, tiffLen);
        if (!tiff.safe) {
          return {
            gpsFree: false,
            verified: false,
            gpsFound: tiff.gpsFound,
            format: 'webp',
            reason: tiff.reason,
          };
        }
      }
    } else if (chunkType === 'XMP ') {
      exifSegmentsChecked += 1;
      const xmpText = readUtf8(bytes, dataStart, dataEnd);
      if (hasXmpGpsTags(xmpText)) {
        return {
          gpsFree: false,
          verified: false,
          gpsFound: true,
          format: 'webp',
          reason: 'xmp_gps_present',
        };
      }
    }

    offset = dataEnd + (chunkLen % 2);
  }

  return {
    gpsFree: true,
    verified: true,
    gpsFound: false,
    format: 'webp',
    exifSegmentsChecked,
    reason: exifSegmentsChecked === 0 ? 'no_exif_present' : 'verified_no_gps_ifd',
  };
}

/**
 * Pure browser binary EXIF/GPS/XMP inspector mirroring server/exifVerify.js.
 * Zero-EXIF PNG, WebP, and JPEG images pass cleanly with { gpsFree: true, verified: true }.
 * Actual GPS IFD (0x8825) or XMP GPS tags are strictly blocked with { gpsFound: true }.
 */
export async function inspectImageBlobForGps(
  blob: Blob,
  declaredMimeType?: string
): Promise<ServerExifVerificationResult> {
  if (!blob || blob.size === 0) {
    return { gpsFree: false, verified: false, gpsFound: false, format: 'unknown', reason: 'empty_buffer' };
  }

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await blob.arrayBuffer());
  } catch {
    return { gpsFree: false, verified: false, gpsFound: false, format: 'unknown', reason: 'unreadable_image' };
  }

  const sniffed = sniffImageMimeFromBytes(bytes);
  const effectiveMime = sniffed || (declaredMimeType || blob.type || '').split(';')[0].trim().toLowerCase();

  let res: ServerExifVerificationResult;
  if (effectiveMime === 'image/jpeg') {
    res = inspectJpegBytes(bytes);
  } else if (effectiveMime === 'image/png') {
    res = inspectPngBytes(bytes);
  } else if (effectiveMime === 'image/webp') {
    res = inspectWebpBytes(bytes);
  } else {
    res = {
      gpsFree: false,
      verified: false,
      gpsFound: false,
      format: effectiveMime || 'unsupported',
      reason: 'format_requires_verified_reencode',
    };
  }

  return {
    ...res,
    byteSize: bytes.byteLength,
    checkedAt: new Date().toISOString(),
  };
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
 * Client-side metadata stripping.
 * Re-encodes raster images (JPEG, PNG, WebP, AVIF) through a clean canvas context,
 * discarding all EXIF, GPS, and XMP segments.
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
 * Distinguishes actual GPS/corruption rejections from endpoint unavailability/non-JSON responses.
 */
export async function verifyExifGpsOnServer(
  blob: Blob,
  contentType: string
): Promise<ServerExifVerificationResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      gpsFree: false,
      verified: false,
      format: contentType,
      reason: 'Authentication required before verifying media metadata.',
      serverUnavailable: true,
    };
  }

  let response: Response;
  try {
    const idToken = await user.getIdToken();
    response = await fetch('/api/media/verify-exif', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': contentType || 'application/octet-stream',
      },
      body: blob,
    });
  } catch (err) {
    return {
      gpsFree: false,
      verified: false,
      format: contentType,
      reason: err instanceof Error ? err.message : 'Verification server unreachable.',
      serverUnavailable: true,
    };
  }

  const contentTypeHeader = (response.headers.get('content-type') || '').toLowerCase();
  const isJson = contentTypeHeader.includes('application/json');
  const payload = isJson
    ? ((await response.json().catch(() => null)) as ServerExifVerificationResult | { error?: string } | null)
    : null;

  if (!response.ok) {
    if (payload && 'verified' in payload) {
      return payload;
    }
    const serverErr = payload && 'error' in payload && payload.error ? payload.error : null;
    const isUnavailable =
      !isJson || response.status === 404 || response.status === 405 || response.status === 502 || response.status === 503;
    return {
      gpsFree: false,
      verified: false,
      format: contentType,
      reason: serverErr || `EXIF verification endpoint returned HTTP ${response.status}.`,
      serverUnavailable: isUnavailable,
    };
  }

  if (!payload || !('verified' in payload)) {
    return {
      gpsFree: false,
      verified: false,
      format: contentType,
      reason: 'Invalid response from verification endpoint.',
      serverUnavailable: true,
    };
  }

  return payload;
}

/**
 * Calls the same-origin server-side Cloudinary URL verifier (POST /api/media/verify-exif-url)
 * to inspect images without hitting browser CORS restrictions.
 */
export async function verifyExifGpsByUrlOnServer(
  imageUrl: string
): Promise<ServerExifVerificationResult> {
  const user = auth.currentUser;
  if (!user) {
    return {
      gpsFree: false,
      verified: false,
      format: 'unknown',
      reason: 'Authentication required before verifying media metadata.',
      serverUnavailable: true,
    };
  }

  let response: Response;
  try {
    const idToken = await user.getIdToken();
    response = await fetch('/api/media/verify-exif-url', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: imageUrl }),
    });
  } catch (err) {
    return {
      gpsFree: false,
      verified: false,
      format: 'unknown',
      reason: err instanceof Error ? err.message : 'Verification server unreachable.',
      serverUnavailable: true,
    };
  }

  const contentTypeHeader = (response.headers.get('content-type') || '').toLowerCase();
  const isJson = contentTypeHeader.includes('application/json');
  const payload = isJson
    ? ((await response.json().catch(() => null)) as ServerExifVerificationResult | { error?: string } | null)
    : null;

  if (!response.ok) {
    if (payload && 'verified' in payload) {
      return payload;
    }
    const serverErr = payload && 'error' in payload && payload.error ? payload.error : null;
    const isUnavailable =
      !isJson || response.status === 404 || response.status === 405 || response.status === 502 || response.status === 503;
    return {
      gpsFree: false,
      verified: false,
      format: 'unknown',
      reason: serverErr || `EXIF URL verification endpoint returned HTTP ${response.status}.`,
      serverUnavailable: isUnavailable,
    };
  }

  if (!payload || !('verified' in payload)) {
    return {
      gpsFree: false,
      verified: false,
      format: 'unknown',
      reason: 'Invalid response from verification endpoint.',
      serverUnavailable: true,
    };
  }

  return payload;
}
