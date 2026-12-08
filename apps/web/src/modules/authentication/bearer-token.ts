import { UnauthorizedError } from "@/shared/errors/app-error";

/**
 * Extracts a raw bearer token from an HTTP Authorization header value.
 * Pure helper with no Next.js dependency.
 */
export function extractBearerToken(authorizationHeader: string | null): string {
  if (!authorizationHeader) {
    throw new UnauthorizedError("Missing Authorization header.");
  }

  const [scheme, token] = authorizationHeader.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    throw new UnauthorizedError("Invalid Authorization header format. Expected 'Bearer <token>'.");
  }

  return token;
}
