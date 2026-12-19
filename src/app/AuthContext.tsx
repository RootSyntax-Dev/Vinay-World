import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider, testFirestoreConnection } from '@/lib/firebase';
import { formatAuthError } from '@/lib/firebaseErrors';

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'authorized_owner'
  | 'unauthorized';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutOwner: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Verifies whether the signed-in user has a trusted out-of-band admins/{uid} record.
 * Non-owners receive permission-denied from Firestore Rules and are rejected immediately.
 */
async function checkOwnerAuthorization(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'owner';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      setStatus('loading');
      try {
        // Force fresh token validation to detect revoked/expired sessions early.
        await nextUser.getIdToken();
      } catch (tokenErr) {
        setError(formatAuthError(tokenErr));
        await signOut(auth).catch(() => undefined);
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      const isOwner = await checkOwnerAuthorization(nextUser);
      if (!isOwner) {
        setError(
          'This Google account is not authorized as the owner of Vinay.World. Sign in with the provisioned owner account.'
        );
        await signOut(auth).catch(() => undefined);
        setUser(null);
        setStatus('unauthorized');
        return;
      }

      setError(null);
      setUser(nextUser);
      setStatus('authorized_owner');
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setStatus('loading');
    try {
      await signInWithPopup(auth, googleProvider);
      // Authorization verification runs inside onAuthStateChanged.
    } catch (signInErr) {
      setError(formatAuthError(signInErr));
      setStatus('unauthenticated');
    }
  }, []);

  const signOutOwner = useCallback(async () => {
    setError(null);
    await signOut(auth);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) {
      setStatus('unauthenticated');
      return false;
    }
    try {
      await auth.currentUser.getIdToken(true);
      return true;
    } catch (refreshErr) {
      setError(formatAuthError(refreshErr));
      await signOut(auth).catch(() => undefined);
      setUser(null);
      setStatus('unauthenticated');
      return false;
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        error,
        signInWithGoogle,
        signOutOwner,
        refreshSession,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
