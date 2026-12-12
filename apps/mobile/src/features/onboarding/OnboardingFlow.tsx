import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DAILY_GOAL_OPTIONS,
  type BusinessStage,
  type DailyGoalMinutes,
  type FeedCard,
  type Industry,
  type Reward,
  type TeamSize,
  type UpdateProfileRequest,
  type World,
} from "@sankofa/contracts";
import {
  Chip,
  ChipRow,
  Choice,
  ErrorText,
  Field,
  PrimaryButton,
  ProgressBar,
  TextButton,
} from "../../components/ui";
import { useMe, useSession } from "../../app/session";
import { sankofaApi } from "../../services/api/sankofa";
import { sankofaTheme as t } from "../../theme/tokens";
import { usePalette, useThemedStyles, type Palette } from "../../theme/theme";
import { deviceTimeZone, rewardMessage } from "../format";
import { QuizBlock } from "../feed/cards/QuizBlock";
import {
  COMING_SOON,
  formatTime,
  INDUSTRIES,
  REMINDER_TIMES,
  STAGES,
  TEAM_SIZES,
  WORLDS,
} from "./options";

type Step = "profile" | "worlds" | "business" | "goal" | "reminder" | "firstWin";
const STEPS: Step[] = ["profile", "worlds", "business", "goal", "reminder", "firstWin"];

/**
 * Onboarding steps 4–9. Each step saves straight to PATCH /me/profile, so a learner
 * who closes the app resumes where they left off. Everything stays editable later.
 */
export function OnboardingFlow() {
  const styles = useThemedStyles(makeStyles);
  const me = useMe();
  const { setMe, setGamification } = useSession();
  const p = me.profile;

  // Resume at the first unanswered step (decided once, on mount).
  const [step, setStep] = useState<Step>(() => {
    if (!p.firstName) return "profile";
    if (!p.dailyGoalMinutes) return p.industry ? "goal" : "worlds";
    if (!p.reminderTime) return "reminder";
    return "firstWin";
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState(p.firstName ?? "");
  const [country, setCountry] = useState(p.country ?? "Ghana");
  const [city, setCity] = useState(p.city ?? "");
  const [worlds, setWorlds] = useState<World[]>(p.worlds.length ? p.worlds : ["BUSINESS"]);
  const [industry, setIndustry] = useState<Industry | null>(p.industry);
  const [stage, setStage] = useState<BusinessStage | null>(p.businessStage);
  const [team, setTeam] = useState<TeamSize | null>(p.teamSize);
  const [goal, setGoal] = useState<DailyGoalMinutes>(p.dailyGoalMinutes ?? 10);
  const [reminder, setReminder] = useState(p.reminderTime ?? "20:00");

  const index = STEPS.indexOf(step);

  async function save(input: UpdateProfileRequest, next: Step | "done") {
    setBusy(true);
    setError(null);
    try {
      const updated = await sankofaApi.updateProfile(input);
      if (next === "done") setMe(updated);
      else {
        setStep(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.progress}>
          <View style={styles.progressTop}>
            <View style={styles.side}>
              {index > 0 && !busy ? (
                <TextButton
                  label="Back"
                  accessibilityLabel="Back to the previous step"
                  onPress={() => {
                    setError(null);
                    setStep(STEPS[index - 1]!);
                  }}
                />
              ) : null}
            </View>
            <Text style={styles.stepCount}>
              Step {index + 1} of {STEPS.length}
            </Text>
            <View style={styles.side} />
          </View>
          <ProgressBar value={(index + 1) / STEPS.length} color={t.colors.coral} />
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {step === "profile" && (
            <>
              <Title
                text="Let's get to know you"
                sub="Just the basics. You can change these any time."
              />
              <Field
                label="First name"
                value={firstName}
                onChangeText={setFirstName}
                autoComplete="given-name"
              />
              <Field
                label="Country"
                value={country}
                onChangeText={setCountry}
                autoComplete="country"
              />
              <Field label="City or town" value={city} onChangeText={setCity} />
              <PrimaryButton
                label="Continue"
                loading={busy}
                disabled={!firstName.trim() || country.trim().length < 2 || !city.trim()}
                onPress={() =>
                  void save(
                    { firstName: firstName.trim(), country: country.trim(), city: city.trim() },
                    "worlds",
                  )
                }
              />
            </>
          )}

          {step === "worlds" && (
            <>
              <Title text="Pick your world" sub="Choose one or both. More worlds are coming." />
              {WORLDS.map((w) => (
                <Choice
                  key={w.value}
                  label={w.label}
                  note={w.note}
                  selected={worlds.includes(w.value)}
                  onPress={() =>
                    setWorlds((cur) =>
                      cur.includes(w.value) ? cur.filter((x) => x !== w.value) : [...cur, w.value],
                    )
                  }
                />
              ))}
              <Text style={styles.soon}>Coming later: {COMING_SOON.join(", ")}</Text>
              <PrimaryButton
                label="Continue"
                loading={busy}
                disabled={worlds.length === 0}
                onPress={() => void save({ worlds }, "business")}
              />
            </>
          )}

          {step === "business" && (
            <>
              <Title text="About your business" sub="So your feed fits what you do." />
              <Text style={styles.group}>Industry</Text>
              <ChipRow label="Industry">
                {INDUSTRIES.map((o) => (
                  <Chip
                    key={o.value}
                    label={o.label}
                    selected={industry === o.value}
                    onPress={() => setIndustry(o.value)}
                  />
                ))}
              </ChipRow>
              <Text style={styles.group}>Stage</Text>
              <ChipRow label="Stage">
                {STAGES.map((o) => (
                  <Chip
                    key={o.value}
                    label={o.label}
                    selected={stage === o.value}
                    onPress={() => setStage(o.value)}
                  />
                ))}
              </ChipRow>
              <Text style={styles.group}>Team size</Text>
              <ChipRow label="Team size">
                {TEAM_SIZES.map((o) => (
                  <Chip
                    key={o.value}
                    label={o.label}
                    selected={team === o.value}
                    onPress={() => setTeam(o.value)}
                  />
                ))}
              </ChipRow>
              <PrimaryButton
                label="Continue"
                loading={busy}
                disabled={!industry || !stage || !team}
                style={styles.gap}
                onPress={() =>
                  industry && stage && team
                    ? void save({ industry, businessStage: stage, teamSize: team }, "goal")
                    : undefined
                }
              />
            </>
          )}

          {step === "goal" && (
            <>
              <Title text="Set a daily goal" sub="Small and steady wins. Meet it to earn +20 XP." />
              {DAILY_GOAL_OPTIONS.map((m) => (
                <Choice
                  key={m}
                  label={`${m} minutes a day${m === 5 ? " · easy" : m === 10 ? " · steady" : " · serious"}`}
                  selected={goal === m}
                  onPress={() => setGoal(m)}
                />
              ))}
              <PrimaryButton
                label="Continue"
                loading={busy}
                style={styles.gap}
                onPress={() => void save({ dailyGoalMinutes: goal }, "reminder")}
              />
            </>
          )}

          {step === "reminder" && (
            <>
              <Title
                text="When should we remind you?"
                sub="One nudge a day at the time you pick."
              />
              {REMINDER_TIMES.map((time) => (
                <Choice
                  key={time}
                  label={formatTime(time)}
                  selected={reminder === time}
                  onPress={() => setReminder(time)}
                />
              ))}
              <PrimaryButton
                label="Continue"
                loading={busy}
                style={styles.gap}
                onPress={() =>
                  void save({ reminderTime: reminder, timeZone: deviceTimeZone() }, "firstWin")
                }
              />
            </>
          )}

          {step === "firstWin" && (
            <FirstWin
              busy={busy}
              onReward={(r) => setGamification(r.summary)}
              onFinish={() => void save({ completeOnboarding: true }, "done")}
            />
          )}

          <ErrorText message={error} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Step 9: a 30-second story and one question that awards the first XP and starts the streak. */
function FirstWin(props: { busy: boolean; onReward: (r: Reward) => void; onFinish: () => void }) {
  const c = usePalette();
  const styles = useThemedStyles(makeStyles);
  const [card, setCard] = useState<FeedCard | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);

  useEffect(() => {
    sankofaApi
      .getFirstWin()
      .then((c) => {
        setCard(c);
        setAnswered(c.questions.every((q) => q.answered));
      })
      .catch(() => setFailed(true));
  }, []);

  if (failed) {
    return (
      <>
        <Title text="You're all set" sub="Your feed is ready." />
        <PrimaryButton label="Start learning" loading={props.busy} onPress={props.onFinish} />
      </>
    );
  }
  if (!card) return <ActivityIndicator color={c.text} style={{ marginTop: t.spacing.xl }} />;

  const story = card.type === "STORY_TRAILER" ? card.body : null;
  return (
    <>
      <Title text="Your first win" sub="30 seconds. One question. Your streak starts now." />
      <View style={styles.story}>
        <Text style={styles.storyTitle}>{card.title}</Text>
        {story && <Text style={styles.storyHook}>{story.hook}</Text>}
        {story && <Text style={styles.storyText}>{story.text}</Text>}
      </View>
      <QuizBlock
        questions={card.questions}
        onReward={(r) => {
          props.onReward(r);
          const line = rewardMessage(r);
          if (line) setMessage(line);
        }}
        onAllCorrect={() => {
          setAnswered(true);
          // Mark the story done so it doesn't reappear at the top of the feed.
          sankofaApi
            .completeCard(card.id)
            .then((result) => props.onReward(result.reward))
            .catch(() => undefined);
        }}
      />
      {message && <Text style={styles.reward}>{message}</Text>}
      <PrimaryButton
        label={answered ? "Start learning" : "Skip for now"}
        variant={answered ? "coral" : "ghost"}
        loading={props.busy}
        onPress={props.onFinish}
        style={styles.gap}
      />
    </>
  );
}

function Title(props: { text: string; sub: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ marginBottom: t.spacing.lg }}>
      <Text style={styles.title} accessibilityRole="header">
        {props.text}
      </Text>
      <Text style={styles.sub}>{props.sub}</Text>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    progress: { paddingHorizontal: t.spacing.lg, paddingTop: t.spacing.xs },
    progressTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: t.spacing.xs,
    },
    side: { width: 72, minHeight: 44, justifyContent: "center" },
    stepCount: { fontFamily: t.fonts.label, fontSize: 13, color: c.textMuted },
    content: { padding: t.spacing.lg, paddingBottom: t.spacing.xl },
    title: {
      fontFamily: t.fonts.headline,
      fontSize: t.typography.h1,
      color: c.text,
      lineHeight: 34,
    },
    sub: {
      fontFamily: t.fonts.body,
      fontSize: 16,
      color: c.textMuted,
      marginTop: t.spacing.xs,
      lineHeight: 23,
    },
    group: {
      fontFamily: t.fonts.label,
      fontSize: 14,
      color: c.text,
      marginTop: t.spacing.md,
      marginBottom: t.spacing.xs,
    },
    soon: {
      fontFamily: t.fonts.body,
      fontSize: 14,
      color: c.textMuted,
      marginVertical: t.spacing.md,
    },
    gap: { marginTop: t.spacing.md },
    story: {
      backgroundColor: c.inverse,
      borderRadius: t.radius.card,
      padding: t.spacing.md,
      marginBottom: t.spacing.md,
    },
    storyTitle: {
      fontFamily: t.fonts.label,
      color: t.colors.coral,
      fontSize: 13,
      letterSpacing: 0.8,
    },
    storyHook: {
      fontFamily: t.fonts.title,
      color: t.colors.white,
      fontSize: 19,
      marginTop: t.spacing.xs,
      lineHeight: 26,
    },
    storyText: {
      fontFamily: t.fonts.body,
      color: t.colors.offWhite,
      fontSize: 16,
      lineHeight: 24,
      marginTop: t.spacing.sm,
    },
    reward: {
      fontFamily: t.fonts.title,
      color: c.successText,
      fontSize: 16,
      marginTop: t.spacing.sm,
    },
  });
