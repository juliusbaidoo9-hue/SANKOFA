import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { TextButton } from "../../components/ui";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { toAvatarUpload } from "./profile-photo";

/**
 * Settings > About you: optional profile photo. Picks from the library with a
 * square crop (no camera permission needed), uploads it, and can remove it.
 */
export function ProfilePhotoRow(props: { onError: (message: string | null) => void }) {
  const styles = useThemedStyles(makeStyles);
  const me = useMe();
  const { setMe } = useSession();
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const hasPhoto = Boolean(me.profile.avatarUrl);

  async function choose() {
    props.onError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      exif: false,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    const checked = toAvatarUpload(asset);
    if (!checked.ok) {
      props.onError(checked.message);
      return;
    }
    setBusy("upload");
    try {
      setMe(await sankofaApi.uploadAvatar(checked.upload));
    } catch (e) {
      props.onError(e instanceof Error ? e.message : "Couldn't upload that photo. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    props.onError(null);
    setBusy("remove");
    try {
      setMe(await sankofaApi.removeAvatar());
    } catch (e) {
      props.onError(e instanceof Error ? e.message : "Couldn't remove the photo. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={styles.row}>
      <ProfileAvatar avatarUrl={me.profile.avatarUrl} firstName={me.profile.firstName} size={64} />
      <View style={styles.actions}>
        <Text style={styles.label}>Profile photo</Text>
        {busy ? (
          <Text style={styles.status} accessibilityLiveRegion="polite">
            {busy === "upload" ? "Uploading…" : "Removing…"}
          </Text>
        ) : (
          <View style={styles.buttons}>
            <TextButton
              label={hasPhoto ? "Change photo" : "Add photo"}
              onPress={() => void choose()}
            />
            {hasPhoto ? (
              <TextButton
                label="Remove"
                accessibilityLabel="Remove profile photo"
                onPress={() => void remove()}
              />
            ) : null}
          </View>
        )}
        {!hasPhoto && !busy ? <Text style={styles.status}>Optional</Text> : null}
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.spacing.md,
      marginBottom: t.spacing.md,
    },
    actions: { flex: 1 },
    label: { fontFamily: t.fonts.label, color: c.text, fontSize: t.typography.body },
    buttons: { flexDirection: "row", gap: t.spacing.lg },
    status: { fontFamily: t.fonts.body, color: c.textMuted, fontSize: t.typography.caption },
  });
