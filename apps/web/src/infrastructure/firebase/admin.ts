import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { ConfigurationError, UnauthorizedError } from "@/shared/errors/app-error";

let cachedApp: App | null = null;

function getFirebaseAdminApp(): App {
  if (cachedApp) {
    return cachedApp;
  }

  if (getApps().length > 0) {
    cachedApp = getApp();
    return cachedApp;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !rawPrivateKey) {
    throw new ConfigurationError(
      "Firebase Admin SDK is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.",
    );
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");

  cachedApp = initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });

  return cachedApp;
}

export interface VerifiedFirebaseIdentity {
  firebaseUid: string;
  email: string | null;
  phoneNumber: string | null;
  provider: string;
}

/**
 * Verifies a Firebase ID token sent by mobile or web clients using Firebase Admin SDK.
 * Never trusts unverified client-supplied identity claims.
 */
export async function verifyFirebaseIdToken(
  idToken: string,
  checkRevoked = false,
): Promise<VerifiedFirebaseIdentity> {
  if (!idToken.trim()) {
    throw new UnauthorizedError("Missing authentication token.");
  }

  try {
    const app = getFirebaseAdminApp();
    const decoded: DecodedIdToken = await getAuth(app).verifyIdToken(idToken, checkRevoked);

    return {
      firebaseUid: decoded.uid,
      email: decoded.email ?? null,
      phoneNumber: decoded.phone_number ?? null,
      provider: decoded.firebase?.sign_in_provider ?? "unknown",
    };
  } catch (error) {
    if (error instanceof ConfigurationError) {
      throw error;
    }
    throw new UnauthorizedError("Invalid or expired authentication token.");
  }
}

/** Firebase-backed revoker used by account deletion. */
export const firebaseIdentityRevoker = {
  async revokeSessions(firebaseUid: string): Promise<void> {
    await getAuth(getFirebaseAdminApp()).revokeRefreshTokens(firebaseUid);
  },
  async deleteIdentity(firebaseUid: string): Promise<void> {
    try {
      await getAuth(getFirebaseAdminApp()).deleteUser(firebaseUid);
    } catch (error) {
      // Already gone is fine: the goal is that it no longer exists.
      if ((error as { code?: string } | null)?.code !== "auth/user-not-found") throw error;
    }
  },
};
