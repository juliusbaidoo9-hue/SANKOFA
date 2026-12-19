import AsyncStorage from "@react-native-async-storage/async-storage";

export const STORAGE_KEYS = {
  themeMode: "sankofa:theme_mode",
  authUser: "sankofa:auth_user",
  onboardingDone: "sankofa:onboarding_done",
  settings: "sankofa:settings",
  drafts: "sankofa:drafts",
  pendingPosts: "sankofa:pending_posts",
  userPosts: "sankofa:user_posts",
  profile: "sankofa:profile",
  xpEarned: "sankofa:xp_earned",
  likedIds: "sankofa:liked_ids",
  savedIds: "sankofa:saved_ids",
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
