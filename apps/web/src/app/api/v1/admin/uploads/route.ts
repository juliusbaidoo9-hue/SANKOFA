import { NextResponse } from "next/server";
import { saveUploadedMedia } from "@/infrastructure/storage/media-storage";
import { verifyAdminSession } from "@/modules/authentication/auth.service";
import { extractBearerToken } from "@/modules/authentication/bearer-token";
import { ValidationError } from "@/shared/errors/app-error";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request.headers.get("authorization"));
    await verifyAdminSession(token);

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new ValidationError("No file provided in multipart upload.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const saved = await saveUploadedMedia({
      buffer: Buffer.from(arrayBuffer),
      originalName: file.name,
      mimeType: file.type,
    });

    return NextResponse.json({ data: saved }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
