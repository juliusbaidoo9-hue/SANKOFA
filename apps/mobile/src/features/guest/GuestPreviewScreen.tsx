import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { FeedCard } from "@sankofa/contracts";
import { PrimaryButton, TextButton } from "../../components/ui";
import { sankofaApi } from "../../services/api/sankofa";
import { Slogan } from "../../components/brand";
import { sankofaTheme as t } from "../../theme/tokens";
import { CardView } from "../feed/cards/CardView";

/** Guests can swipe up to 3 cards, then are asked to sign up. */
export function GuestPreviewScreen(props: { onSignUp: () => void; onBack: () => void }) {
  const [cards, setCards] = useState<FeedCard[] | null>(null);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    sankofaApi
      .getGuestPreview()
      .then((page) => setCards(page.cards))
      .catch((e: unknown) =>
        setError(e instanceof Error ? e.message : "Couldn't load the preview."),
      );
  }, []);

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TextButton label="Back" color={t.colors.offWhite} onPress={props.onBack} />
        <Text style={styles.counter}>
          {cards && index < cards.length ? `Preview · ${index + 1} of ${cards.length}` : "Preview"}
        </Text>
        <TextButton label="Sign up" color={t.colors.coral} align="right" onPress={props.onSignUp} />
      </View>
      <View style={styles.feed} onLayout={onLayout}>
        {!cards && !error && <ActivityIndicator style={styles.center} color={t.colors.offWhite} />}
        {error && (
          <View style={styles.center}>
            <Text style={styles.text}>{error}</Text>
            <PrimaryButton label="Sign up" onPress={props.onSignUp} style={styles.button} />
          </View>
        )}
        {cards && height > 0 && (
          <FlatList
            data={[
              ...cards.map((c) => ({ key: c.id, card: c as FeedCard | null })),
              { key: "end", card: null },
            ]}
            keyExtractor={(i) => i.key}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
            onMomentumScrollEnd={(e) =>
              setIndex(Math.round(e.nativeEvent.contentOffset.y / height))
            }
            renderItem={({ item }) =>
              item.card ? (
                <CardView card={item.card} height={height} guest={{ onSignUp: props.onSignUp }} />
              ) : (
                <View style={[styles.center, { height }]}>
                  <Text style={styles.title}>Like what you see?</Text>
                  <Text style={styles.text}>
                    Sign up free to answer quizzes, save cards, earn XP and keep your streak.
                  </Text>
                  <View style={styles.slogan}>
                    <Slogan />
                  </View>
                  <PrimaryButton
                    label="Sign up free"
                    onPress={props.onSignUp}
                    style={styles.button}
                  />
                </View>
              )
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.navy },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: t.spacing.lg,
    minHeight: 48,
  },
  counter: { fontFamily: t.fonts.label, color: t.colors.mutedOnNavy, fontSize: 14 },
  feed: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: t.spacing.lg },
  title: {
    fontFamily: t.fonts.headline,
    color: t.colors.white,
    fontSize: t.typography.h1,
    textAlign: "center",
  },
  text: {
    fontFamily: t.fonts.body,
    color: t.colors.mutedOnNavy,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
    marginTop: t.spacing.sm,
  },
  slogan: { marginTop: t.spacing.lg },
  button: { marginTop: t.spacing.lg, alignSelf: "stretch" },
});
