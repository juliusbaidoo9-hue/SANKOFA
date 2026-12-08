/**
 * Storage adapter port.
 * Isolates domain modules from the media storage provider. Adapters:
 * Supabase Storage (staging/production) and local disk (development).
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
