"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
};

export const firebaseConfigured = Boolean(config.apiKey && config.authDomain && config.projectId);

/** Local-only developer sign-in (the server must also have DEV_AUTH_ENABLED=true). */
export const devAuthEnabled = process.env.NEXT_PUBLIC_DEV_AUTH_ENABLED === "true";

let app: FirebaseApp | null = null;

export function firebaseAuth(): Auth | null {
  if (!firebaseConfigured) return null;
  app ??= getApps()[0] ?? initializeApp(config);
  return getAuth(app);
}
