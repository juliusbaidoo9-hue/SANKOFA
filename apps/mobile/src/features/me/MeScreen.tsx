import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Badge, FeedCard } from "@sankofa/contracts";
import { PrimaryButton, ProgressBar, TextButton } from "../../components/ui";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { CARD_TYPE_NAMES, LEVEL_NAMES, streakLabel } from "../format";
import { SettingsScreen } from "../settings/SettingsScreen";
import { cardCache } from "../../services/offline/storage";
import { SavedCardsViewer } from "./SavedCardsViewer";
import { BadgeGrid } from "./BadgeGrid";
import { progressMilestone, type Milestone } from "../share/milestone";
import { ShareMilestoneSheet } from "../share/ShareMilestoneSheet";

/** Me: level, XP, streak, today's goal, saved cards, and the way into Settings. */
export function MeScreen() {
  const styles = useThemedStyles(makeStyles);
  const me = useMe();
  const { refresh } = useSession();
  const [saved, setSaved] = useState<FeedCard[] | null>(null);
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sharing, setSharing] = useState<Milestone | null>(null);
  const g = me.gamification;

  const [offline, setOffline] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const loadSaved = useCallback(async () => {
    try {
      const cards = await sankofaApi.getSaved();
      setSaved(cards);
      setOffline(false);
      void cardCache.replaceSaved(me.id, cards).catch(() => undefined);
    } catch {
      // No connection: show the copy kept on the phone.
      setSaved(await cardCache.loadSaved(me.id));
      setOffline(true);
    }
  }, [me.id]);

  const loadBadges = useCallback(async () => {
    // Badges are a nice-to-have on Me: keep the last list if the network fails.
    try {
      setBadges(await sankofaApi.getBadges());
    } catch {
      /* offline: leave as is */
    }
  }, []);

  useEffect(() => {
    void loadSaved();
    void loadBadges();
  }, [loadSaved, loadBadges]);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([refresh(), loadSaved(), loadBadges()]);
    setRefreshing(false);
  }

  if (showSettings) return <SettingsScreen onClose={() => setShowSettings(false)} />;
  if (openIndex !== null && saved) {
    return (
      <SavedCardsViewer cards={saved} startIndex={openIndex} onClose={() => setOpenIndex(null)} />
    );
  }

  const goalPct = g.today.goalSeconds ? g.today.secondsLearned / g.today.goalSeconds : 0;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />
        }
      >
        <View style={styles.topBar}>
          <TextButton label="Settings" align="right" onPress={() => setShowSettings(true)} />
        </View>
        <View style={styles.avatar} accessibilityElementsHidden>
          <Text style={styles.avatarText}>
            {(me.profile.firstName ?? "S").slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.name} accessibilityRole="header">
          {me.profile.firstName ?? "Learner"}
        </Text>
        <Text style={styles.level}>
          Level {g.level.number} · {LEVEL_NAMES[g.level.title]}
        </Text>

        <View style={styles.panel}>
          <View style={styles.row}>
            <Text style={styles.big}>{g.totalXp} XP</Text>
            <Text style={styles.small}>
              {g.level.nextThreshold !== null && g.level.nextTitle
                ? `${g.level.nextThreshold - g.totalXp} XP to ${LEVEL_NAMES[g.level.nextTitle]}`
                : "Top level reached"}
            </Text>
          </View>
          <ProgressBar value={g.level.progress} color={t.colors.coral} />
        </View>

        <View style={styles.panel}>
          <Text style={styles.big}>{streakLabel(g.currentStreak)}</Text>
          <Text style={styles.small}>
            Longest: {g.longestStreak} {g.longestStreak === 1 ? "day" : "days"} ·{" "}
            {g.streakFreezeAvailable
              ? "Weekly streak freeze ready"
              : "Streak freeze used this week"}
          </Text>
        </View>

        <View style={styles.panel}>
          <View style={styles.row}>
            <Text style={styles.big}>Today</Text>
            <Text style={styles.small}>
              {g.today.goalMet
                ? "Goal met"
                : `${Math.floor(g.today.secondsLearned / 60)} of ${g.today.goalSeconds / 60} min`}
            </Text>
          </View>
          <ProgressBar value={goalPct} />
        </View>

        {badges && badges.length > 0 ? (
          <>
            <Text style={styles.section}>Badges</Text>
            <BadgeGrid badges={badges} />
          </>
        ) : null}

        <Text style={styles.section}>Saved</Text>
        {saved === null && <Text style={styles.small}>Loading your saved cards…</Text>}
        {saved?.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.small}>
              Tap Save on any card in your feed to keep it here. Saved cards work offline too.
            </Text>
          </View>
        )}
        {offline && saved && saved.length > 0 && (
          <Text style={styles.small}>
            You're offline. These are the copies saved on your phone.
          </Text>
        )}
        {saved?.map((c, i) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            onPress={() => setOpenIndex(i)}
            style={({ pressed }) => [styles.savedRow, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.savedTitle}>{c.title}</Text>
              <Text style={styles.small}>{CARD_TYPE_NAMES[c.type]}</Text>
            </View>
            <Text style={styles.chevron} accessibilityElementsHidden>
              ›
            </Text>
          </Pressable>
        ))}

        <PrimaryButton
          label="Share my progress"
          onPress={() => setSharing(progressMilestone(g))}
          style={styles.shareButton}
        />
      </ScrollView>
      <ShareMilestoneSheet milestone={sharing} onClose={() => setSharing(null)} />
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    content: { padding: t.spacing.lg, paddingBottom: t.spacing.xl },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: c.inverse,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
    },
    avatarText: { fontFamily: t.fonts.headline, color: t.colors.white, fontSize: 30 },
    name: {
      fontFamily: t.fonts.headline,
      fontSize: t.typography.h1,
      color: c.text,
      textAlign: "center",
      marginTop: t.spacing.sm,
    },
    level: {
      fontFamily: t.fonts.title,
      fontSize: 16,
      color: c.accentText,
      textAlign: "center",
      marginTop: 4,
    },
    panel: {
      backgroundColor: c.surface,
      borderRadius: t.radius.card,
      padding: t.spacing.md,
      marginTop: t.spacing.md,
      gap: t.spacing.xs,
    },
    row: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
    big: { fontFamily: t.fonts.title, fontSize: 18, color: c.text },
    small: { fontFamily: t.fonts.body, fontSize: 14, color: c.textMuted },
    section: {
      fontFamily: t.fonts.title,
      fontSize: 18,
      color: c.text,
      marginTop: t.spacing.lg,
      marginBottom: t.spacing.xs,
    },
    topBar: { alignItems: "flex-end", marginTop: -t.spacing.sm },
    savedRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: t.spacing.sm,
      minHeight: 56,
      paddingVertical: t.spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    chevron: { fontFamily: t.fonts.title, fontSize: 22, color: c.textMuted },
    empty: {
      backgroundColor: c.surface,
      borderRadius: t.radius.card,
      padding: t.spacing.md,
      gap: 4,
    },
    emptyTitle: { fontFamily: t.fonts.title, fontSize: 16, color: c.text },
    savedTitle: { fontFamily: t.fonts.label, fontSize: 16, color: c.text },
    shareButton: { marginTop: t.spacing.xl },
  });
