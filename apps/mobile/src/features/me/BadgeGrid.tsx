import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Badge } from "@sankofa/contracts";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";

/**
 * Badges on Me: earned ones in Mint with a tick, the rest muted with progress
 * (e.g. "3/10") so the next goal is always visible.
 */
export function BadgeGrid(props: { badges: Badge[] }) {
  const styles = useThemedStyles(makeStyles);
  const earned = props.badges.filter((b) => b.earned).length;
  return (
    <View>
      <Text style={styles.summary}>
        {earned} of {props.badges.length} earned
      </Text>
      <View style={styles.grid}>
        {props.badges.map((b) => (
          <View
            key={b.id}
            style={styles.item}
            accessible
            accessibilityLabel={`${b.name}. ${b.description} ${
              b.earned ? "Earned." : `${b.current} of ${b.target}.`
            }`}
          >
            <View style={[styles.medal, b.earned ? styles.medalEarned : styles.medalLocked]}>
              <Text style={[styles.medalText, b.earned && styles.medalTextEarned]}>
                {b.earned ? "✓" : `${b.current}/${b.target}`}
              </Text>
            </View>
            <Text style={[styles.name, !b.earned && styles.locked]} numberOfLines={2}>
              {b.name}
            </Text>
            <Text style={styles.description} numberOfLines={3}>
              {b.description}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    summary: { fontFamily: t.fonts.body, fontSize: 13, color: c.textMuted, marginBottom: 8 },
    grid: { flexDirection: "row", flexWrap: "wrap", rowGap: t.spacing.md },
    item: { width: "33.33%", alignItems: "center", paddingHorizontal: 4 },
    medal: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    // Navy tick on Mint is 6.4:1.
    medalEarned: { backgroundColor: t.colors.mint },
    medalLocked: { backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.rule },
    medalText: { fontFamily: t.fonts.title, fontSize: 14, color: c.textMuted },
    medalTextEarned: { fontSize: 24, color: t.colors.navy },
    name: { fontFamily: t.fonts.title, fontSize: 13, color: c.text, textAlign: "center" },
    locked: { color: c.textMuted },
    description: {
      fontFamily: t.fonts.body,
      fontSize: 11,
      lineHeight: 15,
      color: c.textMuted,
      textAlign: "center",
      marginTop: 2,
    },
  });
