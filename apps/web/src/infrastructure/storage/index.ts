import "server-only";
import { ConfigurationError } from "@/shared/errors/app-error";
import { localDiskStorage } from "./local-disk.storage";
import type { MediaStoragePort } from "./storage.port";
import { createSupabaseStorage } from "./supabase.storage";

export type { MediaStoragePort, MediaUploadRequest } from "./storage.port";
export { LOCAL_MEDIA_URL_PREFIX, localDiskStorage } from "./local-disk.storage";

/**
 * MEDIA_STORAGE=supabase (staging/production) or local (development).
 * Production must choose explicitly; local disk is never used there by default.
 */
export function getMediaStorage(env: NodeJS.ProcessEnv = process.env): MediaStoragePort {
  const choice = env.MEDIA_STORAGE ?? (env.NODE_ENV === "production" ? undefined : "local");
  if (choice === "supabase") return createSupabaseStorage(env);
  if (choice === "local") return localDiskStorage;
  throw new ConfigurationError("Set MEDIA_STORAGE to supabase (or local for development).");
}

export function isLocalMediaStorage(env: NodeJS.ProcessEnv = process.env): boolean {
  return (env.MEDIA_STORAGE ?? (env.NODE_ENV === "production" ? "" : "local")) === "local";
}
