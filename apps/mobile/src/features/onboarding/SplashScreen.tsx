import React from "react";
import { StyleSheet, View } from "react-native";
import { StackedLogo } from "../../components/brand";
import { sankofaTheme as t } from "../../theme/tokens";

/** Step 1: stacked logo on navy (~1.5s), per Brand Guide v1.3. */
export function SplashScreen() {
  return (
    <View style={styles.root}>
      <StackedLogo />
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
});
