import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { FeedCard } from "@sankofa/contracts";
import { useSession } from "../../../app/session";
import { resolveMediaUrl } from "../../../services/api/media-url";
import { sankofaTheme as t } from "../../../theme/tokens";
import { useThemedStyles, type Palette } from "../../../theme/theme";

type CardImage = NonNullable<FeedCard["image"]>;

/**
 * A card's licensed photo with its credit. With Data saver on, the photo waits
 * for a tap so it never uses data the learner didn't choose to spend. A photo
 * that fails to load is simply left out; the card still reads on its own.
 */
export function CardPhoto(props: { image: CardImage; dark: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const { state } = useSession();
  const dataSaver = state.status === "signedIn" && state.me.profile.settings.dataSaver;
  const [show, setShow] = useState(!dataSaver);
  const [failed, setFailed] = useState(false);
  const uri = resolveMediaUrl(props.image.url);

  if (!uri || failed) return null;

  if (!show) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Show photo: ${props.image.alt}`}
        onPress={() => setShow(true)}
        style={({ pressed }) => [
          styles.frame,
          styles.placeholder,
          props.dark && styles.placeholderDark,
          pressed && { opacity: 0.8 },
        ]}
      >
        <Text style={[styles.placeholderText, props.dark && styles.onNavy]}>Show photo</Text>
        <Text style={[styles.credit, props.dark && styles.onNavyMuted]}>Data saver is on</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.wrap}>
      <Image
        source={{ uri }}
        style={styles.frame}
        resizeMode="cover"
        accessible
        accessibilityRole="image"
        accessibilityLabel={props.image.alt}
        onError={() => setFailed(true)}
      />
      <Text style={[styles.credit, props.dark && styles.onNavyMuted]}>
        Photo: {props.image.credit}
      </Text>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: { marginBottom: t.spacing.md },
    frame: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: t.radius.card,
      backgroundColor: c.rule,
    },
    placeholder: {
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      marginBottom: t.spacing.md,
      borderWidth: 1,
      borderColor: c.rule,
      backgroundColor: c.surface,
    },
    placeholderDark: { backgroundColor: t.colors.navyRaised, borderColor: t.colors.navyRaised },
    placeholderText: { fontFamily: t.fonts.title, fontSize: 16, color: c.text },
    credit: { fontFamily: t.fonts.body, fontSize: 12, color: c.textMuted, marginTop: 6 },
    onNavy: { color: t.colors.white },
    onNavyMuted: { color: t.colors.mutedOnNavy },
  });
