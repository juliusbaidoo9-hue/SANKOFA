import React, { useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PrimaryButton } from "../../components/ui";
import { HeaderLogo, LogoMark, Slogan } from "../../components/brand";
import { sankofaTheme as t } from "../../theme/tokens";

const SLIDES = [
  {
    title: "Scroll smarter",
    text: "Swap a few minutes of scrolling for short lessons made for people running real businesses.",
  },
  {
    title: "Learn from legends",
    text: "Stories of builders from Ghana, Africa and the world, and what they did when it got hard.",
  },
  {
    title: "Build your business",
    text: "Every card ends with something you can try today. Earn XP, keep your streak, level up.",
  },
];

/** Step 2: three-screen welcome with Skip, plus a guest preview option. */
export function WelcomeCarousel(props: {
  onSignUp: () => void;
  onSignIn: () => void;
  onPreview: () => void;
}) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [height, setHeight] = useState(0);
  const list = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const isLast = index === SLIDES.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <HeaderLogo />
        {!isLast && (
          <Pressable
            accessibilityRole="button"
            onPress={() => list.current?.scrollToIndex({ index: SLIDES.length - 1 })}
            style={styles.skip}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={list}
        style={styles.list}
        onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        data={SLIDES}
        keyExtractor={(s) => s.title}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width, height: height || undefined }]}>
            <View style={styles.mark}>
              <LogoMark size={96} />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.text}>{item.text}</Text>
          </View>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((s, i) => (
          <View key={s.title} style={[styles.dot, i === index && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.actions}>
        <View style={styles.slogan}>
          <Slogan />
        </View>
        <PrimaryButton label="Get started" onPress={props.onSignUp} />
        <View style={styles.links}>
          <Pressable accessibilityRole="button" onPress={props.onPreview} style={styles.preview}>
            <Text style={styles.previewText}>Look around first</Text>
          </Pressable>
          <Text style={styles.linkDivider} accessibilityElementsHidden>
            ·
          </Text>
          <Pressable accessibilityRole="button" onPress={props.onSignIn} style={styles.preview}>
            <Text style={styles.previewText}>I have an account</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: t.colors.navy },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: t.spacing.lg,
    minHeight: 56,
  },
  skip: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "flex-end" },
  skipText: { fontFamily: t.fonts.label, color: t.colors.mutedOnNavy, fontSize: 16 },
  list: { flex: 1 },
  slide: { justifyContent: "center", paddingHorizontal: t.spacing.xl },
  title: { fontFamily: t.fonts.headline, color: t.colors.white, fontSize: 34, lineHeight: 40 },
  text: {
    fontFamily: t.fonts.body,
    color: t.colors.mutedOnNavy,
    fontSize: 18,
    lineHeight: 27,
    marginTop: t.spacing.md,
  },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: t.spacing.lg },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#3A4766" },
  dotActive: { backgroundColor: t.colors.coral, width: 20 },
  actions: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.md },
  slogan: { marginBottom: t.spacing.md },
  mark: { marginBottom: t.spacing.lg },
  links: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: t.spacing.sm,
    marginTop: t.spacing.xs,
  },
  linkDivider: { color: t.colors.mutedOnNavy, fontSize: 16 },
  preview: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  previewText: { fontFamily: t.fonts.label, color: t.colors.offWhite, fontSize: 16 },
});
