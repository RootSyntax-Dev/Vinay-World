import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase/firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

// CRITICAL: Always pass the explicit named firestoreDatabaseId (never rely on default).
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const FIREBASE_META = {
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  storageBucket: firebaseConfig.storageBucket,
} as const;

let connectionChecked = false;

/**
 * Verifies Firestore connectivity once on startup without polling or reading private data.
 * A permission-denied or not-found response confirms the client reached the backend online.
 */
export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionChecked) return true;
  connectionChecked = true;

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Firebase connectivity check failed: client is offline. Check firebase/firebase-applet-config.json.');
      return false;
    }
    return true;
  }
}
