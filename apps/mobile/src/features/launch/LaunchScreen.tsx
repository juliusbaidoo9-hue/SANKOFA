import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { HealthStatus } from "@sankofa/contracts";
import { mobileEnv } from "../../config/env";
import { fetchApiHealth } from "../../services/api/health";
import { sankofaTheme } from "../../theme/tokens";

type CheckState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; health: HealthStatus }
  | { kind: "error"; message: string };

export function LaunchScreen() {
  const [state, setState] = useState<CheckState>({ kind: "idle" });

  async function handleCheckHealth() {
    setState({ kind: "loading" });
    try {
      const health = await fetchApiHealth();
      setState({ kind: "success", health });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to reach Sankofa API.";
      setState({ kind: "error", message });
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Text style={styles.wordmark}>Sankofa</Text>
        <Text style={styles.tagline}>AN MBA IN YOUR POCKET</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.eyebrow}>FOUNDATION</Text>
        <Text style={styles.heading}>Scroll smarter.{"\n"}Build your business.</Text>
        <Text style={styles.copy}>
          Mobile engineering foundation is initialised (React Native · Android-first). Use the
          connectivity check below to verify your local or staging /api/v1 backend.
        </Text>

        <View style={styles.statusBox}>
          <Text style={styles.metaLabel}>API Endpoint</Text>
          <Text style={styles.metaValue}>{mobileEnv.apiBaseUrl}/health</Text>

          {state.kind === "loading" && (
            <View style={styles.statusRow}>
              <ActivityIndicator color={sankofaTheme.colors.navy} size="small" />
              <Text style={styles.statusText}>Checking backend...</Text>
            </View>
          )}

          {state.kind === "success" && (
            <View style={styles.statusRow}>
              <View style={[styles.dot, { backgroundColor: sankofaTheme.colors.mint }]} />
              <Text style={styles.statusText}>
                API {state.health.status} · DB {state.health.checks.database}
              </Text>
            </View>
          )}

          {state.kind === "error" && (
            <View style={styles.statusRow}>
              <View style={[styles.dot, { backgroundColor: sankofaTheme.colors.errorRed }]} />
              <Text style={[styles.statusText, { color: sankofaTheme.colors.errorRed }]}>
                {state.message}
              </Text>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={handleCheckHealth}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>Check API Health</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: sankofaTheme.colors.navy,
  },
  header: {
    paddingHorizontal: sankofaTheme.spacing.lg,
    paddingVertical: sankofaTheme.spacing.lg,
    backgroundColor: sankofaTheme.colors.navy,
  },
  wordmark: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: sankofaTheme.typography.h1,
    fontWeight: "700",
    color: sankofaTheme.colors.offWhite,
    letterSpacing: 0.3,
  },
  tagline: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    marginTop: 4,
    fontSize: sankofaTheme.typography.caption,
    letterSpacing: 1.2,
    color: sankofaTheme.colors.coral,
    fontWeight: "600",
  },
  body: {
    flex: 1,
    backgroundColor: sankofaTheme.colors.offWhite,
    paddingHorizontal: sankofaTheme.spacing.lg,
    paddingTop: sankofaTheme.spacing.xl,
  },
  eyebrow: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: sankofaTheme.typography.caption,
    letterSpacing: 1.2,
    color: sankofaTheme.colors.coral,
    fontWeight: "600",
    marginBottom: sankofaTheme.spacing.xs,
  },
  heading: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: sankofaTheme.typography.h1,
    lineHeight: 36,
    fontWeight: "700",
    color: sankofaTheme.colors.navy,
    marginBottom: sankofaTheme.spacing.md,
  },
  copy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: sankofaTheme.typography.body,
    lineHeight: 22,
    color: sankofaTheme.colors.charcoal,
    marginBottom: sankofaTheme.spacing.lg,
  },
  statusBox: {
    backgroundColor: sankofaTheme.colors.lightGrey,
    borderRadius: sankofaTheme.radius.card,
    padding: sankofaTheme.spacing.md,
    marginBottom: sankofaTheme.spacing.lg,
  },
  metaLabel: {
    fontSize: sankofaTheme.typography.caption,
    color: "#525252",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  metaValue: {
    marginTop: 4,
    fontSize: 13,
    color: sankofaTheme.colors.navy,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: sankofaTheme.spacing.sm,
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    fontSize: 14,
    color: sankofaTheme.colors.charcoal,
    flexShrink: 1,
  },
  button: {
    minHeight: 48,
    backgroundColor: sankofaTheme.colors.coral,
    borderRadius: sankofaTheme.radius.button,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: sankofaTheme.spacing.lg,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});
