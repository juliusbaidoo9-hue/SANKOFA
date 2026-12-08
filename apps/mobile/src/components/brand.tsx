import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { SLOGAN, SLOGAN_LINE_1, SLOGAN_LINE_2, sankofaTheme as t } from "../theme/tokens";

import MARK from "../../assets/logo-mark.png";

/**
 * Brand Guide v1.3 lockups. These sit on navy, where Coral (6.1:1) and Mint
 * (6.4:1) meet the contrast rule. Line 1 is always Coral, line 2 always Mint in
 * capitals with wide letter spacing; keep the full stops in "Learn it. Build it."
 */
export function Slogan(props: { size?: "md" | "lg"; align?: "center" | "left" }) {
  const lg = props.size === "lg";
  const align = props.align ?? "center";
  return (
    <View accessible accessibilityLabel={SLOGAN}>
      <Text style={[styles.line1, { fontSize: lg ? 20 : 16, textAlign: align }]}>
        {SLOGAN_LINE_1}
      </Text>
      <Text style={[styles.line2, { fontSize: lg ? 13 : 11, textAlign: align }]}>
        {SLOGAN_LINE_2}
      </Text>
    </View>
  );
}

/** Icon only. Never below 24px (brand minimum). */
export function LogoMark(props: { size: number }) {
  const size = Math.max(24, props.size);
  return (
    <Image
      source={MARK}
      style={{ width: size, height: size }}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

/** Stacked logo for square spaces such as the splash screen. */
export function StackedLogo() {
  return (
    <View style={styles.stacked} accessible accessibilityLabel={`Sankofa. ${SLOGAN}`}>
      <LogoMark size={112} />
      <Text style={styles.nameLg}>Sankofa</Text>
      <Slogan size="lg" />
    </View>
  );
}

/** Compact horizontal lockup for headers: icon + name (no slogan below 120px). */
export function HeaderLogo() {
  return (
    <View style={styles.header} accessible accessibilityRole="header" accessibilityLabel="Sankofa">
      <LogoMark size={28} />
      <Text style={styles.nameSm}>Sankofa</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stacked: { alignItems: "center", gap: t.spacing.sm },
  nameLg: {
    fontFamily: t.fonts.logo,
    fontSize: 44,
    color: t.colors.white,
    marginTop: t.spacing.xs,
  },
  header: { flexDirection: "row", alignItems: "center", gap: t.spacing.xs },
  nameSm: { fontFamily: t.fonts.logo, fontSize: 22, color: t.colors.white },
  line1: { fontFamily: t.fonts.title, color: t.colors.coral },
  line2: { fontFamily: t.fonts.label, color: t.colors.mint, letterSpacing: 3, marginTop: 4 },
});
