import "server-only";
import sharp from "sharp";
import { STORED_IMAGE_MAX_WIDTH } from "@sankofa/contracts";
import { ValidationError } from "@/shared/errors/app-error";

export interface ProcessedImage {
  body: Uint8Array;
  width: number;
  height: number;
  mimeType: "image/webp";
}

const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
/** Refuse decompression bombs before decoding. */
const MAX_INPUT_PIXELS = 40_000_000;

/**
 * Checks what the file really is (by content, not name), then stores a WebP no
 * wider than STORED_IMAGE_MAX_WIDTH. Metadata such as EXIF and GPS is dropped.
 */
export async function processImage(input: Uint8Array): Promise<ProcessedImage> {
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw new ValidationError("That file isn't an image we can read.");
  }
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new ValidationError("Upload a JPEG, PNG or WebP photo.");
  }
  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // respect camera orientation before metadata is removed
      .resize({ width: STORED_IMAGE_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer({ resolveWithObject: true });
    return {
      body: new Uint8Array(data),
      width: info.width,
      height: info.height,
      mimeType: "image/webp",
    };
  } catch {
    throw new ValidationError("That image is too large or damaged. Try a smaller photo.");
  }
}

/** Profile photos are stored as a square WebP of this size. */
export const AVATAR_SIZE = 512;

/**
 * Profile photo: same content checks as processImage, then a centred square
 * crop at AVATAR_SIZE. Metadata such as EXIF and GPS is dropped.
 */
export async function processAvatar(input: Uint8Array): Promise<ProcessedImage> {
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw new ValidationError("That file isn't an image we can read.");
  }
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new ValidationError("Upload a JPEG, PNG or WebP photo.");
  }
  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: AVATAR_SIZE, height: AVATAR_SIZE, fit: "cover", position: "attention" })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    return {
      body: new Uint8Array(data),
      width: info.width,
      height: info.height,
      mimeType: "image/webp",
    };
  } catch {
    throw new ValidationError("That image is too large or damaged. Try a smaller photo.");
  }
}
