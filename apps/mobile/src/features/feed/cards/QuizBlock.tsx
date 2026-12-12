import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { PublicQuizQuestion, Reward } from "@sankofa/contracts";
import { Choice, ErrorText } from "../../../components/ui";
import { sankofaTheme as t } from "../../../theme/tokens";
import { useThemedStyles, type Palette } from "../../../theme/theme";
import { sankofaApi } from "../../../services/api/sankofa";

type QuestionState =
  | { kind: "open"; wrongPicks: number[] }
  | { kind: "correct"; correctIndex: number; explanation: string };

/**
 * One or more quiz questions with instant feedback. Wrong answers can be retried
 * (first-try bonus vs. later correct). The explanation shows once it's right.
 */
export function QuizBlock(props: {
  questions: PublicQuizQuestion[];
  /** Guests see the question but are asked to sign up to answer. */
  onGuestTap?: () => void;
  onReward?: (reward: Reward) => void;
  onAllCorrect?: () => void;
  dark?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const [states, setStates] = useState<Record<string, QuestionState>>(() =>
    Object.fromEntries(
      props.questions.map((q) => [
        q.id,
        q.answered
          ? {
              kind: "correct",
              correctIndex: q.answered.correctIndex,
              explanation: q.answered.explanation,
            }
          : { kind: "open", wrongPicks: [] },
      ]),
    ),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(questionId: string, index: number) {
    if (props.onGuestTap) {
      props.onGuestTap();
      return;
    }
    setBusy(questionId);
    setError(null);
    try {
      const result = await sankofaApi.answerQuiz(questionId, index);
      props.onReward?.(result.reward);
      const next: QuestionState =
        result.isCorrect && result.correctIndex !== null && result.explanation !== null
          ? { kind: "correct", correctIndex: result.correctIndex, explanation: result.explanation }
          : {
              kind: "open",
              wrongPicks: [
                ...((states[questionId]?.kind === "open" && states[questionId].wrongPicks) || []),
                index,
              ],
            };
      const updated = { ...states, [questionId]: next };
      setStates(updated);
      if (Object.values(updated).every((s) => s.kind === "correct")) props.onAllCorrect?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send your answer.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <View>
      {props.questions.map((q) => {
        const state = states[q.id] ?? { kind: "open", wrongPicks: [] };
        return (
          <View key={q.id} style={styles.question}>
            <Text style={[styles.prompt, props.dark && { color: t.colors.white }]}>{q.prompt}</Text>
            {q.options.map((option, i) => {
              const tone =
                state.kind === "correct" && state.correctIndex === i
                  ? "correct"
                  : state.kind === "open" && state.wrongPicks.includes(i)
                    ? "wrong"
                    : "default";
              return (
                <Choice
                  key={`${q.id}-${i}`}
                  label={option}
                  selected={false}
                  tone={tone}
                  disabled={state.kind === "correct" || busy === q.id || tone === "wrong"}
                  onPress={() => void pick(q.id, i)}
                />
              );
            })}
            {state.kind === "open" && state.wrongPicks.length > 0 && (
              <Text style={[styles.feedback, props.dark && { color: t.colors.mutedOnNavy }]}>
                Not quite. Try another answer.
              </Text>
            )}
            {state.kind === "correct" && (
              <Text style={[styles.explanation, props.dark && { color: t.colors.offWhite }]}>
                {state.explanation}
              </Text>
            )}
          </View>
        );
      })}
      <ErrorText message={error} onDark={props.dark} />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    question: { marginTop: t.spacing.sm },
    prompt: {
      fontFamily: t.fonts.title,
      fontSize: 18,
      color: c.text,
      marginBottom: t.spacing.sm,
      lineHeight: 25,
    },
    feedback: { fontFamily: t.fonts.body, fontSize: 15, color: c.textMuted, marginTop: 4 },
    explanation: {
      fontFamily: t.fonts.body,
      fontSize: 15,
      color: c.text,
      lineHeight: 22,
      marginTop: t.spacing.xs,
    },
  });
