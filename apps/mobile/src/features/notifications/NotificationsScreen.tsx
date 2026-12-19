import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

export interface ActivityNotification {
  id: string;
  type: "like" | "comment" | "follow" | "streak";
  actor: string;
  message: string;
  timeAgo: string;
  read: boolean;
  targetPostId?: string;
}

export const INITIAL_NOTIFICATIONS: ActivityNotification[] = [
  {
    id: "n1",
    type: "comment",
    actor: "Kwame B.",
    message: "replied to your Pricing scenario: \"A delivery fee keeps regulars happy.\"",
    timeAgo: "12m",
    read: false,
    targetPostId: "dil-1",
  },
  {
    id: "n2",
    type: "like",
    actor: "Abena O.",
    message: "liked your post on supplier credit terms.",
    timeAgo: "1h",
    read: false,
    targetPostId: "vid-1",
  },
  {
    id: "n3",
    type: "follow",
    actor: "Yaw M.",
    message: "started following you.",
    timeAgo: "3h",
    read: true,
  },
  {
    id: "n4",
    type: "streak",
    actor: "Sankofa",
    message: "You hit a 7-day learning streak! Keep going to unlock Strategist.",
    timeAgo: "1d",
    read: true,
  },
];

interface NotificationsScreenProps {
  notifications: ActivityNotification[];
  onPressNotification: (item: ActivityNotification) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

function getNotifIcon(type: ActivityNotification["type"]): keyof typeof Ionicons.glyphMap {
  if (type === "like") return "heart";
  if (type === "comment") return "chatbubble";
  if (type === "follow") return "person-add";
  return "flame";
}

export function NotificationsScreen({
  notifications,
  onPressNotification,
  onMarkAllRead,
  onClose,
}: NotificationsScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const hasUnread = notifications.some((n) => !n.read);

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top + 8 }]}>
      <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onClose}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
        </Pressable>

        <Text style={[styles.title, { color: palette.textPrimary }]}>Activity</Text>

        {hasUnread ? (
          <Pressable onPress={onMarkAllRead} style={styles.markBtn}>
            <Text style={[styles.markBtnText, { color: palette.coralText }]}>Mark read</Text>
          </Pressable>
        ) : (
          <View style={styles.backBtn} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              No notifications yet
            </Text>
            <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
              Likes, comments, new followers, and streak milestones will appear here.
            </Text>
          </View>
        ) : (
          notifications.map((item, idx) => (
            <View key={item.id}>
              <Pressable
                accessibilityRole="button"
                onPress={() => onPressNotification(item)}
                style={({ pressed }) => [
                  styles.row,
                  !item.read && { backgroundColor: palette.surfaceAlt },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor:
                        item.type === "like" || item.type === "streak"
                          ? "rgba(255, 111, 97, 0.14)"
                          : palette.mintBg,
                    },
                  ]}
                >
                  <Ionicons
                    name={getNotifIcon(item.type)}
                    size={18}
                    color={
                      item.type === "like" || item.type === "streak"
                        ? palette.coral
                        : palette.mint
                    }
                  />
                </View>

                <View style={styles.rowBody}>
                  <Text style={[styles.rowText, { color: palette.textPrimary }]}>
                    <Text style={styles.actorText}>{item.actor} </Text>
                    {item.message}
                  </Text>
                  <Text style={[styles.timeText, { color: palette.textMuted }]}>
                    {item.timeAgo}
                  </Text>
                </View>

                {!item.read && (
                  <View style={[styles.unreadDot, { backgroundColor: palette.coral }]} />
                )}
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </Pressable>
              {idx < notifications.length - 1 && (
                <View style={[styles.hairline, { backgroundColor: palette.border }]} />
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 17,
    fontWeight: "700",
  },
  markBtn: {
    paddingHorizontal: 10,
    minHeight: 40,
    justifyContent: "center",
  },
  markBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingVertical: 14,
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  actorText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontWeight: "700",
  },
  timeText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 72,
  },
  emptyBox: {
    paddingHorizontal: 32,
    paddingVertical: 64,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "600",
  },
  emptyCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
});
