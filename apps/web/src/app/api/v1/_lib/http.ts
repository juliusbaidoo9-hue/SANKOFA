import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { authenticateRequest, type AuthenticatedActor } from "@/modules/authentication";
import { ConfigurationError, UnauthorizedError, ValidationError } from "@/shared/errors/app-error";
import { toErrorResponse } from "@/shared/errors/http-error-mapper";
import { parseSchema } from "@/shared/validation/parse-schema";

/**
 * Thin HTTP helpers shared by /api/v1 route handlers. No business rules live here:
 * they authenticate, parse, call one service, and shape the JSON envelope.
 */

export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json(meta ? { data, meta } : { data }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function readJson(request: NextRequest): Promise<unknown> {
  const text = await request.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

export function parseParam<T extends z.ZodTypeAny>(schema: T, value: unknown): z.infer<T> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ValidationError("Invalid path parameter.");
  return parsed.data;
}

export { parseSchema };

/** Wraps a handler that needs a signed-in learner. */
export function withAuth<C>(
  handler: (request: NextRequest, actor: AuthenticatedActor, context: C) => Promise<Response>,
) {
  return async (request: NextRequest, context: C): Promise<Response> => {
    try {
      const actor = await authenticateRequest(request.headers.get("authorization"));
      return await handler(request, actor, context);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

/** Wraps a public handler with the same safe error mapping. */
export function withPublic<C>(handler: (request: NextRequest, context: C) => Promise<Response>) {
  return async (request: NextRequest, context: C): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

function secretMatches(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checks `Authorization: Bearer <secret>` for internal job endpoints, in constant time. */
export function assertInternalSecret(request: NextRequest, envName: string): void {
  const secret = process.env[envName];
  if (!secret) throw new ConfigurationError(`${envName} is not set.`);
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!secretMatches(token, secret)) throw new UnauthorizedError("Not allowed.");
}
