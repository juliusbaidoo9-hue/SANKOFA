import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { resolveMediaUrl } from "../services/api/media-url";
import { sankofaTheme as t } from "../theme/tokens";
import { usePalette } from "../theme/theme";

/**
 * The learner's profile photo, or the first letter of their name on navy when
 * there is no photo (or it fails to load). Decorative: the name sits beside it.
 */
export function ProfileAvatar(props: {
  avatarUrl: string | null;
  firstName: string | null;
  size?: number;
}) {
  const c = usePalette();
  const size = props.size ?? 72;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const uri = props.avatarUrl ? resolveMediaUrl(props.avatarUrl) : null;
  const frame = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View
      style={[styles.frame, frame, { backgroundColor: c.inverse }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {uri && failedUrl !== uri ? (
        <Image source={{ uri }} style={frame} onError={() => setFailedUrl(uri)} />
      ) : (
        <Text style={[styles.initial, { fontSize: Math.round(size * 0.42) }]}>
          {(props.firstName ?? "S").slice(0, 1).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  initial: { fontFamily: t.fonts.headline, color: t.colors.white },
});
