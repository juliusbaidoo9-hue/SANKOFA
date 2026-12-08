import { HealthResponseSchema, type HealthStatus } from "@sankofa/contracts";
import { mobileEnv } from "../../config/env";

export async function fetchApiHealth(
  baseUrl: string = mobileEnv.apiBaseUrl,
  fetchImpl: typeof fetch = fetch,
): Promise<HealthStatus> {
  const normalizedBase = baseUrl.replace(/\/+$/, "");
  const response = await fetchImpl(`${normalizedBase}/health`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}.`);
  }

  const json: unknown = await response.json();
  const parsed = HealthResponseSchema.parse(json);
  return parsed.data;
}
