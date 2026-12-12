import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DAILY_GOAL_OPTIONS, type UpdateProfileRequest, type World } from "@sankofa/contracts";
import {
  Chip,
  ChipRow,
  Choice,
  ErrorText,
  Field,
  PrimaryButton,
  ToggleRow,
} from "../../components/ui";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { deviceTimeZone } from "../format";
import { ProfilePhotoRow } from "./ProfilePhotoRow";
import {
  formatTime,
  INDUSTRIES,
  REMINDER_TIMES,
  STAGES,
  TEAM_SIZES,
  WORLDS,
} from "../onboarding/options";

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
  const [firstName, setFirstName] = useState(p.firstName ?? "");
  const [country, setCountry] = useState(p.country ?? "");
  const [city, setCity] = useState(p.city ?? "");
  const aboutChanged =
    firstName.trim() !== (p.firstName ?? "") ||
    country.trim() !== (p.country ?? "") ||
    city.trim() !== (p.city ?? "");
  const aboutValid =
    Boolean(firstName.trim()) && country.trim().length >= 2 && Boolean(city.trim());

  async function save(input: UpdateProfileRequest) {
    setSaving(true);
    setError(null);
    const previous = me;
    // Optimistic update so toggles feel instant on slow networks.
    setMe({
      ...me,
      profile: {
        ...p,
        ...profileFields(input),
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

        <Text style={styles.section}>About you</Text>
        <ProfilePhotoRow onError={setError} />
        <Field
          label="First name"
          value={firstName}
          onChangeText={setFirstName}
          autoComplete="given-name"
          maxLength={60}
        />
        <Field
          label="Country"
          value={country}
          onChangeText={setCountry}
          autoComplete="country"
          maxLength={60}
        />
        <Field label="City or town" value={city} onChangeText={setCity} maxLength={80} />
        {aboutChanged ? (
          <PrimaryButton
            label="Save"
            disabled={!aboutValid}
            loading={saving}
            onPress={() =>
              void save({ firstName: firstName.trim(), country: country.trim(), city: city.trim() })
            }
          />
        ) : null}

        <Text style={styles.section}>My business</Text>
        <Text style={styles.label}>Industry</Text>
        <ChipRow label="Industry">
          {INDUSTRIES.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              selected={p.industry === o.value}
              onPress={() => void save({ industry: o.value })}
            />
          ))}
        </ChipRow>
        <Text style={styles.label}>Stage</Text>
        <ChipRow label="Stage">
          {STAGES.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              selected={p.businessStage === o.value}
              onPress={() => void save({ businessStage: o.value })}
            />
          ))}
        </ChipRow>
        <Text style={styles.label}>Team size</Text>
        <ChipRow label="Team size">
          {TEAM_SIZES.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              selected={p.teamSize === o.value}
              onPress={() => void save({ teamSize: o.value })}
            />
          ))}
        </ChipRow>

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
          note="Card photos load only when you tap them."
          value={s.dataSaver}
          onChange={(v) => void save({ dataSaver: v })}
        />
        <ToggleRow
          label="Help improve Sankofa"
          note="Share anonymous usage data. Off until you turn it on."
          value={s.analyticsConsent}
          onChange={(v) => void save({ analyticsConsent: v })}
        />

        <Text style={styles.section}>Account</Text>
        <PrimaryButton
          label="Sign out"
          variant="ghost"
          onPress={() => void signOut().catch(() => undefined)}
          style={styles.signOut}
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

type Profile = ReturnType<typeof useMe>["profile"];

/** Profile fields (not toggles) from an update, for the optimistic copy. */
function profileFields(input: UpdateProfileRequest): Partial<Profile> {
  const keys = [
    "firstName",
    "country",
    "city",
    "worlds",
    "industry",
    "businessStage",
    "teamSize",
    "dailyGoalMinutes",
    "reminderTime",
  ] as const;
  const out: Partial<Record<(typeof keys)[number], unknown>> = {};
  for (const k of keys) if (input[k] !== undefined) out[k] = input[k];
  return out as Partial<Profile>;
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
    label: {
      fontFamily: t.fonts.label,
      fontSize: 14,
      color: c.textMuted,
      marginTop: t.spacing.sm,
      marginBottom: 6,
    },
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
    signOut: { marginTop: t.spacing.sm },
    danger: { borderColor: t.colors.wrongFill },
  });
