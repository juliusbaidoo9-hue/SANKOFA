/**
 * Public runtime environment configuration for the mobile app.
 * Never store secrets here; EXPO_PUBLIC_* values are embedded in client bundles.
 */
export const mobileEnv = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:3000/api/v1",
} as const;
