import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SLOGAN, sankofaTheme as t } from "../../theme/tokens";

/** Step 1: Sankofa mark on navy (~1.5s). Swap the wordmark for the logo asset when it lands. */
export function SplashScreen() {
  return (
    <View style={styles.root} accessibilityLabel={`Sankofa. ${SLOGAN}`}>
      <Text style={styles.mark}>Sankofa</Text>
      <Text style={styles.slogan}>{SLOGAN}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: t.colors.navy,
    alignItems: "center",
    justifyContent: "center",
    padding: t.spacing.lg,
  },
  mark: { color: t.colors.offWhite, fontSize: 40, fontWeight: "700", letterSpacing: 0.5 },
  slogan: {
    color: t.colors.coral,
    fontSize: 16,
    fontWeight: "600",
    marginTop: t.spacing.sm,
    textAlign: "center",
  },
});
