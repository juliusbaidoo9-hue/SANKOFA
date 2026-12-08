import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MediaStoragePort } from "./storage.port";

/** Served by GET /api/v1/media/files/{key} (development only). */
export const LOCAL_MEDIA_URL_PREFIX = "/api/v1/media/files/";
const SAFE_KEY = /^[a-z0-9][a-z0-9/_.-]{0,200}$/;

function rootDir() {
  return path.resolve(process.env.MEDIA_LOCAL_DIR ?? path.join(process.cwd(), ".media"));
}

/** Resolves a key inside the media folder, refusing anything that could escape it. */
export function localPathFor(key: string): string | null {
  if (!SAFE_KEY.test(key) || key.includes("..")) return null;
  const root = rootDir();
  const full = path.resolve(root, key);
  return full.startsWith(root + path.sep) ? full : null;
}

/** Development adapter: writes files under MEDIA_LOCAL_DIR (default apps/web/.media). */
export const localDiskStorage: MediaStoragePort & {
  readObject(key: string): Promise<Uint8Array | null>;
} = {
  async putObject({ key, body }) {
    const full = localPathFor(key);
    if (!full) throw new Error("Invalid media key.");
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, body);
    return { url: `${LOCAL_MEDIA_URL_PREFIX}${key}` };
  },
  async deleteObject(key) {
    const full = localPathFor(key);
    if (full) await rm(full, { force: true });
  },
  async readObject(key) {
    const full = localPathFor(key);
    if (!full) return null;
    try {
      return new Uint8Array(await readFile(full));
    } catch {
      return null;
    }
  },
};
