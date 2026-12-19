import { FirebaseError } from 'firebase/app';
import { auth, FIREBASE_META } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };

  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatAuthError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Sign-in was cancelled before completing.';
      case 'auth/popup-blocked':
        return 'Pop-up was blocked by your browser. Allow pop-ups for this site and try again.';
      case 'auth/unauthorized-domain':
        return 'This preview domain is not authorized for Google Sign-In in Firebase Console.';
      case 'auth/network-request-failed':
        return 'Network error during sign-in. Check your connection and try again.';
      case 'auth/user-token-expired':
      case 'auth/id-token-expired':
        return 'Your session has expired. Please sign in again.';
      case 'auth/too-many-requests':
        return 'Too many sign-in attempts. Please wait a moment and try again.';
      default:
        return 'Unable to complete sign-in. Verify your account and try again.';
    }
  }
  return 'Authentication could not be completed.';
}

export function formatStorageError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'storage/unauthorized':
        return 'Storage access denied by security rules. Confirm you are signed in as the owner.';
      case 'storage/object-not-found':
        return 'The requested media file was not found.';
      case 'storage/canceled':
        return 'Media operation was cancelled.';
      case 'storage/bucket-not-found':
      case 'storage/project-not-found':
        return `Firebase Storage bucket (${FIREBASE_META.storageBucket}) is not enabled yet. Review docs/FIREBASE_SETUP.md.`;
      case 'storage/quota-exceeded':
        return 'Storage quota has been reached for this Firebase project.';
      case 'storage/retry-limit-exceeded':
        return 'Upload timed out. Check network connectivity and CORS configuration.';
      default:
        return `Storage operation failed (${error.code}).`;
    }
  }
  return error instanceof Error ? error.message : 'Storage operation failed.';
}

export function isQuotaExceededError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('Quota exceeded');
}
