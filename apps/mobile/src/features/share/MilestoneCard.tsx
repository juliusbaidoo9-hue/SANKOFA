import React, { type ComponentRef, type Ref } from "react";
import { StyleSheet, Text, View } from "react-native";
import { LogoMark, Slogan } from "../../components/brand";
import { sankofaTheme as t } from "../../theme/tokens";
import type { Milestone } from "./milestone";

const KICKER: Record<Milestone["kind"], string> = {
  LEVEL_UP: "LEVEL UP",
  STREAK: "STREAK MILESTONE",
  PROGRESS: "MY PROGRESS",
};

/**
 * Square, navy share card. Everything sits on navy so the brand Coral and Mint
 * keep 4.5:1. `collapsable={false}` keeps the view real on Android so it can be
 * captured as an image.
 */
export type CardHandle = ComponentRef<typeof View>;

export function MilestoneCard(props: {
  milestone: Milestone;
  size: number;
  ref?: Ref<CardHandle>;
}) {
  const { milestone, size, ref } = props;
  const scale = size / 340;
  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.card, { width: size, height: size, padding: 24 * scale }]}
      accessible
      accessibilityLabel={`${milestone.headline}. ${milestone.detail}`}
    >
      <View style={styles.top}>
        <LogoMark size={36 * scale} />
        <Text style={[styles.brand, { fontSize: 22 * scale }]}>Sankofa</Text>
      </View>

      <View style={styles.middle}>
        <Text style={[styles.kicker, { fontSize: 12 * scale }]}>{KICKER[milestone.kind]}</Text>
        <Text style={[styles.stat, { fontSize: 52 * scale, lineHeight: 60 * scale }]}>
          {milestone.stat}
        </Text>
        <Text style={[styles.statLabel, { fontSize: 15 * scale }]}>{milestone.statLabel}</Text>
        <Text style={[styles.headline, { fontSize: 18 * scale, marginTop: 12 * scale }]}>
          {milestone.headline}
        </Text>
      </View>

      <Slogan size={scale > 1.1 ? "lg" : "md"} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: t.colors.navy,
    borderRadius: t.radius.card,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  top: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { fontFamily: t.fonts.logo, color: t.colors.white },
  middle: { alignItems: "center" },
  kicker: { fontFamily: t.fonts.label, color: t.colors.mint, letterSpacing: 3 },
  stat: { fontFamily: t.fonts.headline, color: t.colors.coral, marginTop: 4 },
  statLabel: { fontFamily: t.fonts.label, color: t.colors.mutedOnNavy },
  headline: { fontFamily: t.fonts.title, color: t.colors.white, textAlign: "center" },
});
