import React, { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatCount, type FeedComment } from "../../data/mockFeed";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

interface CommentsSheetProps {
  visible: boolean;
  inline?: boolean;
  itemTitle: string;
  comments: FeedComment[];
  totalCount: number;
  onClose: () => void;
  onAddComment: (text: string) => void;
  onToggleCommentLike: (commentId: string) => void;
}

export function CommentsSheet({
  visible,
  inline = false,
  itemTitle,
  comments,
  totalCount,
  onClose,
  onAddComment,
  onToggleCommentLike,
}: CommentsSheetProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const canSend = draft.trim().length > 0;

  function handleSend() {
    const clean = draft.trim();
    if (!clean) return;
    const text = replyingTo ? `@${replyingTo} ${clean}` : clean;
    onAddComment(text);
    setDraft("");
    setReplyingTo(null);
  }

  if (inline && !visible) return null;

  const content = (
    <View style={[styles.overlay, inline && StyleSheet.absoluteFill]}>
        <Pressable accessibilityLabel="Close comments" onPress={onClose} style={styles.backdrop} />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetContainer}
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: palette.canvas,
                borderTopColor: palette.border,
                paddingBottom: Math.max(insets.bottom, 12),
              },
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: palette.border }]} />
            </View>

            <View style={[styles.header, { borderBottomColor: palette.border }]}>
              <View style={styles.headerSpacer} />
              <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>
                {formatCount(totalCount)} {totalCount === 1 ? "comment" : "comments"}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color={palette.textMuted} />
              </Pressable>
            </View>

            <FlatList
              data={comments}
              keyExtractor={(c) => c.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                    Start the conversation
                  </Text>
                  <Text style={[styles.emptySub, { color: palette.textMuted }]} numberOfLines={2}>
                    Share your take on “{itemTitle}”.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.commentRow}>
                  <View style={[styles.avatar, { backgroundColor: palette.surfaceAlt }]}>
                    <Text style={[styles.avatarText, { color: palette.textSecondary }]}>
                      {item.initials}
                    </Text>
                  </View>

                  <View style={styles.commentBody}>
                    <View style={styles.authorRow}>
                      <Text style={[styles.authorName, { color: palette.textMuted }]}>
                        {item.author}
                      </Text>
                      {item.badge ? (
                        <View style={[styles.roleChip, { backgroundColor: palette.chipBg }]}>
                          <Text style={[styles.roleChipText, { color: palette.chipText }]}>
                            {item.badge}
                          </Text>
                        </View>
                      ) : null}
                      <Text style={[styles.timeText, { color: palette.textMuted }]}>
                        {item.timeAgo}
                      </Text>
                    </View>

                    <Text style={[styles.commentText, { color: palette.textPrimary }]}>
                      {item.text}
                    </Text>

                    <Pressable
                      onPress={() => setReplyingTo(item.author)}
                      hitSlop={6}
                      style={styles.replyBtn}
                    >
                      <Text style={[styles.replyText, { color: palette.textMuted }]}>Reply</Text>
                    </Pressable>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Like comment"
                    onPress={() => onToggleCommentLike(item.id)}
                    style={styles.likeCol}
                  >
                    <Ionicons
                      name={item.liked ? "heart" : "heart-outline"}
                      size={17}
                      color={item.liked ? palette.coral : palette.textMuted}
                    />
                    <Text style={[styles.likeCount, { color: palette.textMuted }]}>
                      {formatCount(item.likes)}
                    </Text>
                  </Pressable>
                </View>
              )}
            />

            {replyingTo ? (
              <View
                style={[
                  styles.replyBanner,
                  { backgroundColor: palette.surface, borderTopColor: palette.border },
                ]}
              >
                <Text style={[styles.replyBannerText, { color: palette.textSecondary }]}>
                  Replying to {replyingTo}
                </Text>
                <Pressable onPress={() => setReplyingTo(null)} hitSlop={8}>
                  <Ionicons name="close" size={16} color={palette.textMuted} />
                </Pressable>
              </View>
            ) : null}

            <View style={[styles.composerRow, { borderTopColor: palette.border }]}>
              <View
                style={[
                  styles.inputPill,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  onSubmitEditing={handleSend}
                  placeholder="Add a comment..."
                  placeholderTextColor={palette.textMuted}
                  returnKeyType="send"
                  style={[styles.input, { color: palette.textPrimary }]}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                disabled={!canSend}
                onPress={handleSend}
                style={[
                  styles.sendBtn,
                  { backgroundColor: palette.coral },
                  !canSend && styles.sendBtnDisabled,
                ]}
              >
                <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
  );

  if (inline) return content;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(8, 14, 26, 0.55)",
  },
  backdrop: {
    flex: 1,
  },
  sheetContainer: {
    height: "68%",
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  handleWrap: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSpacer: {
    width: 36,
  },
  headerTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "700",
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 14,
    paddingBottom: 20,
    gap: 18,
  },
  emptyWrap: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  emptySub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    textAlign: "center",
  },
  commentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  avatarText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
  },
  commentBody: {
    flex: 1,
    gap: 4,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  authorName: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
  roleChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleChipText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 10,
    fontWeight: "600",
  },
  timeText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  commentText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  replyBtn: {
    alignSelf: "flex-start",
    paddingTop: 2,
  },
  replyText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
  },
  likeCol: {
    minWidth: 34,
    alignItems: "center",
    paddingTop: 4,
    gap: 2,
  },
  likeCount: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 11,
  },
  replyBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  replyBannerText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputPill: {
    flex: 1,
    minHeight: 42,
    borderRadius: sankofaTheme.radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  input: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.35,
  },
});
