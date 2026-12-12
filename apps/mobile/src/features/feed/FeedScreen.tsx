import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type FlatListProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeedCard, FeedPage, Reward } from "@sankofa/contracts";
import { PrimaryButton } from "../../components/ui";
import { HeaderLogo } from "../../components/brand";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { rewardMessage, streakLabel } from "../format";
import { CardView } from "./cards/CardView";
import { RewardToast } from "./RewardToast";
import { cardCache } from "../../services/offline/storage";
import { milestoneForReward, type Milestone } from "../share/milestone";
import { ShareMilestoneSheet } from "../share/ShareMilestoneSheet";

/** A card counts as on screen once 80% of it shows (one card per swipe). */
const VIEWABILITY = { itemVisiblePercentThreshold: 80 };

type FeedItem = { kind: "card"; card: FeedCard } | { kind: "caughtUp" };

/**
 * Home: full-screen vertical swipe feed (10 cards per page) with pull-to-refresh,
 * a "You're all caught up" marker, then evergreen cards.
 */
export function FeedScreen() {
  const styles = useThemedStyles(makeStyles);
  const me = useMe();
  const { setGamification } = useSession();
  const [height, setHeight] = useState(0);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [milestone, setMilestone] = useState<Milestone | null>(null);
  /** Shown until the learner swipes once, so new users learn the gesture. */
  const [showSwipeHint, setShowSwipeHint] = useState(true);
  /** Index of the card filling the screen; only its Story video plays. */
  const [activeIndex, setActiveIndex] = useState(0);
  const onViewableItemsChanged = useRef<FlatListProps<FeedItem>["onViewableItemsChanged"]>(
    ({ viewableItems }) => {
      const first = viewableItems[0];
      if (first?.index != null) setActiveIndex(first.index);
    },
  ).current;
  useEffect(() => {
    if (status !== "ready") return;
    const timer = setTimeout(() => setShowSwipeHint(false), 5000);
    return () => clearTimeout(timer);
  }, [status]);
  const loadingMore = useRef(false);
  const caughtUpShown = useRef(false);

  const append = useCallback((page: FeedPage, replace: boolean) => {
    setItems((prev) => {
      const base = replace ? [] : prev;
      const seen = new Set(base.flatMap((i) => (i.kind === "card" ? [i.card.id] : [])));
      const next: FeedItem[] = [];
      page.cards.forEach((card, index) => {
        if (index === page.evergreenStartIndex && !caughtUpShown.current) {
          caughtUpShown.current = true;
          next.push({ kind: "caughtUp" });
        }
        if (!seen.has(card.id)) next.push({ kind: "card", card });
      });
      if (page.caughtUp && page.evergreenStartIndex === null && !caughtUpShown.current) {
        caughtUpShown.current = true;
        next.push({ kind: "caughtUp" });
      }
      return [...base, ...next];
    });
  }, []);

  const [offline, setOffline] = useState(false);

  const loadFirst = useCallback(async () => {
    try {
      const page = await sankofaApi.getFeed();
      caughtUpShown.current = false;
      append(page, true);
      setCursor(page.nextCursor);
      setOffline(false);
      setStatus("ready");
      void cardCache.saveFeed(me.id, page).catch(() => undefined);
    } catch (e) {
      // Offline or slow network: fall back to the last feed kept on the phone.
      const cached = await cardCache.loadFeed(me.id);
      if (cached && cached.cards.length > 0) {
        caughtUpShown.current = false;
        append(cached, true);
        setCursor(null);
        setOffline(true);
        setStatus("ready");
        return;
      }
      setError(e instanceof Error ? e.message : "Couldn't load your feed.");
      setStatus("error");
    }
  }, [append, me.id]);

  useEffect(() => {
    void loadFirst();
  }, [loadFirst]);

  async function loadMore() {
    if (!cursor || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await sankofaApi.getFeed(cursor);
      append(page, false);
      setCursor(page.nextCursor);
    } catch {
      // Calm failure on flaky networks: keep what we have, try again on next scroll.
    } finally {
      loadingMore.current = false;
    }
  }

  async function refresh() {
    setRefreshing(true);
    await loadFirst();
    setRefreshing(false);
  }

  const onReward = useCallback(
    (reward: Reward) => {
      setGamification(reward.summary);
      setToast(rewardMessage(reward));
      const earned = milestoneForReward(reward);
      if (earned) setMilestone(earned);
    },
    [setGamification],
  );
  const hideToast = useCallback(() => setToast(null), []);

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);
  const g = me.gamification;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <HeaderLogo />
        <Text
          style={styles.stats}
          accessibilityLabel={`${streakLabel(g.currentStreak)}, ${g.totalXp} XP`}
        >
          {g.currentStreak > 0 ? `${streakLabel(g.currentStreak)} · ` : ""}
          {g.totalXp} XP
        </Text>
      </View>

      {offline && (
        <Text style={styles.offline} accessibilityLiveRegion="polite">
          You're offline. Showing your last feed. Pull down to retry.
        </Text>
      )}
      <View style={styles.feed} onLayout={onLayout}>
        {status === "loading" && (
          <View style={styles.center} accessibilityLiveRegion="polite">
            <ActivityIndicator color={t.colors.offWhite} size="large" />
            <Text style={[styles.message, styles.loadingText]}>Loading your feed…</Text>
          </View>
        )}
        {status === "error" && (
          <View style={styles.center}>
            <Text style={styles.caughtUpTitle} accessibilityRole="header">
              Your feed didn't load
            </Text>
            <Text style={styles.message}>{error}</Text>
            <PrimaryButton
              label="Try again"
              onPress={() => void loadFirst()}
              style={{ marginTop: t.spacing.md }}
            />
          </View>
        )}
        {status === "ready" && height > 0 && (
          <FlatList
            data={items}
            keyExtractor={(item, i) => (item.kind === "card" ? item.card.id : `caught-up-${i}`)}
            pagingEnabled
            // One card per swipe, like a short-video feed.
            snapToInterval={height}
            snapToAlignment="start"
            disableIntervalMomentum
            showsVerticalScrollIndicator={false}
            decelerationRate="fast"
            onScrollBeginDrag={() => setShowSwipeHint(false)}
            onViewableItemsChanged={onViewableItemsChanged}
            extraData={activeIndex}
            viewabilityConfig={VIEWABILITY}
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            initialNumToRender={2}
            windowSize={5}
            maxToRenderPerBatch={3}
            onEndReachedThreshold={2}
            onEndReached={() => void loadMore()}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void refresh()}
                tintColor={t.colors.offWhite}
              />
            }
            ListEmptyComponent={
              <View style={[styles.center, { height }]}>
                <Text style={styles.caughtUpTitle}>Fresh cards are on the way</Text>
                <Text style={styles.message}>Pull down to check for new lessons.</Text>
              </View>
            }
            renderItem={({ item, index }) =>
              item.kind === "card" ? (
                <CardView
                  card={item.card}
                  height={height}
                  onReward={onReward}
                  active={index === activeIndex}
                />
              ) : (
                <View style={[styles.center, { height }]}>
                  <Text style={styles.caughtUpEyebrow}>✓ TODAY'S CARDS DONE</Text>
                  <Text style={styles.caughtUpTitle}>You're all caught up</Text>
                  <Text style={styles.message}>
                    Keep swiping for favourites worth a second look.
                  </Text>
                </View>
              )
            }
          />
        )}
        {status === "ready" && showSwipeHint && items.length > 1 && (
          <View style={styles.hint} pointerEvents="none">
            <Text style={styles.hintText}>↑ Swipe up for the next card</Text>
          </View>
        )}
        <RewardToast message={toast} onHide={hideToast} />
        <ShareMilestoneSheet milestone={milestone} onClose={() => setMilestone(null)} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.chrome },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: t.spacing.lg,
      minHeight: 48,
    },
    stats: { fontFamily: t.fonts.label, color: t.colors.offWhite, fontSize: 14 },
    feed: { flex: 1 },
    offline: {
      fontFamily: t.fonts.label,
      color: t.colors.navy,
      backgroundColor: t.colors.mint,
      fontSize: 13,
      textAlign: "center",
      paddingVertical: 6,
    },
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: t.spacing.lg },
    message: {
      fontFamily: t.fonts.body,
      color: t.colors.mutedOnNavy,
      fontSize: 16,
      textAlign: "center",
      lineHeight: 23,
    },
    loadingText: { marginTop: t.spacing.md },
    hint: {
      position: "absolute",
      bottom: t.spacing.xs,
      alignSelf: "center",
      backgroundColor: "rgba(11, 31, 58, 0.85)",
      borderRadius: 16,
      paddingHorizontal: t.spacing.sm,
      paddingVertical: 6,
    },
    hintText: { fontFamily: t.fonts.label, color: t.colors.white, fontSize: 13 },
    caughtUpEyebrow: {
      fontFamily: t.fonts.label,
      color: t.colors.mint,
      fontSize: 12,
      letterSpacing: 1.2,
      marginBottom: t.spacing.xs,
    },
    caughtUpTitle: {
      fontFamily: t.fonts.title,
      color: t.colors.white,
      fontSize: t.typography.h2,
      textAlign: "center",
      marginBottom: t.spacing.xs,
    },
  });
