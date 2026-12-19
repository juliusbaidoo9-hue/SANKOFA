import React, { useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { DilemmaItem } from "../../data/mockFeed";
import { HashtagText } from "../../components/HashtagText";
import { sankofaTheme } from "../../theme/tokens";
import { getCanvasFontStyle } from "../create/CreateScenarioModal";
import { ActionRail } from "./ActionRail";

interface DilemmaCardProps {
  item: DilemmaItem;
  height: number;
  topOffset: number;
  selectedOptionId: string | null;
  liked: boolean;
  saved: boolean;
  commentCount: number;
  onSelectOption: (optionId: string) => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onPressComments: () => void;
  onPressHashtag?: (hashtag: string) => void;
  onPressCreator?: () => void;
}

export function DilemmaCard({
  item,
  height,
  topOffset,
  selectedOptionId,
  liked,
  saved,
  commentCount,
  onSelectOption,
  onToggleLike,
  onToggleSave,
  onPressComments,
  onPressHashtag,
  onPressCreator,
}: DilemmaCardProps) {
  const selectedOption = item.options.find((opt) => opt.id === selectedOptionId) ?? null;
  const customBg = item.canvasStyle?.backgroundColor ?? sankofaTheme.colors.deepNavy;
  const isLightCustom = customBg === "#F4EFE6";
  const promptColor =
    item.canvasStyle?.textColor ?? (isLightCustom ? "#14213D" : sankofaTheme.colors.pureWhite);
  const customFont = item.canvasStyle ? getCanvasFontStyle(item.canvasStyle.fontStyle) : undefined;

  const popScale = useRef(new Animated.Value(1)).current;
  const shakeX = useRef(new Animated.Value(0)).current;
  const xpFloatY = useRef(new Animated.Value(16)).current;
  const xpOpacity = useRef(new Animated.Value(0)).current;

  function handleOptionPress(optionId: string, isBest: boolean) {
    if (selectedOptionId !== null) return;
    onSelectOption(optionId);

    if (isBest) {
      // Gamified spring pop + rising +XP badge
      popScale.setValue(0.95);
      xpFloatY.setValue(14);
      xpOpacity.setValue(1);
      Animated.parallel([
        Animated.spring(popScale, {
          toValue: 1,
          friction: 4,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.timing(xpFloatY, {
          toValue: -26,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(450),
          Animated.timing(xpOpacity, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    } else {
      // Gamified horizontal shake on wrong pick
      Animated.sequence([
        Animated.timing(shakeX, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: -5, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 5, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeX, { toValue: 0, duration: 45, useNativeDriver: true }),
      ]).start();
    }
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: customBg, height, paddingTop: topOffset + 24 },
      ]}
    >
      <View style={styles.mainContent}>
        <Text
          style={[
            styles.eyebrow,
            isLightCustom && { color: sankofaTheme.colors.coralText },
          ]}
        >
          {item.tag}
        </Text>
        <HashtagText
          text={item.prompt}
          style={[styles.prompt, customFont, { color: promptColor }]}
          hashtagColor={isLightCustom ? sankofaTheme.colors.coralText : "#FF9B91"}
          onPressHashtag={onPressHashtag}
        />

        {/* Rising +XP burst */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.xpBurst,
            {
              opacity: xpOpacity,
              transform: [{ translateY: xpFloatY }],
            },
          ]}
        >
          <Text style={styles.xpBurstText}>+{item.xpReward} XP</Text>
        </Animated.View>

        <View style={styles.optionsList}>
          {item.options.map((option) => {
            const isSelected = selectedOptionId === option.id;
            const showResult = selectedOptionId !== null;
            const isCorrectChoice = showResult && option.isBest;
            const isWrongSelected = isSelected && !option.isBest;

            // Solid, tactile fills — zero AI-ish neon green outlines
            let backgroundColor: string = isLightCustom
              ? "rgba(20, 33, 61, 0.08)"
              : "rgba(255, 255, 255, 0.12)";
            let textColor: string = isLightCustom ? "#14213D" : sankofaTheme.colors.pureWhite;

            if (isCorrectChoice) {
              backgroundColor = "#1F8A65";
              textColor = "#FFFFFF";
            } else if (isWrongSelected) {
              backgroundColor = "#D64545";
              textColor = "#FFFFFF";
            }

            const dimmed = showResult && !isCorrectChoice && !isWrongSelected;

            const animTransform = isCorrectChoice
              ? [{ scale: popScale }]
              : isWrongSelected
                ? [{ translateX: shakeX }]
                : [];

            return (
              <Animated.View
                key={option.id}
                style={{
                  opacity: dimmed ? 0.42 : 1,
                  transform: animTransform,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleOptionPress(option.id, option.isBest)}
                  style={({ pressed }) => [
                    styles.optionButton,
                    { backgroundColor },
                    pressed && !showResult && styles.optionPressed,
                  ]}
                >
                  <Text style={[styles.optionText, { color: textColor }]}>{option.label}</Text>
                  {isCorrectChoice && (
                    <Ionicons name="checkmark-circle" size={21} color="#FFFFFF" />
                  )}
                  {isWrongSelected && <Ionicons name="close-circle" size={21} color="#FFFFFF" />}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {selectedOption && (
          <View
            style={[
              styles.takeawayBox,
              {
                backgroundColor: isLightCustom
                  ? "rgba(20, 33, 61, 0.07)"
                  : "rgba(255, 255, 255, 0.09)",
              },
            ]}
          >
            <Text style={styles.takeawayLabel}>
              {selectedOption.isBest
                ? `Nice call · +${item.xpReward} XP · ${item.framework}`
                : item.framework}
            </Text>
            <Text
              style={[
                styles.takeawayText,
                isLightCustom && { color: sankofaTheme.colors.charcoal },
              ]}
            >
              {selectedOption.explanation}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.footerRow}>
        <View style={styles.swipeHint}>
          <Ionicons
            name="chevron-up"
            size={16}
            color={isLightCustom ? sankofaTheme.colors.mutedCharcoal : sankofaTheme.colors.mutedNavy}
          />
          <Text
            style={[
              styles.swipeHintText,
              isLightCustom && { color: sankofaTheme.colors.mutedCharcoal },
            ]}
          >
            Swipe up for next
          </Text>
        </View>

        <View style={styles.railAnchor}>
          <ActionRail
            likes={item.likes}
            comments={commentCount}
            saves={item.saves}
            shares={item.shares}
            liked={liked}
            saved={saved}
            variant={isLightCustom ? "light" : "dark"}
            shareTitle={item.prompt}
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
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingBottom: 18,
    justifyContent: "space-between",
  },
  mainContent: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 52,
  },
  eyebrow: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: sankofaTheme.colors.coralAccent,
    marginBottom: 12,
  },
  prompt: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    ...sankofaTheme.typography.headlineMd,
    marginBottom: 24,
  },
  xpBurst: {
    position: "absolute",
    top: "26%",
    right: 60,
    backgroundColor: "#1F8A65",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: sankofaTheme.radius.full,
    zIndex: 10,
  },
  xpBurstText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  optionsList: {
    gap: 12,
  },
  optionButton: {
    minHeight: sankofaTheme.spacing.optionMin,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  optionPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.88,
  },
  optionText: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "600",
  },
  takeawayBox: {
    marginTop: 18,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  takeawayLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
    color: sankofaTheme.colors.mintAccent,
  },
  takeawayText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: sankofaTheme.colors.silverText,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  swipeHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingBottom: 4,
  },
  swipeHintText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: sankofaTheme.colors.mutedNavy,
  },
  railAnchor: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
});
