import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  getPushPermissionState,
  requestPushPermission,
  type PushPermissionState,
} from "../../services/notifications/pushPermissions";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

export interface AppSettings {
  dailyGoal: string;
  reminderTime: string;
  dataSaver: boolean;
  analyticsConsent: boolean;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  dailyGoal: "10 mins / day",
  reminderTime: "8:00 PM",
  dataSaver: true,
  analyticsConsent: true,
};

const GOAL_OPTIONS = ["5 mins / day", "10 mins / day", "15 mins / day", "30 mins / day"] as const;
const REMINDER_OPTIONS = ["7:00 AM", "8:00 AM", "12:00 PM", "7:00 PM", "8:00 PM", "Off"] as const;
const WORLD_OPTIONS = ["Business", "Finance"] as const;

type PickerKind = "none" | "goal" | "reminder" | "worlds" | "delete-confirm";

interface SettingsScreenProps {
  settings: AppSettings;
  worlds: string[];
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateWorlds: (worlds: string[]) => void;
  onClose: () => void;
  onEditProfile: () => void;
  onOpenNotifications?: () => void;
  onReplayOnboarding?: () => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => void;
}

export function SettingsScreen({
  settings,
  worlds,
  onUpdateSettings,
  onUpdateWorlds,
  onClose,
  onEditProfile,
  onOpenNotifications,
  onReplayOnboarding,
  onSignOut,
  onDeleteAccount,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const { mode, palette, toggleMode } = useAppTheme();
  const [picker, setPicker] = useState<PickerKind>("none");
  const [pushState, setPushState] = useState<PushPermissionState>("undetermined");

  useEffect(() => {
    let active = true;
    void getPushPermissionState().then((s) => {
      if (active) setPushState(s);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleRequestPush() {
    const next = await requestPushPermission();
    setPushState(next);
  }

  function handleSelectReminder(time: string) {
    onUpdateSettings({ ...settings, reminderTime: time });
    setPicker("none");
    if (time !== "Off" && pushState !== "granted") {
      void handleRequestPush();
    }
  }

  function handleToggleWorld(world: string) {
    if (worlds.includes(world)) {
      if (worlds.length > 1) {
        onUpdateWorlds(worlds.filter((w) => w !== world));
      }
    } else {
      onUpdateWorlds([...worlds, world]);
    }
  }

  const pushLabel =
    pushState === "granted"
      ? "Allowed"
      : pushState === "denied"
        ? "Blocked"
        : pushState === "unsupported"
          ? "Web"
          : "Enable";

  const renderRow = (
    icon: keyof typeof Ionicons.glyphMap,
    label: string,
    rightValue?: string,
    danger?: boolean,
    onPress?: () => void,
  ) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && onPress && { opacity: 0.7 }]}
    >
      <Ionicons
        name={icon}
        size={20}
        color={danger ? palette.danger : palette.textMuted}
      />
      <Text
        style={[
          styles.rowLabel,
          { color: danger ? palette.danger : palette.textPrimary },
        ]}
      >
        {label}
      </Text>
      {rightValue ? (
        <Text style={[styles.rowValue, { color: palette.textMuted }]}>{rightValue}</Text>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
    </Pressable>
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onClose}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: palette.textPrimary }]}>Settings</Text>

        <Text style={[styles.groupLabel, { color: palette.textMuted }]}>LEARNING</Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {renderRow("flag-outline", "Daily goal", settings.dailyGoal, false, () =>
            setPicker("goal"),
          )}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          {renderRow("time-outline", "Reminder time", settings.reminderTime, false, () =>
            setPicker("reminder"),
          )}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          {renderRow("globe-outline", "My worlds", worlds.join(", "), false, () =>
            setPicker("worlds"),
          )}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          <View style={styles.row}>
            <Ionicons name="cellular-outline" size={20} color={palette.textMuted} />
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Data saver</Text>
            <Switch
              value={settings.dataSaver}
              onValueChange={(val) => onUpdateSettings({ ...settings, dataSaver: val })}
              trackColor={{ false: palette.border, true: palette.mint }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={[styles.groupLabel, { color: palette.textMuted }]}>ACCOUNT</Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {renderRow("person-outline", "Edit profile", undefined, false, onEditProfile)}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          {renderRow(
            "notifications-outline",
            "Push permissions",
            pushLabel,
            false,
            () => void handleRequestPush(),
          )}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          {renderRow(
            "mail-unread-outline",
            "Activity inbox",
            undefined,
            false,
            onOpenNotifications,
          )}
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          <View style={styles.row}>
            <Ionicons
              name={mode === "dark" ? "moon-outline" : "sunny-outline"}
              size={20}
              color={palette.textMuted}
            />
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Dark mode</Text>
            <Text style={[styles.rowValue, { color: palette.textMuted }]}>
              {mode === "dark" ? "Dark" : "Light"}
            </Text>
            <Switch
              value={mode === "dark"}
              onValueChange={toggleMode}
              trackColor={{ false: palette.border, true: palette.mint }}
              thumbColor="#FFFFFF"
            />
          </View>
          {onReplayOnboarding && (
            <>
              <View style={[styles.hairline, { backgroundColor: palette.border }]} />
              {renderRow(
                "sparkles-outline",
                "Replay onboarding",
                undefined,
                false,
                onReplayOnboarding,
              )}
            </>
          )}
        </View>

        <Text style={[styles.groupLabel, { color: palette.textMuted }]}>PRIVACY</Text>
        <View
          style={[
            styles.groupCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.row}>
            <Ionicons name="analytics-outline" size={20} color={palette.textMuted} />
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>Analytics consent</Text>
            <Switch
              value={settings.analyticsConsent}
              onValueChange={(val) => onUpdateSettings({ ...settings, analyticsConsent: val })}
              trackColor={{ false: palette.border, true: palette.mint }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={[styles.hairline, { backgroundColor: palette.border }]} />
          {onSignOut && (
            <>
              {renderRow("log-out-outline", "Sign out", undefined, false, onSignOut)}
              <View style={[styles.hairline, { backgroundColor: palette.border }]} />
            </>
          )}
          {renderRow("trash-outline", "Delete account", undefined, true, () =>
            setPicker("delete-confirm"),
          )}
        </View>
      </ScrollView>

      {/* Clean Selector Modal for Daily Goal / Reminder Time / My Worlds / Delete Confirm */}
      <Modal
        visible={picker !== "none"}
        transparent
        animationType="fade"
        onRequestClose={() => setPicker("none")}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPicker("none")}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.modalCard, { backgroundColor: palette.surface }]}
          >
            {picker === "goal" && (
              <>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>Daily goal</Text>
                {GOAL_OPTIONS.map((opt) => {
                  const active = opt === settings.dailyGoal;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => {
                        onUpdateSettings({ ...settings, dailyGoal: opt });
                        setPicker("none");
                      }}
                      style={[
                        styles.optionRow,
                        active && { backgroundColor: palette.surfaceAlt },
                      ]}
                    >
                      <Text style={[styles.optionLabel, { color: palette.textPrimary }]}>
                        {opt}
                      </Text>
                      {active && <Ionicons name="checkmark" size={18} color={palette.coral} />}
                    </Pressable>
                  );
                })}
              </>
            )}

            {picker === "reminder" && (
              <>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                  Reminder time
                </Text>
                {REMINDER_OPTIONS.map((opt) => {
                  const active = opt === settings.reminderTime;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => handleSelectReminder(opt)}
                      style={[
                        styles.optionRow,
                        active && { backgroundColor: palette.surfaceAlt },
                      ]}
                    >
                      <Text style={[styles.optionLabel, { color: palette.textPrimary }]}>
                        {opt}
                      </Text>
                      {active && <Ionicons name="checkmark" size={18} color={palette.coral} />}
                    </Pressable>
                  );
                })}
              </>
            )}

            {picker === "worlds" && (
              <>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>My worlds</Text>
                {WORLD_OPTIONS.map((world) => {
                  const selected = worlds.includes(world);
                  return (
                    <Pressable
                      key={world}
                      onPress={() => handleToggleWorld(world)}
                      style={[
                        styles.optionRow,
                        selected && { backgroundColor: palette.surfaceAlt },
                      ]}
                    >
                      <Text style={[styles.optionLabel, { color: palette.textPrimary }]}>
                        {world}
                      </Text>
                      <Ionicons
                        name={selected ? "checkbox" : "square-outline"}
                        size={20}
                        color={selected ? palette.coral : palette.textMuted}
                      />
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => setPicker("none")}
                  style={[styles.doneBtn, { backgroundColor: palette.ctaBg }]}
                >
                  <Text style={[styles.doneBtnText, { color: palette.ctaText }]}>Done</Text>
                </Pressable>
              </>
            )}

            {picker === "delete-confirm" && (
              <>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                  Delete account?
                </Text>
                <Text style={[styles.confirmCopy, { color: palette.textMuted }]}>
                  This clears your local profile, drafts, and saved progress on this device.
                </Text>
                <View style={styles.confirmRow}>
                  <Pressable
                    onPress={() => setPicker("none")}
                    style={[styles.confirmBtn, { backgroundColor: palette.surfaceAlt }]}
                  >
                    <Text style={[styles.doneBtnText, { color: palette.textPrimary }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setPicker("none");
                      onDeleteAccount?.();
                    }}
                    style={[styles.confirmBtn, { backgroundColor: palette.danger }]}
                  >
                    <Text style={[styles.doneBtnText, { color: "#FFFFFF" }]}>Delete</Text>
                  </Pressable>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingBottom: 48,
  },
  pageTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 28,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 22,
  },
  groupLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.7,
    marginBottom: 8,
    marginLeft: 4,
  },
  groupCard: {
    borderRadius: sankofaTheme.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 24,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    minHeight: 52,
    gap: 12,
  },
  rowLabel: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
  },
  rowValue: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 46,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 16,
    padding: 18,
    gap: 8,
  },
  modalTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 4,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
  },
  optionLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
  },
  doneBtn: {
    marginTop: 8,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  doneBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "600",
  },
  confirmCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  confirmRow: {
    flexDirection: "row",
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
});
