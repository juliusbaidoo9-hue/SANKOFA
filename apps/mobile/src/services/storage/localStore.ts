import AsyncStorage from "@react-native-async-storage/async-storage";

export const STORAGE_KEYS = {
  themeMode: "sankofa_v2:theme_mode",
  authUser: "sankofa_v2:auth_user",
  onboardingDone: "sankofa_v2:onboarding_done",
  settings: "sankofa_v2:settings",
  drafts: "sankofa_v2:drafts",
  pendingPosts: "sankofa_v2:pending_posts",
  profile: "sankofa_v2:profile",
  xpEarned: "sankofa_v2:xp_earned",
  likedIds: "sankofa_v2:liked_ids",
  savedIds: "sankofa_v2:saved_ids",
} as const;

export async function loadJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function saveJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors on restricted environments
  }
}
