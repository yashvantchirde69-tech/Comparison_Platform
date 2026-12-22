import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile as firebaseUpdateProfile,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (patch: { displayName: string; preferredCity: string; preferredLanguage: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const authSeqRef = React.useRef(0);
  const pendingDisplayNameRef = React.useRef<string>('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const seq = ++authSeqRef.current;
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const bootstrapped =
        Boolean(firebaseUser.emailVerified) && firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL;
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const [adminRes, snap] = await Promise.all([
          getDoc(doc(db, 'admins', firebaseUser.uid)).catch(() => null),
          getDoc(userRef),
        ]);
        if (seq !== authSeqRef.current) return;
        const adminDocExists = Boolean(adminRes?.exists());
        setIsAdmin(bootstrapped || adminDocExists);
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          const resolvedName = (
            pendingDisplayNameRef.current ||
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Member'
          ).slice(0, 100);
          pendingDisplayNameRef.current = '';
          const newProfile = {
            uid: firebaseUser.uid,
            displayName: resolvedName,
            email: (firebaseUser.email || '').slice(0, 160),
            photoURL: (firebaseUser.photoURL || '').slice(0, 500),
            role: 'user' as const,
            preferredCity: 'Mumbai',
            preferredLanguage: 'English',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          if (seq !== authSeqRef.current) return;
          setProfile({ ...newProfile, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        }
      } catch (err) {
        if (seq === authSeqRef.current) {
          console.warn('Could not sync user profile:', err);
        }
      } finally {
        if (seq === authSeqRef.current) {
          setAuthReady(true);
        }
      }
    });
    return unsub;
  }, []);

  const signInGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUpEmail = useCallback(async (name: string, email: string, password: string) => {
    const cleanName = name.trim().slice(0, 100);
    pendingDisplayNameRef.current = cleanName;
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (cleanName) {
        await firebaseUpdateProfile(cred.user, { displayName: cleanName });
        const userRef = doc(db, 'users', cred.user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists() && snap.data().displayName !== cleanName) {
            await updateDoc(userRef, { displayName: cleanName, updatedAt: serverTimestamp() });
          }
          setProfile((prev) => (prev && prev.uid === cred.user.uid ? { ...prev, displayName: cleanName } : prev));
        } catch {
          // Non-fatal: onAuthStateChanged will hydrate profile
        }
      }
    } finally {
      pendingDisplayNameRef.current = '';
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateUserProfile = useCallback(
    async (patch: { displayName: string; preferredCity: string; preferredLanguage: string }) => {
      if (!user) throw new Error('Please sign in first.');
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: patch.displayName.slice(0, 100),
          preferredCity: patch.preferredCity.slice(0, 80),
          preferredLanguage: patch.preferredLanguage.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: patch.displayName,
                preferredCity: patch.preferredCity,
                preferredLanguage: patch.preferredLanguage,
              }
            : prev
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const authValue = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isAdmin,
      signInGoogle,
      signInEmail,
      signUpEmail,
      resetPassword,
      logout,
      updateUserProfile,
    }),
    [user, profile, authReady, isAdmin, signInGoogle, signInEmail, signUpEmail, resetPassword, logout, updateUserProfile]
  );

  return <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
