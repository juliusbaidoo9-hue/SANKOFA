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

/** Small, low-noise UI primitives shared by every screen. */

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "coral" | "navy" | "ghost";
  style?: ViewStyle;
}) {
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
        variant === "navy" && { backgroundColor: t.colors.navy },
        variant === "ghost" && styles.ghost,
        inactive && styles.disabled,
        pressed && !inactive && styles.pressed,
        props.style,
      ]}
    >
      {props.loading ? (
        <ActivityIndicator color={variant === "navy" ? t.colors.white : t.colors.navy} />
      ) : (
        <Text style={[styles.buttonText, variant === "navy" && { color: t.colors.white }]}>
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
  const { label, style, ...rest } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={t.colors.mutedText}
        style={[styles.input, style]}
        accessibilityLabel={label}
        {...rest}
      />
    </View>
  );
}

export function ProgressBar(props: { value: number; color?: string; track?: string }) {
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
        trackColor={{ true: t.colors.successGreen, false: "#C9C9C4" }}
        thumbColor={t.colors.white}
      />
    </View>
  );
}

export function ErrorText(props: { message: string | null }) {
  if (!props.message) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error}>
      {props.message}
    </Text>
  );
}

const styles = StyleSheet.create({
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
    borderColor: t.colors.navy,
  },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  // Navy on coral is 5.9:1; white on coral would only be 2.7:1.
  buttonText: { fontFamily: t.fonts.title, color: t.colors.navy, fontSize: 16 },
  choice: {
    minHeight: 48,
    borderRadius: t.radius.button,
    borderWidth: 1.5,
    borderColor: t.colors.navy,
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.sm,
    justifyContent: "center",
    marginBottom: t.spacing.xs,
    backgroundColor: t.colors.white,
  },
  choiceSelected: { backgroundColor: t.colors.navy },
  choiceCorrect: { backgroundColor: t.colors.successGreen, borderColor: t.colors.successGreen },
  choiceWrong: { backgroundColor: t.colors.wrongFill, borderColor: t.colors.wrongFill },
  choiceText: { fontFamily: t.fonts.label, fontSize: 16, color: t.colors.navy },
  field: { marginBottom: t.spacing.md },
  label: { fontFamily: t.fonts.label, fontSize: 14, color: t.colors.charcoal, marginBottom: 6 },
  input: {
    fontFamily: t.fonts.body,
    minHeight: 48,
    borderRadius: t.radius.button,
    borderWidth: 1,
    borderColor: "#C9C9C4",
    backgroundColor: t.colors.white,
    paddingHorizontal: t.spacing.md,
    fontSize: 16,
    color: t.colors.charcoal,
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.rule,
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
  toggleLabel: { fontFamily: t.fonts.label, fontSize: 16, color: t.colors.charcoal },
  toggleNote: {
    fontFamily: t.fonts.body,
    fontSize: 13,
    color: t.colors.mutedText,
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
