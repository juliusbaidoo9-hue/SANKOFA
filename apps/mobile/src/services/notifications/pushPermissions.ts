import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

export type PushPermissionState = "granted" | "denied" | "undetermined" | "unsupported";

export async function getPushPermissionState(): Promise<PushPermissionState> {
  if (Platform.OS === "web") {
    if (typeof Notification === "undefined") return "unsupported";
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return "undetermined";
  }

  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === "granted") return "granted";
    if (status === "denied") return "denied";
    return "undetermined";
  } catch {
    return "unsupported";
  }
}

export async function requestPushPermission(): Promise<PushPermissionState> {
  if (Platform.OS === "web") {
    if (typeof Notification === "undefined") return "unsupported";
    try {
      const result = await Notification.requestPermission();
      if (result === "granted") return "granted";
      if (result === "denied") return "denied";
      return "undetermined";
    } catch {
      return "denied";
    }
  }

  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("sankofa-default", {
        name: "Sankofa Reminders",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const { status } = await Notifications.requestPermissionsAsync();
    if (status === "granted") return "granted";
    if (status === "denied") return "denied";
    return "undetermined";
  } catch {
    return "unsupported";
  }
}
