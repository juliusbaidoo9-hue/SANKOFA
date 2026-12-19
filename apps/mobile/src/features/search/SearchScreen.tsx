import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { INITIAL_RECENT_SEARCHES, TRENDING_TOPICS, type FeedItem } from "../../data/mockFeed";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

interface SearchScreenProps {
  initialQuery?: string;
  items?: FeedItem[];
  onSelectPost?: (item: FeedItem) => void;
  onClose: () => void;
}

function getSearchableText(item: FeedItem): string {
  if (item.kind === "video") return `${item.title} ${item.caption} ${item.tag}`;
  if (item.kind === "dilemma") return `${item.prompt} ${item.tag} ${item.framework}`;
  return `${item.headline} ${item.tag} ${item.takeawayBody}`;
}

function getHeadline(item: FeedItem): string {
  if (item.kind === "video") return item.title;
  if (item.kind === "dilemma") return item.prompt;
  return item.headline;
}

export function SearchScreen({
  initialQuery = "",
  items = [],
  onSelectPost,
  onClose,
}: SearchScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [query, setQuery] = useState(initialQuery);
  const [recent, setRecent] = useState<string[]>(INITIAL_RECENT_SEARCHES);

  const matchingPosts = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return [];
    const bare = clean.replace(/^#/, "");
    return items.filter((item) => {
      const hay = getSearchableText(item).toLowerCase();
      return hay.includes(clean) || hay.includes(bare);
    });
  }, [items, query]);

  function handleSubmit(term?: string) {
    const clean = (term ?? query).trim();
    if (!clean) return;
    setQuery(clean);
    setRecent((prev) => [clean, ...prev.filter((item) => item !== clean)].slice(0, 6));
  }

  function handleRemoveRecent(term: string) {
    setRecent((prev) => prev.filter((item) => item !== term));
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top + 8 }]}>
      <View style={styles.searchBarRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onClose}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
        </Pressable>

        <View
          style={[
            styles.inputPill,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search" size={16} color={palette.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => handleSubmit()}
            placeholder="Search frameworks, stories, news..."
            placeholderTextColor={palette.textMuted}
            returnKeyType="search"
            style={[styles.input, { color: palette.textPrimary }]}
            autoFocus
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={16} color={palette.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable onPress={() => handleSubmit()} style={styles.searchAction}>
          <Text style={[styles.searchActionText, { color: palette.coralText }]}>Search</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {query.trim().length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={[styles.resultsLabel, { color: palette.textMuted }]}>
              POSTS MATCHING &ldquo;{query.trim()}&rdquo; ({matchingPosts.length})
            </Text>
            {matchingPosts.length === 0 ? (
              <Text style={[styles.emptyResults, { color: palette.textMuted }]}>
                No posts match this tag yet. Try creating one with {query.trim()}.
              </Text>
            ) : (
              matchingPosts.map((post) => (
                <Pressable
                  key={post.id}
                  accessibilityRole="button"
                  onPress={() => onSelectPost?.(post)}
                  style={({ pressed }) => [
                    styles.resultCard,
                    { backgroundColor: palette.surfaceAlt, opacity: pressed ? 0.78 : 1 },
                  ]}
                >
                  <Text style={[styles.resultTag, { color: palette.coralText }]}>{post.tag}</Text>
                  <Text style={[styles.resultHeadline, { color: palette.textPrimary }]}>
                    {getHeadline(post)}
                  </Text>
                </Pressable>
              ))
            )}
            <View style={[styles.divider, { backgroundColor: palette.border }]} />
          </View>
        )}

        {recent.length > 0 && (
          <View style={styles.recentSection}>
            {recent.map((term) => (
              <View key={term} style={styles.recentRow}>
                <Pressable onPress={() => handleSubmit(term)} style={styles.recentMain}>
                  <Ionicons name="time-outline" size={18} color={palette.textMuted} />
                  <Text style={[styles.recentText, { color: palette.textPrimary }]}>{term}</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={`Remove ${term}`}
                  onPress={() => handleRemoveRecent(term)}
                  style={styles.removeBtn}
                >
                  <Ionicons name="close" size={16} color={palette.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.trendingHeader}>
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>You may like</Text>
          <Pressable
            onPress={() => setRecent(INITIAL_RECENT_SEARCHES)}
            style={styles.refreshBtn}
          >
            <Ionicons name="refresh" size={14} color={palette.textMuted} />
            <Text style={[styles.refreshText, { color: palette.textMuted }]}>Refresh</Text>
          </Pressable>
        </View>

        <View style={styles.trendingList}>
          {TRENDING_TOPICS.map((topic) => (
            <Pressable
              key={topic.id}
              onPress={() => handleSubmit(topic.title)}
              style={styles.trendingRow}
            >
              <View
                style={[
                  styles.topicDot,
                  { backgroundColor: topic.hot ? palette.coral : palette.textMuted },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.topicTitle,
                    { color: topic.hot ? palette.coralText : palette.textPrimary },
                  ]}
                >
                  {topic.title}
                </Text>
                {topic.subtitle && (
                  <Text style={[styles.topicSub, { color: palette.textMuted }]}>
                    {topic.subtitle}
                  </Text>
                )}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  searchBarRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingBottom: 10,
    gap: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  inputPill: {
    flex: 1,
    height: 40,
    borderRadius: sankofaTheme.radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    paddingVertical: 0,
  },
  searchAction: {
    paddingHorizontal: 8,
    minHeight: 40,
    justifyContent: "center",
  },
  searchActionText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "600",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  resultsSection: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 12,
    gap: 10,
  },
  resultsLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  emptyResults: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    paddingVertical: 8,
  },
  resultCard: {
    borderRadius: 12,
    padding: 14,
    gap: 4,
  },
  resultTag: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  resultHeadline: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  recentSection: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 4,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
  },
  recentMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  recentText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
  },
  removeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
    marginHorizontal: sankofaTheme.spacing.pageMargin,
  },
  trendingHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  refreshText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
  },
  trendingList: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    gap: 6,
  },
  trendingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
  },
  topicDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  topicTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    fontWeight: "500",
  },
  topicSub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
    marginTop: 2,
  },
});
