import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DAILY_GOAL_OPTIONS, type UpdateProfileRequest, type World } from "@sankofa/contracts";
import { Choice, ErrorText, Field, PrimaryButton, ToggleRow } from "../../components/ui";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { deviceTimeZone } from "../format";
import { formatTime, REMINDER_TIMES, WORLDS } from "../onboarding/options";

/**
 * Me > Settings: everything chosen in onboarding stays editable here, plus
 * notification toggles, data saver, analytics consent and account deletion.
 * Each change saves immediately (optimistic, reverted on failure).
 */
export function SettingsScreen(props: { onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const me = useMe();
  const { setMe, signOut } = useSession();
  const p = me.profile;
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deletedBy, setDeletedBy] = useState<string | null>(null);

  async function save(input: UpdateProfileRequest) {
    setSaving(true);
    setError(null);
    const previous = me;
    // Optimistic update so toggles feel instant on slow networks.
    setMe({
      ...me,
      profile: {
        ...p,
        ...("worlds" in input && input.worlds ? { worlds: input.worlds } : {}),
        ...("dailyGoalMinutes" in input && input.dailyGoalMinutes
          ? { dailyGoalMinutes: input.dailyGoalMinutes }
          : {}),
        ...("reminderTime" in input && input.reminderTime
          ? { reminderTime: input.reminderTime }
          : {}),
        settings: { ...p.settings, ...pickSettings(input) },
      },
    });
    try {
      setMe(await sankofaApi.updateProfile(input));
    } catch (e) {
      setMe(previous);
      setError(e instanceof Error ? e.message : "Couldn't save that change.");
    } finally {
      setSaving(false);
    }
  }

  function toggleWorld(world: World) {
    const next = p.worlds.includes(world)
      ? p.worlds.filter((w) => w !== world)
      : [...p.worlds, world];
    if (next.length === 0) {
      setError("Keep at least one world.");
      return;
    }
    void save({ worlds: next });
  }

  async function deleteAccount() {
    setDeleting(true);
    setError(null);
    try {
      const result = await sankofaApi.requestAccountDeletion();
      setDeletedBy(new Date(result.deleteBy).toLocaleDateString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't request deletion. Try again.");
    } finally {
      setDeleting(false);
    }
  }

  if (deletedBy) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.content}>
          <Text style={styles.title}>Your account is being deleted</Text>
          <Text style={styles.body}>
            You've been signed out on every device. Your personal data will be deleted by{" "}
            {deletedBy}. Thank you for learning with Sankofa.
          </Text>
          <PrimaryButton
            label="Close"
            onPress={() => void signOut().catch(() => undefined)}
            style={styles.gap}
          />
        </View>
      </SafeAreaView>
    );
  }

  const s = p.settings;
  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={props.onClose} style={styles.back}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.headerTitle} accessibilityRole="header">
          Settings
        </Text>
        <View style={styles.back}>{saving ? <Text style={styles.small}>Saving…</Text> : null}</View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <ErrorText message={error} />

        <Text style={styles.section}>My worlds</Text>
        {WORLDS.map((w) => (
          <Choice
            key={w.value}
            label={w.label}
            selected={p.worlds.includes(w.value)}
            onPress={() => toggleWorld(w.value)}
          />
        ))}

        <Text style={styles.section}>Daily goal</Text>
        <View style={styles.row}>
          {DAILY_GOAL_OPTIONS.map((m) => (
            <View key={m} style={{ flex: 1 }}>
              <Choice
                label={`${m} min`}
                selected={p.dailyGoalMinutes === m}
                onPress={() => void save({ dailyGoalMinutes: m })}
              />
            </View>
          ))}
        </View>

        <Text style={styles.section}>Notifications</Text>
        <ToggleRow
          label="Daily reminder"
          note={p.reminderTime ? `Every day at ${formatTime(p.reminderTime)}` : undefined}
          value={s.dailyReminderEnabled}
          onChange={(v) => void save({ dailyReminderEnabled: v })}
        />
        {s.dailyReminderEnabled && (
          <View style={styles.times}>
            {REMINDER_TIMES.map((time) => (
              <Pressable
                key={time}
                accessibilityRole="button"
                accessibilityState={{ selected: p.reminderTime === time }}
                onPress={() => void save({ reminderTime: time, timeZone: deviceTimeZone() })}
                style={[styles.time, p.reminderTime === time && styles.timeOn]}
              >
                <Text
                  style={[styles.timeText, p.reminderTime === time && { color: t.colors.white }]}
                >
                  {formatTime(time)}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        <ToggleRow
          label="Streak at risk"
          note="A nudge at 8 PM if you haven't met today's goal."
          value={s.streakReminderEnabled}
          onChange={(v) => void save({ streakReminderEnabled: v })}
        />

        <Text style={styles.section}>Appearance</Text>
        <ToggleRow
          label="Dark mode"
          note="Easier on the eyes at night."
          value={s.darkMode}
          onChange={(v) => void save({ darkMode: v })}
        />

        <Text style={styles.section}>Data and privacy</Text>
        <ToggleRow
          label="Data saver"
          note="Loads lighter images and turns off video autoplay as those arrive."
          value={s.dataSaver}
          onChange={(v) => void save({ dataSaver: v })}
        />
        <ToggleRow
          label="Help improve Sankofa"
          note="Share anonymous usage data. Off until you turn it on."
          value={s.analyticsConsent}
          onChange={(v) => void save({ analyticsConsent: v })}
        />

        <Text style={styles.section}>Delete account</Text>
        <Text style={styles.body}>
          This signs you out everywhere and permanently deletes your profile, progress, XP and saved
          cards within 30 days. It can't be undone. Type DELETE to confirm.
        </Text>
        <Field
          label="Type DELETE"
          value={confirmDelete}
          onChangeText={setConfirmDelete}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <PrimaryButton
          label="Delete my account"
          variant="ghost"
          loading={deleting}
          disabled={confirmDelete !== "DELETE"}
          onPress={() => void deleteAccount()}
          style={styles.danger}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function pickSettings(input: UpdateProfileRequest) {
  const out: Partial<ReturnType<typeof useMe>["profile"]["settings"]> = {};
  if (input.dailyReminderEnabled !== undefined)
    out.dailyReminderEnabled = input.dailyReminderEnabled;
  if (input.streakReminderEnabled !== undefined)
    out.streakReminderEnabled = input.streakReminderEnabled;
  if (input.dataSaver !== undefined) out.dataSaver = input.dataSaver;
  if (input.darkMode !== undefined) out.darkMode = input.darkMode;
  if (input.analyticsConsent !== undefined) out.analyticsConsent = input.analyticsConsent;
  return out;
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: t.spacing.md,
      minHeight: 52,
    },
    back: { minWidth: 64, minHeight: 44, justifyContent: "center" },
    backText: { fontFamily: t.fonts.label, color: c.text, fontSize: 16 },
    headerTitle: { fontFamily: t.fonts.title, fontSize: 18, color: c.text },
    content: { padding: t.spacing.lg, paddingBottom: t.spacing.xl },
    section: {
      fontFamily: t.fonts.title,
      fontSize: 18,
      color: c.text,
      marginTop: t.spacing.lg,
      marginBottom: t.spacing.xs,
    },
    row: { flexDirection: "row", gap: t.spacing.xs },
    times: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: t.spacing.xs,
      paddingVertical: t.spacing.sm,
    },
    time: {
      minHeight: 44,
      paddingHorizontal: t.spacing.sm,
      borderRadius: 22,
      borderWidth: 1.5,
      borderColor: c.text,
      justifyContent: "center",
    },
    timeOn: { backgroundColor: c.inverse },
    timeText: { fontFamily: t.fonts.label, fontSize: 14, color: c.text },
    body: {
      fontFamily: t.fonts.body,
      fontSize: 15,
      color: c.text,
      lineHeight: 22,
      marginBottom: t.spacing.sm,
    },
    small: { fontFamily: t.fonts.body, fontSize: 13, color: c.textMuted },
    title: {
      fontFamily: t.fonts.headline,
      fontSize: t.typography.h1,
      color: c.text,
      marginBottom: t.spacing.sm,
    },
    gap: { marginTop: t.spacing.lg },
    danger: { borderColor: t.colors.wrongFill },
  });
