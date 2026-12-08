/**
 * Authentication module boundary.
 * Owns Firebase ID token verification orchestration and linking verified
 * Firebase identities to Sankofa User records in PostgreSQL.
 */
export { extractBearerToken } from "./bearer-token";
