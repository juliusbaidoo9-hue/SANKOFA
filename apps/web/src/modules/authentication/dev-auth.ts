import type { VerifiedFirebaseIdentity } from "@/infrastructure/firebase/admin";
import { ConfigurationError, UnauthorizedError } from "@/shared/errors/app-error";

const DEV_PREFIX = "dev:";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Local-development sign-in so the CMS and API can be used before Firebase is set up.
 * A bearer token of the form `dev:<email>` signs in as that email, but ONLY when
 * DEV_AUTH_ENABLED=true and NODE_ENV is not production. In production, setting
 * DEV_AUTH_ENABLED is a configuration error and no dev token is ever accepted.
 * Returns null when the token is not a dev token (normal Firebase verification applies).
 */
export function resolveDevIdentity(
  token: string,
  env: { NODE_ENV?: string; DEV_AUTH_ENABLED?: string } = process.env,
): VerifiedFirebaseIdentity | null {
  const enabled = env.DEV_AUTH_ENABLED === "true";
  if (enabled && env.NODE_ENV === "production") {
    throw new ConfigurationError("DEV_AUTH_ENABLED must never be set in production.");
  }
  if (!token.startsWith(DEV_PREFIX)) return null;
  if (!enabled) throw new UnauthorizedError("Invalid or expired authentication token.");

  const email = token.slice(DEV_PREFIX.length).trim().toLowerCase();
  if (!EMAIL.test(email)) throw new UnauthorizedError("Invalid developer sign-in.");
  return { firebaseUid: `dev:${email}`, email, phoneNumber: null, provider: "dev" };
}
