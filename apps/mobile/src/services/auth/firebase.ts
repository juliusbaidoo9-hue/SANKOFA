import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import * as FirebaseAuth from "firebase/auth";
import {
  createUserWithEmailAndPassword,
  inMemoryPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type Persistence,
  type User,
} from "firebase/auth";
import { isFirebaseConfigured, mobileEnv } from "../../config/env";
import { secureAuthStorage } from "./secure-storage";

/**
 * Client-side Firebase Auth wrapper. The rest of the app only uses the functions
 * exported here, so swapping in native phone OTP / Google / Apple sign-in later
 * (via a development build) does not touch screens or the API client.
 */

type ReactNativeStorage = typeof secureAuthStorage;

// Metro resolves firebase/auth to its React Native build, which exports
// getReactNativePersistence; the web typings do not declare it.
const getReactNativePersistence = (
  FirebaseAuth as unknown as {
    getReactNativePersistence?: (storage: ReactNativeStorage) => Persistence;
  }
).getReactNativePersistence;

let authInstance: Auth | null = null;

function getFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) return getApp();
  return initializeApp(mobileEnv.firebase);
}

export function getFirebaseAuth(): Auth {
  if (authInstance) return authInstance;
  if (!isFirebaseConfigured()) {
    throw new Error("Sign-in is not set up yet. Add the EXPO_PUBLIC_FIREBASE_* values.");
  }
  const app = getFirebaseApp();
  authInstance = FirebaseAuth.initializeAuth(app, {
    persistence: getReactNativePersistence
      ? getReactNativePersistence(secureAuthStorage)
      : inMemoryPersistence,
  });
  return authInstance;
}

export function watchAuthState(listener: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured()) {
    listener(null);
    return () => undefined;
  }
  return onAuthStateChanged(getFirebaseAuth(), listener);
}

export async function signUpWithEmail(email: string, password: string): Promise<User> {
  const result = await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  return result.user;
}

export function resetPassword(email: string): Promise<void> {
  return sendPasswordResetEmail(getFirebaseAuth(), email.trim());
}

export function signOut(): Promise<void> {
  return firebaseSignOut(getFirebaseAuth());
}

/** Current Firebase ID token, or null when signed out. */
export async function getIdToken(forceRefresh = false): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const user = getFirebaseAuth().currentUser;
  return user ? user.getIdToken(forceRefresh) : null;
}

/** Turns Firebase error codes into calm, human messages. */
export function describeAuthError(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/email-already-in-use":
      return "You already have an account. Sign in instead.";
    case "auth/weak-password":
      return "Use at least 6 characters for your password.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Email or password is wrong.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a minute and try again.";
    case "auth/network-request-failed":
      return "No connection. Check your data or Wi-Fi.";
    default:
      return error instanceof Error ? error.message : "Something went wrong. Please try again.";
  }
}
