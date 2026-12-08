import React, { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeedCard } from "@sankofa/contracts";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";
import { CardView } from "../feed/cards/CardView";

/** Saved cards in the same full-screen swipe as the feed. Works offline from the phone's copy. */
export function SavedCardsViewer(props: {
  cards: FeedCard[];
  startIndex: number;
  onClose: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [height, setHeight] = useState(0);
  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={props.onClose} style={styles.back}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
        <Text style={styles.title}>Saved</Text>
        <View style={styles.back} />
      </View>
      <View
        style={styles.list}
        onLayout={(e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height)}
      >
        {height > 0 && (
          <FlatList
            data={props.cards}
            keyExtractor={(c) => c.id}
            pagingEnabled
            initialScrollIndex={props.startIndex}
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => <CardView card={item} height={height} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.chrome },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: t.spacing.md,
      minHeight: 48,
    },
    back: { minWidth: 64, minHeight: 44, justifyContent: "center" },
    backText: { fontFamily: t.fonts.label, color: t.colors.offWhite, fontSize: 16 },
    title: { fontFamily: t.fonts.title, color: t.colors.white, fontSize: 18 },
    list: { flex: 1 },
  });
