import * as SecureStore from "expo-secure-store";

/**
 * Firebase Auth persistence backed by the platform keystore (Android Keystore /
 * iOS Keychain) instead of plain AsyncStorage, per docs/engineering/security.md.
 * SecureStore keys only allow [A-Za-z0-9._-], so Firebase keys are mapped.
 */
export function toSecureStoreKey(key: string): string {
  return `sankofa.${key.replace(/[^A-Za-z0-9._-]/g, "_")}`;
}

export const secureAuthStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(toSecureStoreKey(key)),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(toSecureStoreKey(key), value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(toSecureStoreKey(key)),
};
