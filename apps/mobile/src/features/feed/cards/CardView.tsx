import React, { useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import type { FeedCard, Reward } from "@sankofa/contracts";
import { Choice, ErrorText, PrimaryButton } from "../../../components/ui";
import { sankofaTheme as t } from "../../../theme/tokens";
import { useThemedStyles, type Palette } from "../../../theme/theme";
import { sankofaApi } from "../../../services/api/sankofa";
import { CARD_TYPE_NAMES, shareText } from "../../format";
import { useSession } from "../../../app/session";
import { cardCache } from "../../../services/offline/storage";
import { CardPhoto } from "./CardPhoto";
import { QuizBlock } from "./QuizBlock";
import { ReportSheet } from "./ReportSheet";
import { StoryVideo } from "./StoryVideo";

/** Width kept clear on the right of every card for the Like / Save / Share rail. */
const RAIL_WIDTH = 72;

export interface CardViewProps {
  card: FeedCard;
  height: number;
  /** Guest preview: no actions, answering prompts sign-up. */
  guest?: { onSignUp: () => void };
  onReward?: (reward: Reward) => void;
  onCompleted?: (cardId: string) => void;
  /** True while this card fills the screen in the main feed (drives video autoplay). */
  active?: boolean;
}

/**
 * One full-screen card in the vertical feed. Every type shares the same frame
 * (label, title, body, actions) so learning units never feel like a separate app.
 */
export function CardView(props: CardViewProps) {
  const styles = useThemedStyles(makeStyles);
  const { card } = props;
  const [completed, setCompleted] = useState(card.viewer?.completed ?? false);
  const [liked, setLiked] = useState(card.viewer?.liked ?? false);
  const [saved, setSaved] = useState(card.viewer?.saved ?? false);
  const [busy, setBusy] = useState(false);
  const { state: session } = useSession();
  const userId = session.status === "signedIn" ? session.me.id : null;
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState(false);
  const dark = card.type === "STORY_TRAILER" || card.type === "DAILY_PULSE";

  async function complete(choiceIndex?: number) {
    if (props.guest) return props.guest.onSignUp();
    setBusy(true);
    setError(null);
    try {
      const result = await sankofaApi.completeCard(
        card.id,
        choiceIndex === undefined ? {} : { choiceIndex },
      );
      setCompleted(true);
      props.onReward?.(result.reward);
      props.onCompleted?.(card.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save your progress.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(flag: "liked" | "saved") {
    if (props.guest) return props.guest.onSignUp();
    const next = flag === "liked" ? !liked : !saved;
    if (flag === "liked") setLiked(next);
    else setSaved(next);
    try {
      await sankofaApi.setInteraction(card.id, { [flag]: next });
      // Keep the offline copy of saved cards in step.
      if (flag === "saved" && userId)
        void cardCache.setSaved(userId, card, next).catch(() => undefined);
    } catch {
      if (flag === "liked") setLiked(!next);
      else setSaved(!next);
    }
  }

  function share() {
    const line =
      card.type === "SKILL_BITE"
        ? `Try this today: ${card.body.tryThisToday}`
        : card.type === "DAILY_PULSE"
          ? card.body.headline
          : card.type === "STORY_TRAILER"
            ? card.body.hook
            : card.type === "DILEMMA"
              ? card.body.scenario
              : card.type === "FRAMEWORK"
                ? card.body.name
                : (card.questions[0]?.prompt ?? "");
    void Share.share({ message: shareText(card.title, line) });
  }

  return (
    <View style={[styles.card, { height: props.height }, dark ? styles.dark : styles.light]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        <Text style={[styles.eyebrow, dark && { color: t.colors.coral }]}>
          {CARD_TYPE_NAMES[card.type].toUpperCase()}
        </Text>
        <Text style={[styles.title, dark && { color: t.colors.white }]} accessibilityRole="header">
          {card.title}
        </Text>

        {card.image ? <CardPhoto image={card.image} dark={dark} /> : null}

        <CardBody
          card={card}
          dark={dark}
          completed={completed}
          busy={busy}
          onComplete={complete}
          guest={props.guest}
          onReward={props.onReward}
          active={props.active}
        />

        {completed && (
          <Text
            style={[styles.done, dark && { color: t.colors.mint }]}
            accessibilityLabel="Card done"
          >
            ✓ Done
          </Text>
        )}
        <ErrorText message={error} onDark={dark} />

        {card.source && (
          <Text style={[styles.meta, dark && styles.metaDark]}>Source: {card.source.name}</Text>
        )}
        {card.disclaimer && (
          <Text style={[styles.meta, dark && styles.metaDark]}>{card.disclaimer}</Text>
        )}
        {props.guest ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setReporting(true)}
            hitSlop={8}
            style={({ pressed }) => [styles.report, pressed && { opacity: 0.7 }]}
          >
            <Text style={[styles.meta, styles.reportText, dark && styles.metaDark]}>
              Report a mistake
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <View style={styles.rail} pointerEvents="box-none">
        <RailButton
          glyph={liked ? "♥" : "♡"}
          label={liked ? "Liked" : "Like"}
          active={liked}
          dark={dark}
          onPress={() => void toggle("liked")}
        />
        <RailButton
          glyph={saved ? "★" : "☆"}
          label={saved ? "Saved" : "Save"}
          active={saved}
          dark={dark}
          onPress={() => void toggle("saved")}
        />
        <RailButton glyph="↗" label="Share" active={false} dark={dark} onPress={share} />
      </View>
      <ReportSheet
        cardId={card.id}
        cardTitle={card.title}
        visible={reporting}
        onClose={() => setReporting(false)}
      />
    </View>
  );
}

/**
 * TikTok-style side rail button: a round target with a glyph and a small label
 * under it. On, it fills Coral with a Navy glyph (brand rule for Coral fills).
 */
function RailButton(props: {
  glyph: string;
  label: string;
  active: boolean;
  dark: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ selected: props.active }}
      onPress={props.onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.railItem, pressed && { opacity: 0.7 }]}
    >
      <View
        style={[
          styles.railCircle,
          props.dark && styles.railCircleDark,
          props.active && styles.railCircleActive,
        ]}
      >
        <Text
          style={[
            styles.railGlyph,
            props.dark && { color: t.colors.white },
            props.active && { color: t.colors.navy },
          ]}
        >
          {props.glyph}
        </Text>
      </View>
      <Text style={[styles.railLabel, props.dark && { color: t.colors.offWhite }]}>
        {props.label}
      </Text>
    </Pressable>
  );
}

function CardBody(props: {
  card: FeedCard;
  dark: boolean;
  completed: boolean;
  busy: boolean;
  onComplete: (choiceIndex?: number) => Promise<void> | void;
  guest?: { onSignUp: () => void };
  onReward?: (reward: Reward) => void;
  active?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { card, dark, completed, busy } = props;
  const textStyle = [styles.body, dark && { color: t.colors.offWhite }];
  const doneButton = (label: string) =>
    completed ? null : (
      <PrimaryButton
        label={label}
        onPress={() => void props.onComplete()}
        loading={busy}
        style={styles.cta}
      />
    );
  const quiz =
    card.questions.length > 0 ? (
      <QuizBlock
        questions={card.questions}
        dark={dark}
        onGuestTap={props.guest?.onSignUp}
        onReward={props.onReward}
        onAllCorrect={() => {
          if (!completed) void props.onComplete();
        }}
      />
    ) : null;

  switch (card.type) {
    case "DAILY_PULSE":
      return (
        <View>
          <Text style={[styles.headline, { color: t.colors.white }]}>{card.body.headline}</Text>
          <Text style={textStyle}>{card.body.text}</Text>
          <Text style={[styles.label, { color: t.colors.coral }]}>Why it matters</Text>
          <Text style={textStyle}>{card.body.whyItMatters}</Text>
          {quiz}
          {doneButton("Got it")}
        </View>
      );
    case "STORY_TRAILER":
      return (
        <View>
          {card.body.mediaUrl ? (
            <StoryVideo url={card.body.mediaUrl} title={card.title} active={props.active} />
          ) : null}
          <Text style={[styles.headline, { color: t.colors.white }]}>{card.body.hook}</Text>
          <Text style={textStyle}>{card.body.text}</Text>
          {quiz}
          {card.questions.length === 0 && doneButton("Got it")}
        </View>
      );
    case "SKILL_BITE":
      return (
        <SkillBite
          card={card}
          completed={completed}
          busy={busy}
          onComplete={() => props.onComplete()}
        />
      );
    case "FRAMEWORK":
      return (
        <View>
          <Text style={styles.headline}>{card.body.name}</Text>
          {card.body.steps.map((s, i) => (
            <View key={s.label} style={styles.step}>
              <Text style={styles.stepNum}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepLabel}>{s.label}</Text>
                <Text style={styles.body}>{s.text}</Text>
              </View>
            </View>
          ))}
          {card.body.example && (
            <Text style={[styles.body, styles.example]}>{card.body.example}</Text>
          )}
          {quiz}
          {doneButton("Got it")}
        </View>
      );
    case "QUIZ":
      return (
        <View>
          {card.body.intro && <Text style={styles.body}>{card.body.intro}</Text>}
          {quiz}
        </View>
      );
    case "DILEMMA":
      return (
        <Dilemma
          card={card}
          completed={completed}
          busy={busy}
          onChoose={(i) => props.onComplete(i)}
        />
      );
  }
}

function SkillBite(props: {
  card: Extract<FeedCard, { type: "SKILL_BITE" }>;
  completed: boolean;
  busy: boolean;
  onComplete: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const slideWidth = width - t.spacing.lg * 2 - RAIL_WIDTH;
  const [index, setIndex] = useState(0);
  const list = React.useRef<FlatList<(typeof props.card.body.slides)[number]>>(null);
  const slides = props.card.body.slides;
  const onLast = index >= slides.length - 1;

  return (
    <View>
      <FlatList
        ref={list}
        data={slides}
        getItemLayout={(_, i) => ({ length: slideWidth, offset: slideWidth * i, index: i })}
        keyExtractor={(s) => s.heading}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width: slideWidth }}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / slideWidth))
        }
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: slideWidth }]}>
            <Text style={styles.slideHeading}>{item.heading}</Text>
            <Text style={styles.body}>{item.text}</Text>
          </View>
        )}
      />
      <View style={styles.slideNav}>
        <Text style={styles.counter}>
          {index + 1} / {slides.length}
        </Text>
        {!onLast && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next slide"
            onPress={() => {
              const next = Math.min(index + 1, slides.length - 1);
              list.current?.scrollToIndex({ index: next });
              setIndex(next);
            }}
            style={styles.next}
          >
            <Text style={styles.nextText}>Next</Text>
          </Pressable>
        )}
      </View>
      {onLast && (
        <View style={styles.tryBox}>
          <Text style={styles.label}>Try this today</Text>
          <Text style={styles.body}>{props.card.body.tryThisToday}</Text>
        </View>
      )}
      {onLast && !props.completed && (
        <PrimaryButton
          label="I'll try it"
          onPress={props.onComplete}
          loading={props.busy}
          style={styles.cta}
        />
      )}
    </View>
  );
}

function Dilemma(props: {
  card: Extract<FeedCard, { type: "DILEMMA" }>;
  completed: boolean;
  busy: boolean;
  onChoose: (index: number) => Promise<void> | void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [choice, setChoice] = useState<number | null>(null);
  const picked = choice === null ? null : props.card.body.choices[choice];
  return (
    <View>
      <Text style={styles.body}>{props.card.body.scenario}</Text>
      <View style={{ marginTop: t.spacing.sm }}>
        {props.card.body.choices.map((c, i) => (
          <Choice
            key={c.text}
            label={c.text}
            selected={choice === i}
            disabled={choice !== null || props.busy}
            onPress={() => {
              setChoice(i);
              void props.onChoose(i);
            }}
          />
        ))}
      </View>
      {picked && (
        <View style={styles.tryBox}>
          <Text style={styles.body}>{picked.reveal}</Text>
          <Text style={[styles.label, { marginTop: t.spacing.sm }]}>The takeaway</Text>
          <Text style={styles.body}>{props.card.body.frameworkTakeaway}</Text>
        </View>
      )}
      {!picked && props.completed && (
        <Text style={[styles.body, styles.example]}>{props.card.body.frameworkTakeaway}</Text>
      )}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: { width: "100%", paddingHorizontal: t.spacing.lg },
    light: { backgroundColor: c.bg },
    report: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
    reportText: { textDecorationLine: "underline" },
    dark: { backgroundColor: t.colors.navy },
    scroll: {
      paddingTop: t.spacing.xl,
      // Leave room for the side rail so text never runs under it.
      paddingRight: RAIL_WIDTH,
      paddingBottom: t.spacing.xl,
      flexGrow: 1,
      justifyContent: "center",
    },
    eyebrow: {
      fontFamily: t.fonts.label,
      fontSize: 12,
      letterSpacing: 1.2,
      color: c.accentText,
      marginBottom: t.spacing.xs,
    },
    title: {
      fontFamily: t.fonts.headline,
      fontSize: t.typography.h1,
      color: c.text,
      lineHeight: 34,
      marginBottom: t.spacing.md,
    },
    headline: {
      fontFamily: t.fonts.title,
      fontSize: 20,
      color: c.text,
      lineHeight: 27,
      marginBottom: t.spacing.sm,
    },
    body: { fontFamily: t.fonts.body, fontSize: 17, lineHeight: 26, color: c.text },
    label: {
      fontFamily: t.fonts.label,
      fontSize: 13,
      letterSpacing: 0.8,
      color: c.text,
      marginTop: t.spacing.md,
      marginBottom: 4,
    },
    step: { flexDirection: "row", gap: t.spacing.sm, marginBottom: t.spacing.sm },
    stepNum: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: c.inverse,
      color: t.colors.white,
      textAlign: "center",
      lineHeight: 28,
      fontFamily: t.fonts.title,
      fontSize: 14,
      overflow: "hidden",
    },
    stepLabel: { fontFamily: t.fonts.title, fontSize: 16, color: c.text },
    example: { marginTop: t.spacing.sm, color: c.textMuted },
    slide: { paddingRight: t.spacing.md },
    slideHeading: {
      fontFamily: t.fonts.title,
      fontSize: 20,
      color: c.text,
      marginBottom: t.spacing.xs,
    },
    slideNav: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: t.spacing.xs,
    },
    counter: { fontFamily: t.fonts.body, fontSize: 13, color: c.textMuted },
    next: { minHeight: 44, minWidth: 64, alignItems: "flex-end", justifyContent: "center" },
    nextText: { fontFamily: t.fonts.title, fontSize: 16, color: c.accentText },
    tryBox: {
      backgroundColor: c.surface,
      borderRadius: t.radius.card,
      padding: t.spacing.md,
      marginTop: t.spacing.md,
    },
    cta: { marginTop: t.spacing.lg },
    meta: {
      fontFamily: t.fonts.body,
      fontSize: 13,
      color: c.textMuted,
      marginTop: t.spacing.md,
      lineHeight: 19,
    },
    metaDark: { color: t.colors.mutedOnNavy },
    rail: {
      position: "absolute",
      right: t.spacing.sm,
      bottom: t.spacing.lg,
      width: RAIL_WIDTH - t.spacing.xs,
      alignItems: "center",
      gap: t.spacing.md,
    },
    railItem: { alignItems: "center", minWidth: 48 },
    railCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
    },
    railCircleDark: { backgroundColor: "#16325C", borderColor: "#2E4468" },
    railCircleActive: { backgroundColor: t.colors.coral, borderColor: t.colors.coral },
    railGlyph: { fontSize: 22, color: c.text, lineHeight: 26 },
    railLabel: { fontFamily: t.fonts.label, fontSize: 12, color: c.text, marginTop: 4 },
    done: {
      fontFamily: t.fonts.label,
      fontSize: 14,
      color: c.successText,
      marginTop: t.spacing.md,
    },
  });
