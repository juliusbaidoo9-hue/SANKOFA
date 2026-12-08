import { NextResponse } from "next/server";
import type { ApiErrorResponse } from "@sankofa/contracts";
import { AppError } from "./app-error";

/**
 * Maps any thrown error into a safe, predictable JSON HTTP response.
 * Internal errors, stack traces, and Prisma/SQL details are never exposed to clients.
 */
export function toErrorResponse(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.statusCode >= 500 ? "An internal server error occurred." : error.message,
          ...(error.statusCode < 500 && error.details !== undefined
            ? { details: error.details }
            : {}),
        },
      },
      { status: error.statusCode },
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An internal server error occurred.",
      },
    },
    { status: 500 },
  );
}
