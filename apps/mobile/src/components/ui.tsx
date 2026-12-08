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
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const c = usePalette();
  const styles = useThemedStyles(makeStyles);
  const { label, style, ...rest } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={c.textMuted}
        style={[styles.input, style]}
        accessibilityLabel={label}
        {...rest}
      />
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
          false: c.scheme === "dark" ? "#3A5480" : "#C9C9C4",
        }}
        thumbColor={t.colors.white}
      />
    </View>
  );
}

export function ErrorText(props: { message: string | null }) {
  const styles = useThemedStyles(makeStyles);
  if (!props.message) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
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
    field: { marginBottom: t.spacing.md },
    label: { fontFamily: t.fonts.label, fontSize: 14, color: c.text, marginBottom: 6 },
    input: {
      fontFamily: t.fonts.body,
      minHeight: 48,
      borderRadius: t.radius.button,
      borderWidth: 1,
      borderColor: c.scheme === "dark" ? "#3A5480" : "#C9C9C4",
      backgroundColor: c.surface,
      paddingHorizontal: t.spacing.md,
      fontSize: 16,
      color: c.text,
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
      borderBottomColor: "#C9C9C4",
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
      color: t.colors.wrongFill,
      fontSize: 14,
      marginTop: t.spacing.xs,
    },
  });
