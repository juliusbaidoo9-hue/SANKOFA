import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { Me } from "@sankofa/contracts";
import { planReminders } from "./reminder-plan";

/**
 * Local notification scheduling (no server push needed for the MVP reminders).
 * Call `syncReminders(me)` whenever the learner, their settings or today's goal change.
 */

const CHANNEL_ID = "reminders";
const OUR_IDS = ["daily", "streak-risk"] as const;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Daily reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

/** Asks once (Android 13+ / iOS). Returns whether reminders can be shown. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let lastKey = "";

export async function syncReminders(me: Me, now: Date = new Date()): Promise<void> {
  if (Platform.OS === "web") return;
  const s = me.profile.settings;
  const plan = planReminders({
    dailyReminderEnabled: s.dailyReminderEnabled,
    streakReminderEnabled: s.streakReminderEnabled,
    reminderTime: me.profile.reminderTime,
    goalMetToday: me.gamification.today.goalMet,
    currentStreak: me.gamification.currentStreak,
    now,
  });

  // Skip work when nothing relevant changed (this runs after every reward).
  const key = JSON.stringify(plan.map((p) => (p.kind === "date" ? [p.id, p.date.getTime()] : p)));
  if (key === lastKey) return;

  try {
    await Promise.all(OUR_IDS.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
    if (plan.length === 0) {
      lastKey = key;
      return;
    }
    if (!(await ensureNotificationPermission())) return;
    await ensureChannel();

    for (const item of plan) {
      await Notifications.scheduleNotificationAsync({
        identifier: item.id,
        content: { title: item.title, body: item.body },
        trigger:
          item.kind === "daily"
            ? {
                type: Notifications.SchedulableTriggerInputTypes.DAILY,
                hour: item.hour,
                minute: item.minute,
                channelId: CHANNEL_ID,
              }
            : {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: item.date,
                channelId: CHANNEL_ID,
              },
      });
    }
    lastKey = key;
  } catch {
    // Reminders are best-effort; never break the app over them.
  }
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === "web") return;
  lastKey = "";
  await Promise.all(OUR_IDS.map((id) => Notifications.cancelScheduledNotificationAsync(id))).catch(
    () => undefined,
  );
}
