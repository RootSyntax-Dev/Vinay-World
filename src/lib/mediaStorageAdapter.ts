import {
  deleteObject,
  getBlob,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import {
  collection,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, storage } from './firebase';
import {
  formatStorageError,
  handleFirestoreError,
  OperationType,
} from './firebaseErrors';
import {
  computeSha256Hex,
  stripExifGpsClientSide,
  verifyExifGpsOnServer,
} from './exifUtils';
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_VIDEO_MIMES,
  isValidId,
  LIMITS,
} from './validators';

export interface PrivatePreviewHandle {
  objectUrl: string;
  contentType: string;
  size: number;
  revoke: () => void;
}

export interface TransitionResult {
  storagePath: string;
  publicUrl: string | null;
  exifGpsVerified: boolean;
  checksumSha256: string;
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
 * Uploads raw media strictly to the owner-only private vault (/private/{ownerUid}/).
 * NEVER generates or returns a public download URL or download token.
 */
export async function uploadPrivateMedia(params: {
  ownerUid: string;
  mediaId: string;
  file: Blob;
  mediaType: 'image' | 'video';
}): Promise<{ storagePath: string; mimeType: string; byteSize: number; checksumSha256: string }> {
  if (!isValidId(params.ownerUid) || !isValidId(params.mediaId)) {
    throw new Error('Invalid owner UID or media ID.');
  }

  const mimeType = assertAllowedUpload(params.file, params.mediaType);
  const ext = getSafeExtension(mimeType);
  const storagePath = `private/${params.ownerUid}/${params.mediaId}.${ext}`;
  const checksumSha256 = await computeSha256Hex(params.file);

  try {
    await uploadBytes(ref(storage, storagePath), params.file, {
      contentType: mimeType,
      cacheControl: 'private, no-store',
      customMetadata: {
        mediaId: params.mediaId,
        checksumSha256,
        exifGpsVerified: 'false',
      },
    });
  } catch (error) {
    throw new Error(formatStorageError(error));
  }

  return {
    storagePath,
    mimeType,
    byteSize: params.file.size,
    checksumSha256,
  };
}

/**
 * Authenticated owner-only preview using getBlob() + ephemeral Object URL.
 * Always call handle.revoke() on component unmount or sign-out.
 */
export async function fetchPrivatePreviewBlobUrl(
  storagePath: string
): Promise<PrivatePreviewHandle> {
  if (!storagePath.startsWith('private/')) {
    throw new Error('Refusing private blob fetch for non-private path.');
  }

  let blob: Blob;
  try {
    blob = await getBlob(ref(storage, storagePath));
  } catch (error) {
    throw new Error(formatStorageError(error));
  }

  const objectUrl = URL.createObjectURL(blob);
  let revoked = false;
  return {
    objectUrl,
    contentType: blob.type || 'application/octet-stream',
    size: blob.size,
    revoke: () => {
      if (!revoked) {
        revoked = true;
        URL.revokeObjectURL(objectUrl);
      }
    },
  };
}

/**
 * Secure Private -> Public transition:
 * 1. Fetches private blob via authenticated getBlob().
 * 2. For images: strips EXIF GPS client-side (defense-in-depth), re-encodes to clean JPEG/PNG/WebP,
 *    and independently verifies zero GPS IFD tags on the server (/api/media/verify-exif).
 *    FAILS CLOSED if verification fails.
 * 3. Uploads verified copy to /public/visuals/{year}/{mediaId}.{ext} with short cache TTL.
 * 4. Updates Firestore ONLY AFTER verification and public upload succeed.
 */
export async function promotePrivateToPublic(params: {
  mediaId: string;
  privateStoragePath: string;
  mediaType: 'image' | 'video';
  year?: string;
}): Promise<TransitionResult> {
  if (!isValidId(params.mediaId)) {
    throw new Error('Invalid media ID.');
  }
  if (!params.privateStoragePath.startsWith('private/')) {
    throw new Error('Source object must come from the private vault.');
  }

  let sourceBlob: Blob;
  try {
    sourceBlob = await getBlob(ref(storage, params.privateStoragePath));
  } catch (error) {
    throw new Error(formatStorageError(error));
  }

  let publishBlob = sourceBlob;
  let publishMime = sourceBlob.type.toLowerCase();
  let exifGpsVerified = false;

  if (params.mediaType === 'image') {
    const targetMime: 'image/jpeg' | 'image/png' | 'image/webp' =
      publishMime === 'image/png'
        ? 'image/png'
        : publishMime === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg';

    // Defense-in-depth client strip + mandatory server-side binary GPS verification.
    publishBlob = await stripExifGpsClientSide(sourceBlob, targetMime);
    publishMime = targetMime;

    const verification = await verifyExifGpsOnServer(publishBlob, publishMime);
    if (!verification.verified || !verification.gpsFree) {
      throw new Error(
        `Publish blocked (fail-closed): EXIF GPS verification failed (${verification.reason}).`
      );
    }
    exifGpsVerified = true;
  }

  const checksumSha256 = await computeSha256Hex(publishBlob);
  const ext = getSafeExtension(publishMime);
  const yearFolder = params.year && /^\d{4}$/.test(params.year) ? params.year : String(new Date().getUTCFullYear());
  const publicPath = `public/visuals/${yearFolder}/${params.mediaId}.${ext}`;

  let publicUrl: string;
  try {
    await uploadBytes(ref(storage, publicPath), publishBlob, {
      contentType: publishMime,
      cacheControl: 'public, max-age=3600',
      customMetadata: {
        mediaId: params.mediaId,
        checksumSha256,
        exifGpsVerified: exifGpsVerified ? 'true' : 'false',
      },
    });
    publicUrl = await getDownloadURL(ref(storage, publicPath));
  } catch (error) {
    throw new Error(formatStorageError(error));
  }

  const docPath = `media/${params.mediaId}`;
  try {
    await updateDoc(doc(db, 'media', params.mediaId), {
      storageBucketArea: 'public',
      storagePath: publicPath,
      publicUrl,
      checksumSha256,
      exifGpsStripped: params.mediaType === 'image',
      exifGpsVerified,
      visibility: 'published',
      status: 'active',
      publishedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Clean up newly uploaded public object if Firestore update fails.
    await deleteObject(ref(storage, publicPath)).catch(() => undefined);
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }

  return {
    storagePath: publicPath,
    publicUrl,
    exifGpsVerified,
    checksumSha256,
  };
}

/**
 * Secure Public -> Private transition (Unpublish / Move to Private / Trash):
 * 1. Ensures a clean zero-token private master exists under /private/{ownerUid}/.
 * 2. Updates Firestore FIRST to immediately hide the item and clear publicUrl = null.
 * 3. Deletes the /public/ object to revoke its download URL and token.
 *    If deletion fails, logs a retry entry in deletionQueue/{jobId} so no orphan remains.
 */
export async function demotePublicToPrivate(params: {
  ownerUid: string;
  mediaId: string;
  publicStoragePath: string;
  previousPublicUrl: string | null;
  targetVisibility?: 'private' | 'draft';
  targetStatus?: 'active' | 'trashed';
  existingPrivatePath?: string | null;
}): Promise<{ privatePath: string; publicObjectDeleted: boolean; queuedForRetry: boolean }> {
  if (!isValidId(params.ownerUid) || !isValidId(params.mediaId)) {
    throw new Error('Invalid owner UID or media ID.');
  }

  let privatePath = params.existingPrivatePath || '';
  if (!privatePath.startsWith(`private/${params.ownerUid}/`)) {
    let blob: Blob;
    try {
      blob = await getBlob(ref(storage, params.publicStoragePath));
    } catch (error) {
      throw new Error(formatStorageError(error));
    }
    const ext = getSafeExtension(blob.type.toLowerCase());
    privatePath = `private/${params.ownerUid}/${params.mediaId}.${ext}`;
    try {
      await uploadBytes(ref(storage, privatePath), blob, {
        contentType: blob.type,
        cacheControl: 'private, no-store',
        customMetadata: {
          mediaId: params.mediaId,
          exifGpsVerified: 'false',
        },
      });
    } catch (error) {
      throw new Error(formatStorageError(error));
    }
  }

  const nextStatus = params.targetStatus ?? 'active';
  const nextVisibility = params.targetVisibility ?? 'private';

  try {
    await updateDoc(doc(db, 'media', params.mediaId), {
      storageBucketArea: 'private',
      storagePath: privatePath,
      publicUrl: null,
      visibility: nextVisibility,
      status: nextStatus,
      trashedAt: nextStatus === 'trashed' ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `media/${params.mediaId}`);
  }

  let publicObjectDeleted = false;
  let queuedForRetry = false;
  if (params.publicStoragePath.startsWith('public/')) {
    try {
      await deleteObject(ref(storage, params.publicStoragePath));
      publicObjectDeleted = true;
    } catch (error) {
      queuedForRetry = true;
      const jobRef = doc(collection(db, 'deletionQueue'));
      await setDoc(jobRef, {
        ownerId: params.ownerUid,
        entityType: 'media',
        entityId: params.mediaId,
        storagePaths: [params.publicStoragePath],
        status: 'pending',
        lastError: error instanceof Error ? error.message.slice(0, 480) : 'delete_failed',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => undefined);
    }
  }

  return { privatePath, publicObjectDeleted, queuedForRetry };
}

/**
 * Checks whether a previously public download URL has been revoked (expects non-200 response).
 */
export async function verifyPublicUrlRevoked(url: string): Promise<{
  revoked: boolean;
  status: number | null;
}> {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    return { revoked: res.status === 403 || res.status === 404, status: res.status };
  } catch {
    return { revoked: false, status: null };
  }
}
