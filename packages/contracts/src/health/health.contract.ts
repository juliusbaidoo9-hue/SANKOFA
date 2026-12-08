import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";

export const HealthStatusSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.literal("sankofa-api"),
  version: z.literal("v1"),
  timestamp: z.string().datetime(),
  checks: z.object({
    database: z.enum(["connected", "unconfigured", "unreachable"]),
  }),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;

export const HealthResponseSchema = createApiSuccessSchema(HealthStatusSchema);

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
