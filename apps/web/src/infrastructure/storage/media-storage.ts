import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ValidationError } from "@/shared/errors/app-error";

export type UploadedMediaType = "image" | "video";

export interface SavedMediaResult {
  url: string;
  fileName: string;
  mediaType: UploadedMediaType;
  sizeBytes: number;
}

const ALLOWED_MIME_TO_EXT: Record<string, { ext: string; mediaType: UploadedMediaType }> = {
  "image/jpeg": { ext: "jpg", mediaType: "image" },
  "image/png": { ext: "png", mediaType: "image" },
  "image/webp": { ext: "webp", mediaType: "image" },
  "video/mp4": { ext: "mp4", mediaType: "video" },
  "video/quicktime": { ext: "mov", mediaType: "video" },
  "video/webm": { ext: "webm", mediaType: "video" },
};

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Local disk storage adapter for development (`apps/web/public/uploads`).
 * Designed behind a single boundary so production can swap to Cloudflare R2
 * or AWS S3 via `@aws-sdk/client-s3` without touching routes or UI.
 */
export async function saveUploadedMedia(input: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<SavedMediaResult> {
  const spec = ALLOWED_MIME_TO_EXT[input.mimeType.toLowerCase()];
  if (!spec) {
    throw new ValidationError(
      "Unsupported file type. Allowed formats: JPG, PNG, WebP, MP4, MOV, WebM.",
    );
  }

  if (input.buffer.byteLength === 0) {
    throw new ValidationError("Uploaded file is empty.");
  }

  if (input.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new ValidationError("File exceeds the 50 MB upload limit.");
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const safeFileName = `${randomUUID()}.${spec.ext}`;
  const destinationPath = path.join(uploadsDir, safeFileName);
  await writeFile(destinationPath, input.buffer);

  return {
    url: `/uploads/${safeFileName}`,
    fileName: input.originalName || safeFileName,
    mediaType: spec.mediaType,
    sizeBytes: input.buffer.byteLength,
  };
}
