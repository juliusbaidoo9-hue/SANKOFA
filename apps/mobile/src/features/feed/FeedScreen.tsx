import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { FeedChannel, FeedItem } from "../../data/mockFeed";
import { sankofaTheme } from "../../theme/tokens";
import { DailyPulseCard } from "./DailyPulseCard";
import { DilemmaCard } from "./DilemmaCard";
import { VideoStoryCard } from "./VideoStoryCard";

const CHANNELS: FeedChannel[] = ["Business", "Finance", "For You"];
const INITIAL_CHANNEL_INDEX = 2; // "For You"

function isLightFeedItem(item?: FeedItem): boolean {
  if (!item) return false;
  if (item.kind === "video") return false;
  if (item.canvasStyle) {
    return item.canvasStyle.backgroundColor === "#F4EFE6";
  }
  return item.kind === "pulse";
}

interface FeedScreenProps {
  items: FeedItem[];
  likedIds: Record<string, boolean>;
  savedIds: Record<string, boolean>;
  selectedOptions: Record<string, string>;
  commentCounts: Record<string, number>;
  onToggleLike: (id: string) => void;
  onLikeOnly: (id: string) => void;
  onToggleSave: (id: string) => void;
  onSelectDilemmaOption: (itemId: string, optionId: string) => void;
  onOpenComments: (itemId: string) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onOpenNotifications?: () => void;
  unreadNotificationsCount?: number;
  onPressCreator?: (item: FeedItem) => void;
  focusForYouNonce?: number;
  onActiveSurfaceChange: (variant: "dark" | "light") => void;
}

export function FeedScreen({
  items,
  likedIds,
  savedIds,
  selectedOptions,
  commentCounts,
  onToggleLike,
  onLikeOnly,
  onToggleSave,
  onSelectDilemmaOption,
  onOpenComments,
  onOpenSearch,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  onPressCreator,
  focusForYouNonce = 0,
  onActiveSurfaceChange,
}: FeedScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: rawWindowWidth } = useWindowDimensions();
  const [activeChannelIndex, setActiveChannelIndex] = useState(INITIAL_CHANNEL_INDEX);
  const [viewportWidth, setViewportWidth] = useState<number>(Math.min(rawWindowWidth, 430));
  const [viewportHeight, setViewportHeight] = useState<number>(0);
  const [activeIndexByChannel, setActiveIndexByChannel] = useState<Record<FeedChannel, number>>({
    Business: 0,
    Finance: 0,
    "For You": 0,
  });

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const forYouListRef = useRef<FlatList<FeedItem>>(null);
  const didInitPagerRef = useRef(false);
  const preloadedIdsRef = useRef<Set<string>>(new Set());

  const activeChannel = CHANNELS[activeChannelIndex] ?? "For You";

  const itemsByChannel = useMemo(() => {
    const map: Record<FeedChannel, FeedItem[]> = {
      Business: [],
      Finance: [],
      "For You": [],
    };
    for (const ch of CHANNELS) {
      map[ch] = items.filter((item) => item.channel.includes(ch));
    }
    return map;
  }, [items]);

  const activeChannelItems = itemsByChannel[activeChannel];
  const activeVerticalIndex = activeIndexByChannel[activeChannel] ?? 0;
  const currentItem = activeChannelItems[activeVerticalIndex] ?? activeChannelItems[0];
  const isLightOverlay = isLightFeedItem(currentItem);

  // Sync top-bar / bottom-bar surface variant when active item changes
  useEffect(() => {
    onActiveSurfaceChange(isLightOverlay ? "light" : "dark");
  }, [isLightOverlay, onActiveSurfaceChange]);

  // Start pager cleanly on "For You" (page 2)
  useEffect(() => {
    if (!didInitPagerRef.current && viewportWidth > 0) {
      didInitPagerRef.current = true;
      pagerRef.current?.scrollTo({
        x: INITIAL_CHANNEL_INDEX * viewportWidth,
        animated: false,
      });
    }
  }, [viewportWidth]);

  // After publishing a new post, jump straight to For You index 0 so the user sees it immediately
  useEffect(() => {
    if (focusForYouNonce <= 0) return;
    setActiveChannelIndex(INITIAL_CHANNEL_INDEX);
    setActiveIndexByChannel((prev) => ({ ...prev, "For You": 0 }));
    if (viewportWidth > 0) {
      pagerRef.current?.scrollTo({
        x: INITIAL_CHANNEL_INDEX * viewportWidth,
        animated: false,
      });
    }
    forYouListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [focusForYouNonce, viewportWidth]);

  // Sequential lookahead preloader: warms next 3 feed items one-by-one (N+1 -> N+2 -> N+3)
  useEffect(() => {
    let cancelled = false;
    async function preloadAhead() {
      const lookahead = activeChannelItems.slice(activeVerticalIndex + 1, activeVerticalIndex + 4);
      for (const nextItem of lookahead) {
        if (cancelled) return;
        if (preloadedIdsRef.current.has(nextItem.id)) continue;
        if (nextItem.kind === "video") {
          try {
            const resolved = Image.resolveAssetSource(nextItem.image);
            if (resolved?.uri && resolved.uri.startsWith("http")) {
              await Image.prefetch(resolved.uri);
            }
          } catch {
            // Non-blocking prefetch failure
          }
        }
        preloadedIdsRef.current.add(nextItem.id);
      }
    }
    void preloadAhead();
    return () => {
      cancelled = true;
    };
  }, [activeVerticalIndex, activeChannelItems]);

  function handleLayout(event: LayoutChangeEvent) {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    if (nextWidth > 0 && nextWidth !== viewportWidth) {
      setViewportWidth(nextWidth);
      pagerRef.current?.scrollTo({
        x: activeChannelIndex * nextWidth,
        animated: false,
      });
    }
    if (nextHeight > 0 && nextHeight !== viewportHeight) {
      setViewportHeight(nextHeight);
    }
  }

  function handleSwitchChannel(index: number) {
    setActiveChannelIndex(index);
    pagerRef.current?.scrollTo({ x: index * viewportWidth, animated: true });
  }

  function handlePagerEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const idx = Math.round(event.nativeEvent.contentOffset.x / Math.max(viewportWidth, 1));
    const clamped = Math.max(0, Math.min(CHANNELS.length - 1, idx));
    setActiveChannelIndex(clamped);
  }

  function handleVerticalScrollEnd(
    channel: FeedChannel,
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) {
    if (viewportHeight <= 0) return;
    const idx = Math.round(event.nativeEvent.contentOffset.y / viewportHeight);
    setActiveIndexByChannel((prev) =>
      prev[channel] === idx ? prev : { ...prev, [channel]: Math.max(0, idx) },
    );
  }

  const topOverlayHeight = insets.top + 48;

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {viewportHeight > 0 && (
        <ScrollView
          ref={pagerRef}
          horizontal
          pagingEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handlePagerEnd}
          scrollEventThrottle={16}
          contentOffset={{ x: INITIAL_CHANNEL_INDEX * viewportWidth, y: 0 }}
          style={styles.pager}
        >
          {CHANNELS.map((channel) => (
            <View key={channel} style={{ width: viewportWidth, height: viewportHeight }}>
              {itemsByChannel[channel].length === 0 ? (
                <View style={styles.emptyFeed}>
                  <Text style={styles.emptyFeedTitle}>No posts available</Text>
                  <Text style={styles.emptyFeedCopy}>
                    Nothing published in {channel} yet. Tap + below to create one.
                  </Text>
                </View>
              ) : (
                <FlatList
                  ref={channel === "For You" ? forYouListRef : undefined}
                  data={itemsByChannel[channel]}
                keyExtractor={(item) => `${channel}-${item.id}`}
                pagingEnabled
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={viewportHeight}
                snapToAlignment="start"
                disableIntervalMomentum
                initialNumToRender={3}
                maxToRenderPerBatch={2}
                windowSize={5}
                onMomentumScrollEnd={(e) => handleVerticalScrollEnd(channel, e)}
                getItemLayout={(_, index) => ({
                  length: viewportHeight,
                  offset: viewportHeight * index,
                  index,
                })}
                renderItem={({ item, index }) => {
                  const liked = Boolean(likedIds[item.id]);
                  const saved = Boolean(savedIds[item.id]);
                  const commentCount = commentCounts[item.id] ?? item.comments;
                  const isCommunityPost = item.id.startsWith("user-");
                  const creatorHandler =
                    isCommunityPost && onPressCreator ? () => onPressCreator(item) : undefined;
                  const isCardActive = channel === activeChannel && index === activeVerticalIndex;

                  if (item.kind === "video") {
                    return (
                      <VideoStoryCard
                        item={item}
                        height={viewportHeight}
                        isActive={isCardActive}
                        liked={liked}
                        saved={saved}
                        commentCount={commentCount}
                        onToggleLike={() => onToggleLike(item.id)}
                        onLikeOnly={() => onLikeOnly(item.id)}
                        onToggleSave={() => onToggleSave(item.id)}
                        onPressComments={() => onOpenComments(item.id)}
                        onPressCreator={creatorHandler}
                      />
                    );
                  }

                  if (item.kind === "dilemma") {
                    return (
                      <DilemmaCard
                        item={item}
                        height={viewportHeight}
                        topOffset={topOverlayHeight}
                        selectedOptionId={selectedOptions[item.id] ?? null}
                        liked={liked}
                        saved={saved}
                        commentCount={commentCount}
                        onSelectOption={(optId) => onSelectDilemmaOption(item.id, optId)}
                        onToggleLike={() => onToggleLike(item.id)}
                        onToggleSave={() => onToggleSave(item.id)}
                        onPressComments={() => onOpenComments(item.id)}
                        onPressHashtag={(tag) => onOpenSearch(tag)}
                        onPressCreator={creatorHandler}
                      />
                    );
                  }

                  return (
                    <DailyPulseCard
                      item={item}
                      height={viewportHeight}
                      topOffset={topOverlayHeight}
                      liked={liked}
                      saved={saved}
                      commentCount={commentCount}
                      onToggleLike={() => onToggleLike(item.id)}
                      onToggleSave={() => onToggleSave(item.id)}
                      onPressComments={() => onOpenComments(item.id)}
                      onPressHashtag={(tag) => onOpenSearch(tag)}
                      onPressCreator={creatorHandler}
                    />
                  );
                }}
              />
              )}
            </View>
          ))}
        </ScrollView>
      )}

      {/* Floating TikTok-style top channel switcher (Bell left · Channels center · Search right) */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Activity notifications"
          onPress={onOpenNotifications}
          style={styles.searchButton}
        >
          <Ionicons
            name="notifications-outline"
            size={22}
            color={isLightOverlay ? sankofaTheme.colors.deepNavy : sankofaTheme.colors.pureWhite}
          />
          {unreadNotificationsCount > 0 && <View style={styles.unreadBadgeDot} />}
        </Pressable>

        <View style={styles.channelsRow}>
          {CHANNELS.map((channel, index) => {
            const isActive = index === activeChannelIndex;
            const activeTextColor = isLightOverlay
              ? sankofaTheme.colors.deepNavy
              : sankofaTheme.colors.pureWhite;
            const inactiveTextColor = isLightOverlay
              ? sankofaTheme.colors.mutedCharcoal
              : "rgba(255, 255, 255, 0.65)";

            return (
              <Pressable
                key={channel}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => handleSwitchChannel(index)}
                style={styles.channelTab}
              >
                <Text
                  style={[
                    styles.channelLabel,
                    { color: isActive ? activeTextColor : inactiveTextColor },
                    isActive && styles.channelLabelActive,
                  ]}
                >
                  {channel}
                </Text>
                {isActive && (
                  <View style={[styles.channelUnderline, { backgroundColor: activeTextColor }]} />
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          onPress={() => onOpenSearch()}
          style={styles.searchButton}
        >
          <Ionicons
            name="search"
            size={22}
            color={isLightOverlay ? sankofaTheme.colors.deepNavy : sankofaTheme.colors.pureWhite}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: sankofaTheme.colors.darkCanvas,
  },
  emptyFeed: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 8,
  },
  emptyFeedTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 18,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  emptyFeedCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.65)",
    textAlign: "center",
    lineHeight: 20,
  },
  pager: {
    flex: 1,
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  spacer: {
    width: sankofaTheme.spacing.tapMin,
  },
  channelsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  channelTab: {
    alignItems: "center",
    paddingVertical: 8,
  },
  channelLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    fontWeight: "500",
  },
  channelLabelActive: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontWeight: "700",
  },
  channelUnderline: {
    marginTop: 4,
    width: 22,
    height: 2,
    borderRadius: 1,
  },
  searchButton: {
    width: sankofaTheme.spacing.tapMin,
    height: sankofaTheme.spacing.tapMin,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBadgeDot: {
    position: "absolute",
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: sankofaTheme.colors.coralAccent,
  },
});
