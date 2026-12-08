import React, { useRef, useState } from "react";
import { Modal, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { PrimaryButton } from "../../components/ui";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { MilestoneCard, type CardHandle } from "./MilestoneCard";
import { milestoneShareText, type Milestone } from "./milestone";
import { shareViewAsImage } from "./share-image";

/** Celebrates a milestone and lets the learner share it as an image. */
export function ShareMilestoneSheet(props: { milestone: Milestone | null; onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const cardRef = useRef<CardHandle>(null);
  const [busy, setBusy] = useState(false);
  const m = props.milestone;
  const size = Math.min(width - t.spacing.lg * 2, 360);

  async function share() {
    if (!m) return;
    setBusy(true);
    try {
      await shareViewAsImage(cardRef, milestoneShareText(m));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      visible={Boolean(m)}
      transparent
      animationType="fade"
      onRequestClose={props.onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        {m ? (
          <View style={styles.sheet}>
            <Text style={styles.title} accessibilityRole="header">
              {m.kind === "PROGRESS" ? "Share your progress" : "Well done!"}
            </Text>
            <MilestoneCard ref={cardRef} milestone={m} size={size} />
            <PrimaryButton
              label="Share"
              onPress={() => void share()}
              loading={busy}
              style={styles.button}
            />
            <PrimaryButton label="Not now" variant="ghost" onPress={props.onClose} />
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(11, 31, 58, 0.85)",
      justifyContent: "center",
      alignItems: "center",
      padding: t.spacing.lg,
    },
    sheet: {
      backgroundColor: c.bg,
      borderRadius: t.radius.card,
      padding: t.spacing.md,
      alignItems: "center",
      gap: t.spacing.sm,
    },
    title: { fontFamily: t.fonts.title, fontSize: t.typography.h2, color: c.text },
    button: { alignSelf: "stretch" },
  });
