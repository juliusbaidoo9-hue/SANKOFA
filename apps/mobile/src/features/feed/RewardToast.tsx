import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { sankofaTheme as t } from "../../theme/tokens";

/** Brief, calm celebration line shown after XP, goal, streak or level changes. */
export function RewardToast(props: { message: string | null; onHide: () => void }) {
  const { message, onHide } = props;
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHide, 2600);
    return () => clearTimeout(timer);
  }, [message, onHide]);

  if (!message) return null;
  return (
    <View style={styles.toast} accessibilityLiveRegion="polite" pointerEvents="none">
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    top: 64,
    alignSelf: "center",
    backgroundColor: t.colors.mint,
    borderRadius: 24,
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.xs,
    maxWidth: "90%",
  },
  text: { fontFamily: t.fonts.title, color: "#0B2A1E", fontSize: 15, textAlign: "center" },
});
