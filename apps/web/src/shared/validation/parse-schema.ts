import type { z } from "zod";
import { ValidationError } from "@/shared/errors/app-error";

/**
 * Validates unknown input against a Zod schema and throws a typed ValidationError on failure.
 */
export function parseSchema<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError("Request validation failed.", parsed.error.flatten());
  }
  return parsed.data;
}
