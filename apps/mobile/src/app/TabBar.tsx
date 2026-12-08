import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sankofaTheme as t } from "../theme/tokens";
import { useThemedStyles, type Palette } from "../theme/theme";

export type Tab = "home" | "me";

const TABS: { key: Tab; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "me", label: "Me" },
];

/** MVP tabs only. Series, Learn and Forum arrive in Phase 2. */
export function TabBar(props: { active: Tab; onChange: (tab: Tab) => void }) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, t.spacing.xs) }]}>
      {TABS.map((tab) => {
        const active = tab.key === props.active;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => props.onChange(tab.key)}
            style={styles.tab}
          >
            <Text style={[styles.label, active && styles.active]}>{tab.label}</Text>
            <View style={[styles.dot, active && { backgroundColor: t.colors.coral }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: "row",
      backgroundColor: c.chrome,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: "#2E3A57",
      paddingTop: t.spacing.xs,
    },
    tab: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center" },
    label: { fontFamily: t.fonts.label, color: t.colors.mutedOnNavy, fontSize: 15 },
    active: { color: t.colors.white },
    dot: { width: 5, height: 5, borderRadius: 3, marginTop: 4, backgroundColor: "transparent" },
  });
