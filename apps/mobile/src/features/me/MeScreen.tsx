import React, { useRef, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  MOCK_PROFILE,
  type CanvasStyle,
  type FeedComment,
  type FeedItem,
} from "../../data/mockFeed";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";
import { getCanvasFontStyle } from "../create/CreateScenarioModal";
import { CommentsSheet } from "../feed/CommentsSheet";
import { DailyPulseCard } from "../feed/DailyPulseCard";
import { DilemmaCard } from "../feed/DilemmaCard";
import { VideoStoryCard } from "../feed/VideoStoryCard";
import type { EditableProfile } from "./EditProfileModal";

type ProfileSubTab = "posts" | "saved" | "liked" | "badges" | "analytics";

export interface PostDraft {
  id: string;
  postType: "scenario" | "insight";
  category: string;
  text: string;
  savedAt: string;
  canvasStyle?: CanvasStyle;
  includeQuiz?: boolean;
  choices?: string[];
  bestChoiceIndex?: number;
}

interface MeScreenProps {
  isOwner?: boolean;
  onClose?: () => void;
  profile: EditableProfile;
  xpEarned: number;
  streakDays?: number;
  completedCount?: number;
  userPosts: FeedItem[];
  savedItems: FeedItem[];
  likedItems: FeedItem[];
  drafts: PostDraft[];
  onUpdateAvatar?: (uri: string) => void;
  likedIds: Record<string, boolean>;
  savedIds: Record<string, boolean>;
  selectedOptions: Record<string, string>;
  commentCounts: Record<string, number>;
  commentsByItem: Record<string, FeedComment[]>;
  onToggleLike: (id: string) => void;
  onLikeOnly: (id: string) => void;
  onToggleSave: (id: string) => void;
  onSelectDilemmaOption: (itemId: string, optionId: string) => void;
  onAddCommentForItem: (itemId: string, text: string) => void;
  onToggleCommentLikeForItem: (itemId: string, commentId: string) => void;
  onPressHashtag: (hashtag: string) => void;
  onEditDraft: (draft: PostDraft) => void;
  onDeleteDraft: (draftId: string) => void;
  onDeletePost?: (postId: string) => void;
  onEditProfile: () => void;
  onOpenSettings: () => void;
}

const MOCK_BADGES = [
  { id: "b1", code: "7D", title: "7-Day Streak", subtitle: "Met daily goal 7 days" },
  { id: "b2", code: "STR", title: "First Strategy", subtitle: "Completed 5 dilemmas" },
  { id: "b3", code: "FIN", title: "Cash Flow Aware", subtitle: "Read 10 Finance Pulses" },
];

const WEEKLY_MINUTES = [
  { day: "Mon", mins: 18 },
  { day: "Tue", mins: 26 },
  { day: "Wed", mins: 14 },
  { day: "Thu", mins: 32 },
  { day: "Fri", mins: 22 },
  { day: "Sat", mins: 45 },
  { day: "Sun", mins: 38 },
];

const TOPIC_BREAKDOWN = [
  { topic: "Strategy", lessons: 12, pct: 80 },
  { topic: "Finance & Cash Flow", lessons: 10, pct: 66 },
  { topic: "Operations", lessons: 9, pct: 55 },
  { topic: "Marketing", lessons: 7, pct: 42 },
];

function getItemHeadline(item: FeedItem): string {
  if (item.kind === "video") return item.title;
  if (item.kind === "dilemma") return item.prompt;
  return item.headline;
}

function getItemBadge(item: FeedItem): string {
  if (item.kind === "video") return `▶ ${item.duration}`;
  if (item.kind === "dilemma") return "SCENARIO";
  return "INSIGHT";
}

export function MeScreen({
  isOwner = true,
  onClose,
  profile,
  xpEarned,
  streakDays = MOCK_PROFILE.stats.streak,
  completedCount = MOCK_PROFILE.stats.completed,
  userPosts,
  savedItems,
  likedItems,
  drafts,
  onUpdateAvatar,
  likedIds,
  savedIds,
  selectedOptions,
  commentCounts,
  commentsByItem,
  onToggleLike,
  onLikeOnly,
  onToggleSave,
  onSelectDilemmaOption,
  onAddCommentForItem,
  onToggleCommentLikeForItem,
  onPressHashtag,
  onEditDraft,
  onDeleteDraft,
  onDeletePost,
  onEditProfile,
  onOpenSettings,
}: MeScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { palette } = useAppTheme();
  const [subTab, setSubTab] = useState<ProfileSubTab>("posts");
  const [postsView, setPostsView] = useState<"published" | "drafts">("published");
  const [postsMenuOpen, setPostsMenuOpen] = useState(false);
  const [following, setFollowing] = useState(false);
  const [postsMenuAnchor, setPostsMenuAnchor] = useState<{ top: number; left: number }>({
    top: 290,
    left: 14,
  });
  const [previewDraft, setPreviewDraft] = useState<PostDraft | null>(null);
  const [previewPost, setPreviewPost] = useState<FeedItem | null>(null);
  const [previewAvatarOpen, setPreviewAvatarOpen] = useState(false);
  const [previewCommentsOpen, setPreviewCommentsOpen] = useState(false);

  async function handlePickAvatarFromPreview() {
    if (!isOwner || !onUpdateAvatar) return;
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        onUpdateAvatar(result.assets[0].uri);
      }
    } catch {
      // Ignore picker errors
    }
  }
  const [confirmDelete, setConfirmDelete] = useState<{ kind: "draft" | "post"; id: string } | null>(
    null,
  );
  const postsTabRef = useRef<React.ComponentRef<typeof View>>(null);

  function openPostsMenu() {
    const node = postsTabRef.current;
    if (node && typeof node.measureInWindow === "function") {
      node.measureInWindow((x: number, y: number, _width: number, height: number) => {
        if (Number.isFinite(y) && y > 0) {
          setPostsMenuAnchor({
            top: y + height + 6,
            left: Math.max(12, x),
          });
        }
        setPostsMenuOpen(true);
      });
    } else {
      setPostsMenuOpen(true);
    }
  }

  const maxMins = Math.max(...WEEKLY_MINUTES.map((d) => d.mins), 1);

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top }]}>
      {/* Top action bar */}
      <View style={styles.topBar}>
        {isOwner ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit profile"
              onPress={onEditProfile}
              style={styles.iconBtn}
            >
              <Ionicons name="pencil-outline" size={20} color={palette.textPrimary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={onOpenSettings}
              style={styles.iconBtn}
            >
              <Ionicons name="menu-outline" size={24} color={palette.textPrimary} />
            </Pressable>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onClose}
            style={styles.draftPreviewBack}
          >
            <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
            <Text style={[styles.draftPreviewBackText, { color: palette.textPrimary }]}>
              Back
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <View style={styles.headerLeft}>
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: palette.textPrimary }]}>{profile.name}</Text>
                <View style={[styles.levelChip, { backgroundColor: palette.chipBg }]}>
                  <Text style={[styles.levelChipText, { color: palette.chipText }]}>
                    {profile.level}
                  </Text>
                </View>
              </View>
              <Text style={[styles.handle, { color: palette.textMuted }]}>
                {profile.handle} · {profile.industry} · {profile.city}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View profile photo"
              onPress={() => setPreviewAvatarOpen(true)}
            >
              <Image
                source={profile.avatarUri ? { uri: profile.avatarUri } : profile.avatar}
                style={[styles.avatar, { backgroundColor: palette.surface }]}
              />
            </Pressable>
          </View>

          <View style={styles.statsActionRow}>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: palette.textPrimary }]}>
                  {(isOwner ? MOCK_PROFILE.stats.xp + xpEarned : xpEarned).toLocaleString()}
                </Text>
                <Text style={[styles.statLabel, { color: palette.textMuted }]}>XP</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: palette.textPrimary }]}>
                  {streakDays}
                </Text>
                <Text style={[styles.statLabel, { color: palette.textMuted }]}>Day Streak</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: palette.textPrimary }]}>
                  {completedCount}
                </Text>
                <Text style={[styles.statLabel, { color: palette.textMuted }]}>Completed</Text>
              </View>
            </View>

            {!isOwner && (
              <Pressable
                onPress={() => setFollowing((prev) => !prev)}
                style={[
                  styles.followBtn,
                  {
                    backgroundColor: following ? palette.surfaceAlt : palette.ctaBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.followBtnText,
                    { color: following ? palette.textPrimary : palette.ctaText },
                  ]}
                >
                  {following ? "Following" : "Follow"}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.bioBlock}>
          <Text style={[styles.bio, { color: palette.textSecondary }]}>{profile.bio}</Text>
          <View
            style={[
              styles.worldsPill,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.worldsText, { color: palette.textSecondary }]}>
              My Worlds: {profile.worlds.join(", ")}
            </Text>
          </View>
        </View>

        {/* Profile icon tabs: Owner sees all 5; public visitor sees Posts & Achievements */}
        <View style={[styles.tabBar, { borderColor: palette.border }]}>
          {(isOwner
            ? ([
                { id: "posts", icon: "grid-outline", activeIcon: "grid", label: "Posts & Drafts" },
                { id: "saved", icon: "bookmark-outline", activeIcon: "bookmark", label: "Saved" },
                { id: "liked", icon: "heart-outline", activeIcon: "heart", label: "Liked" },
                { id: "badges", icon: "ribbon-outline", activeIcon: "ribbon", label: "Achievements" },
                {
                  id: "analytics",
                  icon: "bar-chart-outline",
                  activeIcon: "bar-chart",
                  label: "Usage Analytics",
                },
              ] as const)
            : ([
                { id: "posts", icon: "grid-outline", activeIcon: "grid", label: "Posts" },
                { id: "badges", icon: "ribbon-outline", activeIcon: "ribbon", label: "Achievements" },
              ] as const)
          ).map((t) => {
            const isActive = subTab === t.id;
            return (
              <View
                key={t.id}
                ref={t.id === "posts" ? postsTabRef : undefined}
                collapsable={false}
                style={[styles.subTabWrap, isActive && { borderBottomColor: palette.textPrimary }]}
              >
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={t.label}
                  accessibilityState={{ selected: isActive }}
                  onPress={() => {
                    if (t.id === "posts" && isOwner) {
                      if (subTab === "posts") {
                        if (postsMenuOpen) {
                          setPostsMenuOpen(false);
                        } else {
                          openPostsMenu();
                        }
                      } else {
                        setSubTab("posts");
                        setPostsMenuOpen(false);
                      }
                    } else {
                      setSubTab(t.id);
                      setPostsMenuOpen(false);
                    }
                  }}
                  style={styles.subTab}
                >
                  <View style={styles.subTabInner}>
                    <Ionicons
                      name={
                        t.id === "posts" && isOwner && postsView === "drafts"
                          ? isActive
                            ? "document-text"
                            : "document-text-outline"
                          : isActive
                            ? t.activeIcon
                            : t.icon
                      }
                      size={20}
                      color={isActive ? palette.textPrimary : palette.textMuted}
                    />
                    {t.id === "posts" && isOwner && isActive && (
                      <Ionicons
                        name={postsMenuOpen ? "chevron-up" : "chevron-down"}
                        size={12}
                        color={palette.textPrimary}
                      />
                    )}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>

        {/* 1. POSTS & DRAFTS */}
        {subTab === "posts" && (
          <View style={styles.sectionPad}>
            {postsView === "drafts" ? (
              drafts.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                    No drafts saved
                  </Text>
                  <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                    Write freely and choose Save as Draft on the last step whenever you are not
                    ready to publish.
                  </Text>
                </View>
              ) : (
                <View style={styles.grid}>
                  {drafts.map((d) => {
                    const bg = d.canvasStyle?.backgroundColor ?? "#14213D";
                    const fg = d.canvasStyle?.textColor ?? "#FFFFFF";
                    return (
                      <Pressable
                        key={d.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Preview draft: ${d.text}`}
                        onPress={() => setPreviewDraft(d)}
                        style={[styles.gridCell, { backgroundColor: bg }]}
                      >
                        <View style={styles.textThumbWrap}>
                          <Text
                            style={[styles.textThumbTitle, { color: fg }]}
                            numberOfLines={4}
                          >
                            {d.text}
                          </Text>
                        </View>
                        <View style={styles.cellOverlay}>
                          <Text style={styles.cellBadge}>DRAFT</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )
            ) : userPosts.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                  No posts yet
                </Text>
                <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                  Tap the + button below to share a business scenario or insight.
                </Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {userPosts.map((item) => {
                  const bg =
                    item.kind !== "video" && item.canvasStyle?.backgroundColor
                      ? item.canvasStyle.backgroundColor
                      : "#14213D";
                  const fg =
                    item.kind !== "video" && item.canvasStyle?.textColor
                      ? item.canvasStyle.textColor
                      : "#FFFFFF";
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Open post: ${getItemHeadline(item)}`}
                      onPress={() => setPreviewPost(item)}
                      style={[styles.gridCell, { backgroundColor: bg }]}
                    >
                      <View style={styles.textThumbWrap}>
                        <Text
                          style={[styles.textThumbTitle, { color: fg }]}
                          numberOfLines={4}
                        >
                          {getItemHeadline(item)}
                        </Text>
                      </View>
                      <View style={styles.cellOverlay}>
                        <Text style={styles.cellBadge}>{getItemBadge(item)}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* 2. SAVED (Real bookmarked posts — tappable to view full-screen) */}
        {subTab === "saved" &&
          (savedItems.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                No saved posts yet
              </Text>
              <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                Tap the bookmark icon on any post in the Feed to save it here.
              </Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {savedItems.map((item) => {
                const bg =
                  item.kind !== "video" && item.canvasStyle?.backgroundColor
                    ? item.canvasStyle.backgroundColor
                    : item.kind === "pulse"
                      ? "#F4EFE6"
                      : "#14213D";
                const fg =
                  item.kind !== "video" && item.canvasStyle?.textColor
                    ? item.canvasStyle.textColor
                    : bg === "#F4EFE6"
                      ? "#14213D"
                      : "#FFFFFF";
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Open saved post: ${getItemHeadline(item)}`}
                    onPress={() => setPreviewPost(item)}
                    style={[styles.gridCell, { backgroundColor: bg }]}
                  >
                    {item.kind === "video" ? (
                      <Image source={item.image} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    ) : (
                      <View style={styles.textThumbWrap}>
                        <Text
                          style={[styles.textThumbTitle, { color: fg }]}
                          numberOfLines={4}
                        >
                          {getItemHeadline(item)}
                        </Text>
                      </View>
                    )}
                    <View style={styles.cellOverlay}>
                      <Text style={styles.cellBadge}>{getItemBadge(item)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

        {/* 3. LIKED (Heart icon) */}
        {subTab === "liked" &&
          (likedItems.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
                No liked items yet
              </Text>
              <Text style={[styles.emptyCopy, { color: palette.textMuted }]}>
                Double-tap a video or tap the heart on any card in the Feed.
              </Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {likedItems.map((item) => {
                const bg =
                  item.kind !== "video" && item.canvasStyle?.backgroundColor
                    ? item.canvasStyle.backgroundColor
                    : "#14213D";
                const fg =
                  item.kind !== "video" && item.canvasStyle?.textColor
                    ? item.canvasStyle.textColor
                    : "#FFFFFF";
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Open liked post: ${getItemHeadline(item)}`}
                    onPress={() => setPreviewPost(item)}
                    style={[styles.gridCell, { backgroundColor: bg }]}
                  >
                    {item.kind === "video" ? (
                      <Image source={item.image} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    ) : (
                      <View style={styles.textThumbWrap}>
                        <Text
                          style={[styles.textThumbTitle, { color: fg }]}
                          numberOfLines={4}
                        >
                          {getItemHeadline(item)}
                        </Text>
                      </View>
                    )}
                    <View style={styles.cellOverlay}>
                      <Text style={styles.cellBadge}>{getItemBadge(item)}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

        {/* 4. ACHIEVEMENTS */}
        {subTab === "badges" && (
          <View style={styles.badgesList}>
            {MOCK_BADGES.map((badge) => (
              <View
                key={badge.id}
                style={[
                  styles.badgeRow,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={[styles.badgeMark, { backgroundColor: palette.chipBg }]}>
                  <Text style={[styles.badgeCode, { color: palette.chipText }]}>{badge.code}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.badgeTitle, { color: palette.textPrimary }]}>
                    {badge.title}
                  </Text>
                  <Text style={[styles.badgeSubtitle, { color: palette.textMuted }]}>
                    {badge.subtitle}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 5. ANALYTICS (Minimalistic usage summary) */}
        {subTab === "analytics" && (
          <View style={styles.analyticsWrap}>
            <View
              style={[
                styles.summaryCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCell}>
                  <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>3h 15m</Text>
                  <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>
                    Time this week
                  </Text>
                </View>
                <View style={[styles.vDivider, { backgroundColor: palette.border }]} />
                <View style={styles.summaryCell}>
                  <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>14</Text>
                  <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>
                    Lessons done
                  </Text>
                </View>
                <View style={[styles.vDivider, { backgroundColor: palette.border }]} />
                <View style={styles.summaryCell}>
                  <Text style={[styles.summaryValue, { color: palette.mint }]}>86%</Text>
                  <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>
                    Quiz accuracy
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.summaryCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                  Daily learning time
                </Text>
                <Text style={[styles.cardMeta, { color: palette.textMuted }]}>Goal: 10m/day</Text>
              </View>

              <View style={styles.barsRow}>
                {WEEKLY_MINUTES.map((item) => {
                  const barHeight = Math.max(12, Math.round((item.mins / maxMins) * 86));
                  return (
                    <View key={item.day} style={styles.barCol}>
                      <Text style={[styles.barMins, { color: palette.textMuted }]}>
                        {item.mins}m
                      </Text>
                      <View style={[styles.barTrack, { backgroundColor: palette.surfaceAlt }]}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: barHeight,
                              backgroundColor: item.mins >= 30 ? palette.coral : palette.mint,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barDay, { color: palette.textSecondary }]}>
                        {item.day}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.summaryCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: palette.textPrimary, marginBottom: 12 }]}>
                Activity by topic
              </Text>
              <View style={styles.topicList}>
                {TOPIC_BREAKDOWN.map((row) => (
                  <View key={row.topic} style={styles.topicRow}>
                    <View style={styles.topicHeader}>
                      <Text style={[styles.topicName, { color: palette.textPrimary }]}>
                        {row.topic}
                      </Text>
                      <Text style={[styles.topicCount, { color: palette.textMuted }]}>
                        {row.lessons} units
                      </Text>
                    </View>
                    <View style={[styles.topicTrack, { backgroundColor: palette.surfaceAlt }]}>
                      <View
                        style={[
                          styles.topicFill,
                          { width: `${row.pct}%`, backgroundColor: palette.mint },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* True Floating Anchored Popup Menu for Posts / Drafts */}
      <Modal
        visible={postsMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPostsMenuOpen(false)}
      >
        <Pressable style={styles.popupBackdrop} onPress={() => setPostsMenuOpen(false)}>
          <View
            style={[
              styles.popupCard,
              {
                top: postsMenuAnchor.top,
                left: postsMenuAnchor.left,
                backgroundColor: palette.surface,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                setPostsView("published");
                setPostsMenuOpen(false);
              }}
              style={[
                styles.postsMenuItem,
                postsView === "published" && { backgroundColor: palette.surfaceAlt },
              ]}
            >
              <Ionicons name="grid-outline" size={17} color={palette.textPrimary} />
              <Text style={[styles.postsMenuLabel, { color: palette.textPrimary }]}>
                Posts ({userPosts.length})
              </Text>
              {postsView === "published" && (
                <Ionicons name="checkmark" size={17} color={palette.coral} />
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setPostsView("drafts");
                setPostsMenuOpen(false);
              }}
              style={[
                styles.postsMenuItem,
                postsView === "drafts" && { backgroundColor: palette.surfaceAlt },
              ]}
            >
              <Ionicons name="document-text-outline" size={17} color={palette.textPrimary} />
              <Text style={[styles.postsMenuLabel, { color: palette.textPrimary }]}>
                Drafts ({drafts.length})
              </Text>
              {postsView === "drafts" && (
                <Ionicons name="checkmark" size={17} color={palette.coral} />
              )}
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Full-screen Draft Preview Modal (looks like a normal Feed post + Edit button) */}
      <Modal
        visible={previewDraft !== null}
        animationType="slide"
        onRequestClose={() => setPreviewDraft(null)}
      >
        {previewDraft && (() => {
          const bg = previewDraft.canvasStyle?.backgroundColor ?? "#14213D";
          const fg = previewDraft.canvasStyle?.textColor ?? "#FFFFFF";
          const fontStyle = previewDraft.canvasStyle?.fontStyle ?? "sans";
          const isLight = bg === "#F4EFE6";
          const muted = isLight ? "rgba(20, 33, 61, 0.65)" : "rgba(255, 255, 255, 0.72)";
          const choiceBg = isLight ? "rgba(20, 33, 61, 0.08)" : "rgba(255, 255, 255, 0.12)";
          const filledChoices = (previewDraft.choices ?? []).filter((c) => c.trim().length > 0);

          return (
            <View
              style={[
                styles.draftPreviewRoot,
                {
                  backgroundColor: bg,
                  paddingTop: insets.top + 8,
                  paddingBottom: Math.max(insets.bottom, 20),
                },
              ]}
            >
              <View style={styles.draftPreviewBar}>
                <Pressable
                  onPress={() => setPreviewDraft(null)}
                  style={styles.draftPreviewBack}
                >
                  <Ionicons name="chevron-back" size={24} color={fg} />
                  <Text style={[styles.draftPreviewBackText, { color: fg }]}>Drafts</Text>
                </Pressable>

                <View style={styles.draftPreviewActions}>
                  <Pressable
                    accessibilityLabel="Delete draft"
                    onPress={() =>
                      setConfirmDelete({ kind: "draft", id: previewDraft.id })
                    }
                    style={styles.draftPreviewIconBtn}
                  >
                    <Ionicons name="trash-outline" size={20} color={muted} />
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      const draftToEdit = previewDraft;
                      setPreviewDraft(null);
                      onEditDraft(draftToEdit);
                    }}
                    style={styles.draftPreviewEditBtn}
                  >
                    <Ionicons name="pencil" size={14} color="#FFFFFF" />
                    <Text style={styles.draftPreviewEditText}>Edit</Text>
                  </Pressable>
                </View>
              </View>

              <ScrollView
                contentContainerStyle={styles.draftPreviewBody}
                showsVerticalScrollIndicator={false}
              >
                <Text style={[styles.draftPreviewTag, { color: muted }]}>
                  DRAFT · {previewDraft.category.toUpperCase()} · {previewDraft.savedAt}
                </Text>

                <Text
                  style={[
                    styles.draftPreviewHeadline,
                    getCanvasFontStyle(fontStyle),
                    { color: fg },
                  ]}
                >
                  {previewDraft.text}
                </Text>

                {previewDraft.includeQuiz && filledChoices.length > 0 && (
                  <View style={styles.draftPreviewChoices}>
                    {filledChoices.map((choice, idx) => (
                      <View
                        key={idx}
                        style={[styles.draftPreviewChoicePill, { backgroundColor: choiceBg }]}
                      >
                        <Text style={[styles.draftPreviewChoiceText, { color: fg }]}>{choice}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            </View>
          );
        })()}
      </Modal>

      {/* Full-screen Published / Liked Post Viewer (reuses exact Feed card components + owner privileges) */}
      <Modal
        visible={previewPost !== null}
        animationType="slide"
        onRequestClose={() => {
          setPreviewCommentsOpen(false);
          setPreviewPost(null);
        }}
      >
        {previewPost && (() => {
          const isOwnPost = isOwner && userPosts.some((p) => p.id === previewPost.id);
          const isLightCard =
            previewPost.kind !== "video" &&
            (previewPost.canvasStyle
              ? previewPost.canvasStyle.backgroundColor === "#F4EFE6"
              : previewPost.kind === "pulse");
          const topBarColor = isLightCard ? "#14213D" : "#FFFFFF";
          const liked = Boolean(likedIds[previewPost.id]);
          const saved = Boolean(savedIds[previewPost.id]);
          const commentCount = commentCounts[previewPost.id] ?? previewPost.comments;
          const topOverlayHeight = insets.top + 48;

          return (
            <View style={styles.draftPreviewRoot}>
              {previewPost.kind === "video" ? (
                <VideoStoryCard
                  item={previewPost}
                  height={windowHeight}
                  liked={liked}
                  saved={saved}
                  commentCount={commentCount}
                  onToggleLike={() => onToggleLike(previewPost.id)}
                  onLikeOnly={() => onLikeOnly(previewPost.id)}
                  onToggleSave={() => onToggleSave(previewPost.id)}
                  onPressComments={() => setPreviewCommentsOpen(true)}
                />
              ) : previewPost.kind === "dilemma" ? (
                <DilemmaCard
                  item={previewPost}
                  height={windowHeight}
                  topOffset={topOverlayHeight}
                  selectedOptionId={selectedOptions[previewPost.id] ?? null}
                  liked={liked}
                  saved={saved}
                  commentCount={commentCount}
                  onSelectOption={(optId) => onSelectDilemmaOption(previewPost.id, optId)}
                  onToggleLike={() => onToggleLike(previewPost.id)}
                  onToggleSave={() => onToggleSave(previewPost.id)}
                  onPressComments={() => setPreviewCommentsOpen(true)}
                  onPressHashtag={(tag) => {
                    setPreviewCommentsOpen(false);
                    setPreviewPost(null);
                    onPressHashtag(tag);
                  }}
                />
              ) : (
                <DailyPulseCard
                  item={previewPost}
                  height={windowHeight}
                  topOffset={topOverlayHeight}
                  liked={liked}
                  saved={saved}
                  commentCount={commentCount}
                  onToggleLike={() => onToggleLike(previewPost.id)}
                  onToggleSave={() => onToggleSave(previewPost.id)}
                  onPressComments={() => setPreviewCommentsOpen(true)}
                  onPressHashtag={(tag) => {
                    setPreviewCommentsOpen(false);
                    setPreviewPost(null);
                    onPressHashtag(tag);
                  }}
                />
              )}

              {/* Floating Top Bar with Back + Owner-only Delete */}
              <View
                style={[styles.postViewerTopBar, { paddingTop: insets.top + 8 }]}
                pointerEvents="box-none"
              >
                <Pressable
                  onPress={() => {
                    setPreviewCommentsOpen(false);
                    setPreviewPost(null);
                  }}
                  style={styles.draftPreviewBack}
                >
                  <Ionicons name="chevron-back" size={24} color={topBarColor} />
                  <Text style={[styles.draftPreviewBackText, { color: topBarColor }]}>Back</Text>
                </Pressable>

                {isOwnPost && onDeletePost && (
                  <Pressable
                    accessibilityLabel="Delete post"
                    onPress={() => setConfirmDelete({ kind: "post", id: previewPost.id })}
                    style={styles.draftPreviewIconBtn}
                  >
                    <Ionicons name="trash-outline" size={21} color={topBarColor} />
                  </Pressable>
                )}
              </View>

              {/* Inline Comments Bottom Sheet right over the opened post */}
              <CommentsSheet
                visible={previewCommentsOpen}
                inline
                itemTitle={getItemHeadline(previewPost)}
                comments={commentsByItem[previewPost.id] ?? []}
                totalCount={commentCount}
                onClose={() => setPreviewCommentsOpen(false)}
                onAddComment={(text) => onAddCommentForItem(previewPost.id, text)}
                onToggleCommentLike={(commentId) =>
                  onToggleCommentLikeForItem(previewPost.id, commentId)
                }
              />
            </View>
          );
        })()}
      </Modal>

      {/* Full-screen Profile Photo Viewer & Gallery Updater */}
      <Modal
        visible={previewAvatarOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewAvatarOpen(false)}
      >
        <View style={styles.avatarViewerRoot}>
          <View style={[styles.avatarViewerTopBar, { paddingTop: insets.top + 8 }]}>
            <Pressable
              onPress={() => setPreviewAvatarOpen(false)}
              style={styles.draftPreviewBack}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </Pressable>

            {isOwner && onUpdateAvatar && (
              <Pressable
                onPress={() => void handlePickAvatarFromPreview()}
                style={styles.draftPreviewEditBtn}
              >
                <Ionicons name="images-outline" size={16} color="#FFFFFF" />
                <Text style={styles.draftPreviewEditText}>Change Photo</Text>
              </Pressable>
            )}
          </View>

          <Image
            source={profile.avatarUri ? { uri: profile.avatarUri } : profile.avatar}
            style={styles.avatarViewerImg}
            resizeMode="cover"
          />
        </View>
      </Modal>

      {/* Delete Confirmation Dialog (works consistently on iOS, Android & Web) */}
      <Modal
        visible={confirmDelete !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDelete(null)}
      >
        <View style={styles.confirmBackdrop}>
          <View style={[styles.confirmCard, { backgroundColor: palette.surface }]}>
            <Text style={[styles.confirmTitle, { color: palette.textPrimary }]}>
              {confirmDelete?.kind === "draft" ? "Delete this draft?" : "Delete this post?"}
            </Text>
            <Text style={[styles.confirmCopy, { color: palette.textMuted }]}>
              This cannot be undone.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setConfirmDelete(null)}
                style={[styles.confirmBtn, { backgroundColor: palette.surfaceAlt }]}
              >
                <Text style={[styles.confirmBtnText, { color: palette.textPrimary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!confirmDelete) return;
                  if (confirmDelete.kind === "draft") {
                    setPreviewDraft(null);
                    onDeleteDraft(confirmDelete.id);
                  } else {
                    setPreviewPost(null);
                    onDeletePost?.(confirmDelete.id);
                  }
                  setConfirmDelete(null);
                }}
                style={[styles.confirmBtn, { backgroundColor: palette.danger }]}
              >
                <Text style={[styles.confirmBtnText, { color: "#FFFFFF" }]}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  iconBtn: {
    width: sankofaTheme.spacing.tapMin,
    height: sankofaTheme.spacing.tapMin,
    alignItems: "center",
    justifyContent: "center",
  },
  followBtn: {
    paddingHorizontal: 16,
    minHeight: 34,
    borderRadius: sankofaTheme.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  followBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 13,
    fontWeight: "700",
  },
  header: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 6,
    gap: 12,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  headerLeft: {
    flex: 1,
  },
  statsActionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  name: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 21,
    fontWeight: "700",
  },
  levelChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: sankofaTheme.radius.full,
  },
  levelChipText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 11,
    fontWeight: "600",
  },
  handle: {
    marginTop: 4,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: "row",
    gap: 16,
    flexShrink: 1,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  statValue: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  statLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  avatar: {
    width: 66,
    height: 66,
    borderRadius: 33,
  },
  bioBlock: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 12,
  },
  bio: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  worldsPill: {
    alignSelf: "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: sankofaTheme.radius.full,
  },
  worldsText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "500",
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subTabWrap: {
    flex: 1,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  subTab: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  subTabInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  popupBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.18)",
  },
  popupCard: {
    position: "absolute",
    width: 210,
    borderRadius: 14,
    padding: 6,
    gap: 4,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  postsMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  postsMenuLabel: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 14,
    fontWeight: "600",
  },
  sectionPad: {
    paddingBottom: 32,
  },
  draftsSection: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
  },
  draftItem: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  draftMeta: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  draftText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  draftActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 4,
  },
  publishBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: sankofaTheme.radius.default,
  },
  publishBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "600",
  },
  deleteDraftBtn: {
    paddingVertical: 6,
  },
  deleteDraftText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
  },
  draftPreviewRoot: {
    flex: 1,
  },
  postViewerTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  draftPreviewBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  draftPreviewBack: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    gap: 2,
  },
  draftPreviewBackText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 16,
    fontWeight: "600",
  },
  draftPreviewActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  draftPreviewIconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  draftPreviewEditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: sankofaTheme.colors.coralAccent,
    paddingHorizontal: 16,
    minHeight: 36,
    borderRadius: sankofaTheme.radius.full,
  },
  draftPreviewEditText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  draftPreviewBody: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 40,
    gap: 18,
  },
  draftPreviewTag: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 1.1,
    textAlign: "center",
  },
  draftPreviewHeadline: {
    fontSize: 24,
    lineHeight: 34,
    textAlign: "center",
  },
  draftPreviewChoices: {
    marginTop: 10,
    gap: 10,
  },
  draftPreviewChoicePill: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
  },
  draftPreviewChoiceText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  confirmTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 17,
    fontWeight: "700",
  },
  confirmCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    marginBottom: 10,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "600",
  },
  avatarViewerRoot: {
    flex: 1,
    backgroundColor: "rgba(5, 8, 15, 0.94)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarViewerTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  avatarViewerImg: {
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  emptyBox: {
    paddingHorizontal: sankofaTheme.spacing.xl,
    paddingVertical: 44,
    alignItems: "center",
    gap: 6,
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
    paddingTop: 2,
  },
  gridCell: {
    width: "32.9%",
    aspectRatio: 9 / 14,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  textThumbWrap: {
    flex: 1,
    padding: 10,
    justifyContent: "center",
  },
  textThumbTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: sankofaTheme.colors.pureWhite,
  },
  cellOverlay: {
    backgroundColor: "rgba(8, 14, 26, 0.55)",
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  cellBadge: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 10,
    fontWeight: "700",
    color: sankofaTheme.colors.pureWhite,
    letterSpacing: 0.4,
  },
  badgesList: {
    padding: sankofaTheme.spacing.pageMargin,
    gap: 12,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: sankofaTheme.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeMark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeCode: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
  },
  badgeTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  badgeSubtitle: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  analyticsWrap: {
    padding: sankofaTheme.spacing.pageMargin,
    gap: 14,
    paddingBottom: 36,
  },
  summaryCard: {
    borderRadius: sankofaTheme.radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  summaryGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryCell: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  summaryValue: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 18,
    fontWeight: "700",
  },
  summaryLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 16,
  },
  cardTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  cardMeta: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  barCol: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  barMins: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 10,
  },
  barTrack: {
    width: 14,
    height: 90,
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: 14,
    borderRadius: 7,
  },
  barDay: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 11,
    fontWeight: "500",
  },
  topicList: {
    gap: 12,
  },
  topicRow: {
    gap: 6,
  },
  topicHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  topicName: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 14,
    fontWeight: "500",
  },
  topicCount: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
  },
  topicTrack: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
  },
  topicFill: {
    height: 5,
    borderRadius: 3,
  },
});
