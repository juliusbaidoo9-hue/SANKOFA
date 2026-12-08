/**
 * Storage adapter port.
 * Isolates domain modules from the underlying object/media storage provider
 * (e.g. Cloudflare R2, S3, or Supabase Storage) until the media provider is finalised.
 */
export interface MediaUploadRequest {
  key: string;
  contentType: string;
  body: Uint8Array;
}

export interface MediaStoragePort {
  putObject(request: MediaUploadRequest): Promise<{ url: string }>;
  deleteObject(key: string): Promise<void>;
}
