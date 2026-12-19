import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { sankofaTheme } from "../theme/tokens";

export type AppTab = "feed" | "learn" | "play" | "me";

interface BottomNavBarProps {
  activeTab: AppTab;
  variant?: "dark" | "light";
  onSelectTab: (tab: AppTab) => void;
  onPressCreate: () => void;
}

export function BottomNavBar({
  activeTab,
  variant = "dark",
  onSelectTab,
  onPressCreate,
}: BottomNavBarProps) {
  const insets = useSafeAreaInsets();
  const isLight = variant === "light";

  const backgroundColor = isLight ? sankofaTheme.colors.warmOffWhite : sankofaTheme.colors.darkCanvas;
  const borderColor = isLight ? sankofaTheme.colors.lightBorder : sankofaTheme.colors.darkBorder;
  const inactiveColor = isLight ? sankofaTheme.colors.mutedCharcoal : sankofaTheme.colors.coolGrey;
  const activeColor = sankofaTheme.colors.coralAccent;

  const renderTab = (
    tab: AppTab,
    label: string,
    icon: keyof typeof Ionicons.glyphMap,
    activeIcon: keyof typeof Ionicons.glyphMap,
  ) => {
    const isActive = activeTab === tab;
    const color = isActive ? activeColor : inactiveColor;

    return (
      <Pressable
        key={tab}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        onPress={() => onSelectTab(tab)}
        style={styles.tabItem}
      >
        <Ionicons name={isActive ? activeIcon : icon} size={22} color={color} />
        <Text style={[styles.tabLabel, { color }]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor,
          borderTopColor: borderColor,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {renderTab("feed", "Feed", "play-circle-outline", "play-circle")}
      {renderTab("learn", "Learn", "book-outline", "book")}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Post a business scenario"
        onPress={onPressCreate}
        style={({ pressed }) => [styles.createWrapper, pressed && styles.pressed]}
      >
        <View
          style={[
            styles.createButton,
            {
              backgroundColor: isLight
                ? sankofaTheme.colors.deepNavy
                : sankofaTheme.colors.pureWhite,
            },
          ]}
        >
          <Ionicons
            name="add"
            size={22}
            color={isLight ? sankofaTheme.colors.pureWhite : sankofaTheme.colors.darkCanvas}
          />
        </View>
      </Pressable>

      {renderTab("play", "Play", "flash-outline", "flash")}
      {renderTab("me", "Me", "person-outline", "person")}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    minHeight: sankofaTheme.spacing.navHeight,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: sankofaTheme.spacing.tapMin,
    gap: 3,
  },
  tabLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 11,
    fontWeight: "600",
  },
  createWrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: sankofaTheme.spacing.tapMin,
  },
  createButton: {
    width: 42,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.8,
  },
});
