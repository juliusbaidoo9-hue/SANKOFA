import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Switch,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { sankofaTheme as t } from "../theme/tokens";
import { usePalette, useThemedStyles, type Palette } from "../theme/theme";

/** Small, low-noise UI primitives shared by every screen. */

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "coral" | "navy" | "ghost";
  style?: ViewStyle;
}) {
  const styles = useThemedStyles(makeStyles);
  const c = usePalette();
  const variant = props.variant ?? "coral";
  const inactive = props.disabled || props.loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(inactive), busy: Boolean(props.loading) }}
      disabled={inactive}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.button,
        variant === "navy" && { backgroundColor: c.inverse },
        variant === "ghost" && styles.ghost,
        inactive && styles.disabled,
        pressed && !inactive && styles.pressed,
        props.style,
      ]}
    >
      {props.loading ? (
        <ActivityIndicator
          color={variant === "navy" ? t.colors.white : variant === "ghost" ? c.text : t.colors.navy}
        />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === "navy" && { color: t.colors.white },
            variant === "ghost" && styles.ghostText,
          ]}
        >
          {props.label}
        </Text>
      )}
    </Pressable>
  );
}

export function Choice(props: {
  label: string;
  /** Optional second line under the label. */
  note?: string;
  selected: boolean;
  onPress: () => void;
  tone?: "default" | "correct" | "wrong";
  disabled?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const tone = props.tone ?? "default";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.selected, disabled: Boolean(props.disabled) }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.choice,
        props.selected && styles.choiceSelected,
        tone === "correct" && styles.choiceCorrect,
        tone === "wrong" && styles.choiceWrong,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.choiceText,
          (props.selected || tone !== "default") && { color: t.colors.white },
        ]}
      >
        {props.label}
      </Text>
      {props.note ? (
        <Text
          style={[
            styles.choiceNote,
            (props.selected || tone !== "default") && { color: t.colors.mutedOnNavy },
          ]}
        >
          {props.note}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Compact pill for short single-choice answers; lay several out with `ChipRow`. */
export function Chip(props: { label: string; selected: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={({ pressed }) => [
        styles.chip,
        props.selected && styles.choiceSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.chipText, props.selected && { color: t.colors.white }]}>
        {props.label}
      </Text>
    </Pressable>
  );
}

export function ChipRow(props: { children: React.ReactNode; label?: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.chipRow} accessibilityRole="radiogroup" accessibilityLabel={props.label}>
      {props.children}
    </View>
  );
}

/** Text button for headers (Back, Skip, Settings). Keeps the 44pt tap target. */
export function TextButton(props: {
  label: string;
  onPress: () => void;
  color?: string;
  align?: "left" | "right" | "center";
  accessibilityLabel?: string;
}) {
  const styles = useThemedStyles(makeStyles);
  const align = props.align ?? "left";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.textButton,
        {
          alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center",
        },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Text style={[styles.textButtonText, props.color ? { color: props.color } : null]}>
        {props.label}
      </Text>
    </Pressable>
  );
}

/** Labelled text input. Password fields (`secureTextEntry`) get a Show/Hide toggle. */
export function Field(props: TextInputProps & { label: string }) {
  const c = usePalette();
  const styles = useThemedStyles(makeStyles);
  const { label, style, secureTextEntry, ...rest } = props;
  const [hidden, setHidden] = React.useState(true);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          placeholderTextColor={c.textMuted}
          style={[styles.input, secureTextEntry ? styles.inputWithToggle : null, style]}
          accessibilityLabel={label}
          secureTextEntry={secureTextEntry ? hidden : false}
          {...rest}
        />
        {secureTextEntry ? (
          <View style={styles.inputToggle}>
            <TextButton
              label={hidden ? "Show" : "Hide"}
              accessibilityLabel={
                hidden ? `Show ${label.toLowerCase()}` : `Hide ${label.toLowerCase()}`
              }
              onPress={() => setHidden((h) => !h)}
              align="right"
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ProgressBar(props: { value: number; color?: string; track?: string }) {
  const styles = useThemedStyles(makeStyles);
  const pct = Math.max(0, Math.min(1, props.value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.track, props.track ? { backgroundColor: props.track } : null]}
    >
      <View
        style={[styles.fill, { width: `${pct}%`, backgroundColor: props.color ?? t.colors.mint }]}
      />
    </View>
  );
}

export function ToggleRow(props: {
  label: string;
  note?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const c = usePalette();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{props.label}</Text>
        {props.note ? <Text style={styles.toggleNote}>{props.note}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={props.label}
        value={props.value}
        onValueChange={props.onChange}
        disabled={props.disabled}
        trackColor={{
          true: t.colors.successGreen,
          false: c.border,
        }}
        thumbColor={t.colors.white}
      />
    </View>
  );
}

/** `onDark` for navy surfaces, where the dark red would fail contrast; Coral passes there. */
export function ErrorText(props: { message: string | null; onDark?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  if (!props.message) return null;
  return (
    <Text accessibilityRole="alert" style={[styles.error, props.onDark && styles.errorOnDark]}>
      {props.message}
    </Text>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    button: {
      minHeight: 52,
      borderRadius: t.radius.button,
      backgroundColor: t.colors.coral,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: t.spacing.lg,
    },
    ghost: {
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: c.text,
    },
    disabled: { opacity: 0.45 },
    pressed: { opacity: 0.85 },
    // Navy on coral is 5.9:1; white on coral would only be 2.7:1.
    buttonText: { fontFamily: t.fonts.title, color: t.colors.navy, fontSize: 16 },
    ghostText: { color: c.text },
    choice: {
      minHeight: 48,
      borderRadius: t.radius.button,
      borderWidth: 1.5,
      borderColor: c.text,
      paddingHorizontal: t.spacing.md,
      paddingVertical: t.spacing.sm,
      justifyContent: "center",
      marginBottom: t.spacing.xs,
      backgroundColor: c.surface,
    },
    choiceSelected: { backgroundColor: c.inverse },
    choiceCorrect: { backgroundColor: t.colors.successGreen, borderColor: t.colors.successGreen },
    choiceWrong: { backgroundColor: t.colors.wrongFill, borderColor: t.colors.wrongFill },
    choiceText: { fontFamily: t.fonts.label, fontSize: 16, color: c.text },
    choiceNote: { fontFamily: t.fonts.body, fontSize: 14, color: c.textMuted, marginTop: 2 },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: t.spacing.xs },
    chip: {
      minHeight: 44,
      borderRadius: 22,
      borderWidth: 1.5,
      borderColor: c.text,
      paddingHorizontal: t.spacing.md,
      justifyContent: "center",
      backgroundColor: c.surface,
    },
    chipText: { fontFamily: t.fonts.label, fontSize: 15, color: c.text },
    textButton: { minHeight: 44, minWidth: 44, justifyContent: "center" },
    textButtonText: { fontFamily: t.fonts.label, fontSize: 16, color: c.text },
    field: { marginBottom: t.spacing.md },
    label: { fontFamily: t.fonts.label, fontSize: 14, color: c.text, marginBottom: 6 },
    input: {
      fontFamily: t.fonts.body,
      minHeight: 48,
      borderRadius: t.radius.button,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      paddingHorizontal: t.spacing.md,
      fontSize: 16,
      color: c.text,
    },
    inputWithToggle: { paddingRight: 72 },
    inputToggle: {
      position: "absolute",
      right: t.spacing.md,
      top: 0,
      bottom: 0,
      justifyContent: "center",
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: c.rule,
      overflow: "hidden",
    },
    fill: { height: 8, borderRadius: 4 },
    toggleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.spacing.sm,
      minHeight: 56,
      paddingVertical: t.spacing.xs,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    toggleLabel: { fontFamily: t.fonts.label, fontSize: 16, color: c.text },
    toggleNote: {
      fontFamily: t.fonts.body,
      fontSize: 13,
      color: c.textMuted,
      marginTop: 2,
      lineHeight: 18,
    },
    error: {
      fontFamily: t.fonts.body,
      color: c.scheme === "dark" ? t.colors.coral : t.colors.wrongFill,
      fontSize: 14,
      marginTop: t.spacing.xs,
    },
    errorOnDark: { color: t.colors.coral },
  });
