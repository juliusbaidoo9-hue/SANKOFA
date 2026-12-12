import { MAX_AVATAR_UPLOAD_BYTES } from "@sankofa/contracts";

/** The parts of an expo-image-picker asset we need (kept narrow for tests). */
export interface PickedPhoto {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
}

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Turns a picked photo into an upload, or explains why it can't be sent.
 * The server checks the real content again; this only saves a wasted upload.
 */
export function toAvatarUpload(
  photo: PickedPhoto,
):
  | { ok: true; upload: { uri: string; mimeType: string; name: string } }
  | { ok: false; message: string } {
  if (photo.fileSize && photo.fileSize > MAX_AVATAR_UPLOAD_BYTES) {
    return { ok: false, message: "That photo is over 5 MB. Pick a smaller one." };
  }
  const ext = (photo.fileName ?? photo.uri).split("?")[0]!.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = photo.mimeType ?? TYPES[ext] ?? "image/jpeg";
  if (!Object.values(TYPES).includes(mimeType)) {
    return { ok: false, message: "Use a JPEG, PNG or WebP photo." };
  }
  const name = photo.fileName ?? `profile.${mimeType.split("/")[1]}`;
  return { ok: true, upload: { uri: photo.uri, mimeType, name } };
}
