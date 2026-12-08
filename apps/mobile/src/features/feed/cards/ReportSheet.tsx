import React, { useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import type { ReportReason } from "@sankofa/contracts";
import { Choice, ErrorText, Field, PrimaryButton } from "../../../components/ui";
import { sankofaApi } from "../../../services/api/sankofa";
import { sankofaTheme as t } from "../../../theme/tokens";
import { useThemedStyles, type Palette } from "../../../theme/theme";
import { buildReport, REPORT_MESSAGE_MAX, REPORT_REASONS } from "./report";

/** "Report a mistake": pick a reason, add a note if useful, send to the editors. */
export function ReportSheet(props: {
  cardId: string;
  cardTitle: string;
  visible: boolean;
  onClose: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = buildReport(reason, message);

  function close() {
    props.onClose();
    // Reset after the sheet has gone, so it opens fresh next time.
    setTimeout(() => {
      setReason(null);
      setMessage("");
      setSent(false);
      setError(null);
    }, 300);
  }

  async function send() {
    if (!request) return;
    setSending(true);
    setError(null);
    try {
      await sankofaApi.reportCard(props.cardId, request);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send that. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {sent ? (
            <>
              <Text style={styles.title} accessibilityRole="header">
                Thank you
              </Text>
              <Text style={styles.body}>
                Our editors will check this card and fix it if something is wrong.
              </Text>
              <PrimaryButton label="Done" onPress={close} />
            </>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.title} accessibilityRole="header">
                Report a mistake
              </Text>
              <Text style={styles.body} numberOfLines={2}>
                {props.cardTitle}
              </Text>
              {REPORT_REASONS.map((r) => (
                <Choice
                  key={r.value}
                  label={r.label}
                  selected={reason === r.value}
                  onPress={() => setReason(r.value)}
                />
              ))}
              <Field
                label={reason === "OTHER" ? "What's wrong?" : "Anything to add? (optional)"}
                value={message}
                onChangeText={setMessage}
                maxLength={REPORT_MESSAGE_MAX}
                multiline
              />
              <ErrorText message={error} />
              <PrimaryButton
                label="Send"
                disabled={!request}
                loading={sending}
                onPress={() => void send()}
              />
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={close}
                style={{ marginTop: t.spacing.sm }}
              />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(11, 31, 58, 0.7)",
    },
    sheet: {
      backgroundColor: c.bg,
      borderTopLeftRadius: t.radius.card,
      borderTopRightRadius: t.radius.card,
      padding: t.spacing.lg,
      maxHeight: "90%",
    },
    title: {
      fontFamily: t.fonts.title,
      fontSize: t.typography.h2,
      color: c.text,
      marginBottom: t.spacing.xs,
    },
    body: {
      fontFamily: t.fonts.body,
      fontSize: 15,
      color: c.textMuted,
      marginBottom: t.spacing.md,
    },
  });
