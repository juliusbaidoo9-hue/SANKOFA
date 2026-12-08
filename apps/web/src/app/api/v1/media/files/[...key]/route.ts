import { NextResponse } from "next/server";
import { isLocalMediaStorage, localDiskStorage } from "@/infrastructure/storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Context = { params: Promise<{ key: string[] }> };

/**
 * GET /api/v1/media/files/{key} — serves photos saved by the local-disk adapter.
 * Development only: with MEDIA_STORAGE=supabase, photos are served by Supabase and this returns 404.
 */
export async function GET(_request: Request, { params }: Context) {
  if (!isLocalMediaStorage()) return new NextResponse(null, { status: 404 });
  const key = (await params).key.join("/");
  const body = await localDiskStorage.readObject(key);
  if (!body) return new NextResponse(null, { status: 404 });
  return new NextResponse(Buffer.from(body), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
