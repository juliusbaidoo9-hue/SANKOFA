import React from "react";
import {
  Image,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatCount, MOCK_PROFILE } from "../../data/mockFeed";
import { sankofaTheme } from "../../theme/tokens";

interface ActionRailProps {
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  liked: boolean;
  saved: boolean;
  variant?: "dark" | "light";
  shareTitle: string;
  creatorAvatar?: ImageSourcePropType;
  onPressCreator?: () => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onPressComments?: () => void;
}

export function ActionRail({
  likes,
  comments,
  saves,
  shares,
  liked,
  saved,
  variant = "dark",
  shareTitle,
  creatorAvatar = MOCK_PROFILE.avatar,
  onPressCreator,
  onToggleLike,
  onToggleSave,
  onPressComments,
}: ActionRailProps) {
  const isLight = variant === "light";
  const iconColor = isLight ? sankofaTheme.colors.deepNavy : sankofaTheme.colors.pureWhite;
  const labelColor = isLight ? sankofaTheme.colors.mutedCharcoal : sankofaTheme.colors.pureWhite;

  async function handleShare() {
    try {
      await Share.share({
        message: `${shareTitle} — Learn it on Sankofa (An MBA in your pocket).`,
      });
    } catch {
      // User dismissed share sheet
    }
  }

  return (
    <View style={styles.rail}>
      {onPressCreator && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View creator profile"
          onPress={onPressCreator}
          style={styles.avatarBtn}
        >
          <Image
            source={creatorAvatar}
            style={[
              styles.avatarImg,
              {
                borderColor: isLight
                  ? sankofaTheme.colors.deepNavy
                  : sankofaTheme.colors.pureWhite,
              },
            ]}
          />
          <View style={styles.avatarPlus}>
            <Ionicons name="add" size={11} color="#FFFFFF" />
          </View>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Like"
        onPress={onToggleLike}
        hitSlop={6}
        style={styles.actionButton}
      >
        <Ionicons
          name="heart"
          size={32}
          color={liked ? sankofaTheme.colors.coralAccent : iconColor}
        />
        <Text style={[styles.count, { color: labelColor }]}>
          {formatCount(likes + (liked ? 1 : 0))}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Discussion"
        onPress={onPressComments}
        hitSlop={6}
        style={styles.actionButton}
      >
        <Ionicons name="chatbubble-ellipses" size={29} color={iconColor} />
        <Text style={[styles.count, { color: labelColor }]}>{formatCount(comments)}</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save"
        onPress={onToggleSave}
        hitSlop={6}
        style={styles.actionButton}
      >
        <Ionicons
          name="bookmark"
          size={29}
          color={saved ? sankofaTheme.colors.mintAccent : iconColor}
        />
        <Text style={[styles.count, { color: labelColor }]}>
          {formatCount(saves + (saved ? 1 : 0))}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Share"
        onPress={handleShare}
        hitSlop={6}
        style={styles.actionButton}
      >
        <Ionicons name="arrow-redo" size={29} color={iconColor} />
        <Text style={[styles.count, { color: labelColor }]}>{formatCount(shares)}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    alignItems: "center",
    gap: 22,
  },
  avatarBtn: {
    width: 48,
    height: 48,
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1.5,
  },
  avatarPlus: {
    position: "absolute",
    bottom: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: sankofaTheme.colors.coralAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButton: {
    minWidth: 52,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  count: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
});
