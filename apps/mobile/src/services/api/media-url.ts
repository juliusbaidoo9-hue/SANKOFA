import { mobileEnv } from "../../config/env";

/**
 * Card photo URLs are absolute in staging and production (Supabase Storage) and
 * relative (`/api/v1/media/files/…`) in local development. Resolve relative ones
 * against the API's origin. Returns null for anything that isn't http(s).
 */
export function resolveMediaUrl(
  url: string,
  apiBaseUrl: string = mobileEnv.apiBaseUrl,
): string | null {
  try {
    const resolved = new URL(url, apiBaseUrl);
    return resolved.protocol === "https:" || resolved.protocol === "http:"
      ? resolved.toString()
      : null;
  } catch {
    return null;
  }
}
