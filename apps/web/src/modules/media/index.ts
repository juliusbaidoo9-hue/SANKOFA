/**
 * Media module boundary.
 * Owns the CMS photo library: upload (checked, resized, stored as WebP),
 * listing and deleting unused photos. Storage and image processing are injected.
 */
export { deleteMedia, listMedia, toMediaAsset, uploadMedia, type MediaDeps } from "./media.service";
