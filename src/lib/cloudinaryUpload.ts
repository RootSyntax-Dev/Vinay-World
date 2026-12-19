import { computeSha256Hex } from './exifUtils';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_VIDEO_MIMES,
  isValidHttpsUrl,
  LIMITS,
} from './validators';

export interface CloudinaryConfigStatus {
  configured: boolean;
  cloudName: string;
  uploadPreset: string;
}

export interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  mimeType: string;
  byteSize: number;
  checksumSha256: string;
}

interface CloudinaryApiResponse {
  secure_url?: unknown;
  public_id?: unknown;
  error?: {
    message?: unknown;
  };
}

export function getCloudinaryConfigStatus(): CloudinaryConfigStatus {
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  return {
    configured: Boolean(cloudName && uploadPreset),
    cloudName,
    uploadPreset,
  };
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfigStatus().configured;
}

function getSafeExtension(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    default:
      throw new Error(`Unsupported MIME type: ${mimeType}`);
  }
}

function assertAllowedUpload(file: Blob, mediaType: 'image' | 'video'): string {
  const mime = file.type.toLowerCase();
  if (mediaType === 'image') {
    if (!ALLOWED_IMAGE_MIMES.includes(mime as typeof ALLOWED_IMAGE_MIMES[number])) {
      throw new Error('Allowed image formats: JPEG, PNG, WebP, AVIF.');
    }
    if (file.size > LIMITS.imageMaxBytes) {
      throw new Error('Image exceeds the 15 MB upload limit.');
    }
    return mime;
  }

  if (!ALLOWED_VIDEO_MIMES.includes(mime as typeof ALLOWED_VIDEO_MIMES[number])) {
    throw new Error('Allowed video formats: MP4, WebM.');
  }
  if (file.size > LIMITS.videoMaxBytes) {
    throw new Error('Video exceeds the 100 MB upload limit.');
  }
  return mime;
}

/**
 * Uploads media (already EXIF GPS-stripped on client for images) to Cloudinary
 * using an unsigned upload preset. Never exposes an API secret in client code.
 */
export async function uploadToCloudinaryUnsigned(params: {
  file: Blob;
  mediaType: 'image' | 'video';
  mediaId: string;
}): Promise<CloudinaryUploadResult> {
  const { configured, cloudName, uploadPreset } = getCloudinaryConfigStatus();
  if (!configured) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in your environment.'
    );
  }

  const mimeType = assertAllowedUpload(params.file, params.mediaType);
  const ext = getSafeExtension(mimeType);
  const checksumSha256 = await computeSha256Hex(params.file);

  const formData = new FormData();
  formData.append('file', params.file, `${params.mediaId}.${ext}`);
  formData.append('upload_preset', uploadPreset);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
  } catch (err) {
    throw new Error(
      err instanceof Error ? `Cloudinary network error: ${err.message}` : 'Cloudinary upload failed.'
    );
  }

  const payload = (await response.json().catch(() => null)) as CloudinaryApiResponse | null;
  if (!response.ok) {
    const apiMessage =
      payload?.error && typeof payload.error.message === 'string'
        ? payload.error.message
        : `HTTP ${response.status}`;
    throw new Error(`Cloudinary upload failed: ${apiMessage}`);
  }

  const secureUrl = typeof payload?.secure_url === 'string' ? payload.secure_url.trim() : '';
  const publicId = typeof payload?.public_id === 'string' ? payload.public_id.trim() : '';

  if (!secureUrl || !isValidHttpsUrl(secureUrl)) {
    throw new Error('Cloudinary did not return a valid HTTPS secure_url.');
  }
  if (!publicId || publicId.length > 512) {
    throw new Error('Cloudinary did not return a valid public_id.');
  }

  return {
    secure_url: secureUrl,
    public_id: publicId,
    mimeType,
    byteSize: params.file.size,
    checksumSha256,
  };
}
