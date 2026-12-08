import "server-only";
import { ConfigurationError } from "@/shared/errors/app-error";
import type { MediaStoragePort } from "./storage.port";

/**
 * Supabase Storage over its REST API (no SDK). Uses the service role key, so it
 * must only ever run on the server. The bucket must be public-read: card images
 * are public content that the app loads directly.
 */
export function createSupabaseStorage(env: NodeJS.ProcessEnv = process.env): MediaStoragePort {
  const baseUrl = env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = env.MEDIA_BUCKET ?? "media";
  if (!baseUrl || !serviceKey) {
    throw new ConfigurationError(
      "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for media storage.",
    );
  }
  const headers = { authorization: `Bearer ${serviceKey}`, apikey: serviceKey };

  return {
    async putObject({ key, contentType, body }) {
      const res = await fetch(`${baseUrl}/storage/v1/object/${bucket}/${key}`, {
        method: "POST",
        headers: {
          ...headers,
          "content-type": contentType,
          "cache-control": "max-age=31536000",
          "x-upsert": "false",
        },
        body: Buffer.from(body),
      });
      if (!res.ok) throw new Error(`Media upload failed with status ${res.status}.`);
      return { url: `${baseUrl}/storage/v1/object/public/${bucket}/${key}` };
    },
    async deleteObject(key) {
      const res = await fetch(`${baseUrl}/storage/v1/object/${bucket}`, {
        method: "DELETE",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ prefixes: [key] }),
      });
      if (!res.ok && res.status !== 404) {
        throw new Error(`Media delete failed with status ${res.status}.`);
      }
    },
  };
}
