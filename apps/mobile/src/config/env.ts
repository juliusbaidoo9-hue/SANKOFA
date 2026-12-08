/**
 * Public runtime environment configuration for the mobile app.
 * Never store secrets here; EXPO_PUBLIC_* values are embedded in client bundles.
 */
export const mobileEnv = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:3000/api/v1",
  firebase: {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? "",
  },
} as const;

export const isFirebaseConfigured = (): boolean =>
  Boolean(mobileEnv.firebase.apiKey && mobileEnv.firebase.projectId && mobileEnv.firebase.appId);
