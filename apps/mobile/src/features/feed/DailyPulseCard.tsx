import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { DailyPulseItem } from "../../data/mockFeed";
import { HashtagText } from "../../components/HashtagText";
import { sankofaTheme } from "../../theme/tokens";
import { getCanvasFontStyle } from "../create/CreateScenarioModal";
import { ActionRail } from "./ActionRail";

interface DailyPulseCardProps {
  item: DailyPulseItem;
  height: number;
  topOffset: number;
  liked: boolean;
  saved: boolean;
  commentCount: number;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onPressComments: () => void;
  onPressHashtag?: (hashtag: string) => void;
  onPressCreator?: () => void;
}

export function DailyPulseCard({
  item,
  height,
  topOffset,
  liked,
  saved,
  commentCount,
  onToggleLike,
  onToggleSave,
  onPressComments,
  onPressHashtag,
  onPressCreator,
}: DailyPulseCardProps) {
  const customBg = item.canvasStyle?.backgroundColor ?? sankofaTheme.colors.warmOffWhite;
  const isDarkCustom = Boolean(item.canvasStyle && customBg !== "#F4EFE6");
  const headlineColor =
    item.canvasStyle?.textColor ??
    (isDarkCustom ? sankofaTheme.colors.pureWhite : sankofaTheme.colors.deepNavy);
  const bodyColor = isDarkCustom ? "rgba(255, 255, 255, 0.85)" : sankofaTheme.colors.charcoal;
  const mutedColor = isDarkCustom ? "rgba(255, 255, 255, 0.65)" : sankofaTheme.colors.mutedCharcoal;
  const customFont = item.canvasStyle ? getCanvasFontStyle(item.canvasStyle.fontStyle) : undefined;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: customBg, height, paddingTop: topOffset + 28 },
      ]}
    >
      <View style={styles.contentColumn}>
        <Text
          style={[
            styles.eyebrow,
            isDarkCustom && { color: sankofaTheme.colors.coralAccent },
          ]}
        >
          {item.tag}
        </Text>
        <HashtagText
          text={item.headline}
          style={[styles.headline, customFont, { color: headlineColor }]}
          hashtagColor={isDarkCustom ? "#FF9B91" : sankofaTheme.colors.coralText}
          onPressHashtag={onPressHashtag}
        />

        {item.bullets.length > 0 && (
          <View style={styles.bulletList}>
            {item.bullets.map((bullet, idx) => (
              <View key={idx} style={styles.bulletRow}>
                <View style={[styles.bulletDot, { backgroundColor: headlineColor }]} />
                <Text style={[styles.bulletText, { color: bodyColor }]}>{bullet}</Text>
              </View>
            ))}
          </View>
        )}

        {item.takeawayBody.trim().length > 0 && (
          <View style={styles.takeaway}>
            <Text style={[styles.takeawayTitle, { color: headlineColor }]}>
              {item.takeawayTitle}
            </Text>
            <Text style={[styles.takeawayBody, { color: bodyColor }]}>{item.takeawayBody}</Text>
          </View>
        )}
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.source, { color: mutedColor }]}>
          Source: {item.source} · {item.publishedAgo}
        </Text>

        <View style={styles.railAnchor}>
          <ActionRail
            likes={item.likes}
            comments={commentCount}
            saves={item.saves}
            shares={item.shares}
            liked={liked}
            saved={saved}
            variant={isDarkCustom ? "dark" : "light"}
            shareTitle={item.headline}
            onPressCreator={onPressCreator}
            onToggleLike={onToggleLike}
            onToggleSave={onToggleSave}
            onPressComments={onPressComments}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    backgroundColor: sankofaTheme.colors.warmOffWhite,
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingBottom: 18,
    justifyContent: "space-between",
  },
  contentColumn: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 52,
  },
  eyebrow: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: sankofaTheme.colors.coralText,
    marginBottom: 10,
  },
  headline: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    ...sankofaTheme.typography.headlineLg,
    color: sankofaTheme.colors.deepNavy,
    marginBottom: 22,
  },
  bulletList: {
    gap: 14,
    marginBottom: 24,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: sankofaTheme.colors.deepNavy,
    marginTop: 9,
  },
  bulletText: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    ...sankofaTheme.typography.bodyMd,
    color: sankofaTheme.colors.charcoal,
  },
  takeaway: {
    borderLeftWidth: 3,
    borderLeftColor: sankofaTheme.colors.mintAccent,
    paddingLeft: 14,
    paddingVertical: 2,
    gap: 4,
  },
  takeawayTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "700",
    color: sankofaTheme.colors.deepNavy,
  },
  takeawayBody: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: sankofaTheme.colors.charcoal,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  source: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: sankofaTheme.colors.mutedCharcoal,
    paddingBottom: 4,
  },
  railAnchor: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
});
