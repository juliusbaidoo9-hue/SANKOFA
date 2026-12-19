import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { requestPushPermission } from "../../services/notifications/pushPermissions";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

const WORLDS = ["Business", "Finance"] as const;
const DAILY_GOALS = ["5 mins / day", "10 mins / day", "15 mins / day", "30 mins / day"] as const;

interface OnboardingModalProps {
  visible: boolean;
  initialWorlds: string[];
  initialDailyGoal: string;
  onComplete: (result: { worlds: string[]; dailyGoal: string }) => void;
}

export function OnboardingModal({
  visible,
  initialWorlds,
  initialDailyGoal,
  onComplete,
}: OnboardingModalProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [step, setStep] = useState<1 | 2>(1);
  const [worlds, setWorlds] = useState<string[]>(
    initialWorlds.length > 0 ? initialWorlds : ["Business", "Finance"],
  );
  const [dailyGoal, setDailyGoal] = useState(initialDailyGoal || "10 mins / day");
  const [notifEnabled, setNotifEnabled] = useState(false);

  function toggleWorld(world: string) {
    setWorlds((prev) => {
      if (prev.includes(world)) {
        return prev.length > 1 ? prev.filter((w) => w !== world) : prev;
      }
      return [...prev, world];
    });
  }

  async function handleEnableReminders() {
    const status = await requestPushPermission();
    setNotifEnabled(status === "granted");
  }

  function handleFinish() {
    setStep(1);
    onComplete({ worlds, dailyGoal });
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleFinish}>
      <View
        style={[
          styles.root,
          {
            backgroundColor: palette.canvas,
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
      >
        {/* Step indicator */}
        <View style={styles.progressRow}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: palette.coral },
            ]}
          />
          <View
            style={[
              styles.progressBar,
              { backgroundColor: step === 2 ? palette.coral : palette.border },
            ]}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
        >
          {step === 1 ? (
            <>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Personalize your Feed
              </Text>
              <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                Pick your worlds and daily learning pace. You can change these anytime in Settings.
              </Text>

              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>MY WORLDS</Text>
              <View style={styles.chipsRow}>
                {WORLDS.map((w) => {
                  const selected = worlds.includes(w);
                  return (
                    <Pressable
                      key={w}
                      onPress={() => toggleWorld(w)}
                      style={[
                        styles.worldChip,
                        {
                          backgroundColor: selected ? palette.ctaBg : palette.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.worldChipText,
                          { color: selected ? palette.ctaText : palette.textPrimary },
                        ]}
                      >
                        {w}
                      </Text>
                      {selected && (
                        <Ionicons name="checkmark" size={16} color={palette.ctaText} />
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.sectionLabel, { color: palette.textMuted, marginTop: 22 }]}>
                DAILY GOAL
              </Text>
              <View style={styles.goalList}>
                {DAILY_GOALS.map((goal) => {
                  const selected = goal === dailyGoal;
                  return (
                    <Pressable
                      key={goal}
                      onPress={() => setDailyGoal(goal)}
                      style={[
                        styles.goalRow,
                        {
                          backgroundColor: selected ? palette.ctaBg : palette.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.goalText,
                          { color: selected ? palette.ctaText : palette.textPrimary },
                        ]}
                      >
                        {goal}
                      </Text>
                      <Ionicons
                        name={selected ? "checkmark-circle" : "ellipse-outline"}
                        size={20}
                        color={selected ? palette.ctaText : palette.textMuted}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                Quick gestures
              </Text>
              <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                Built to feel effortless in one hand.
              </Text>

              <View style={styles.tipsList}>
                {[
                  {
                    icon: "swap-vertical-outline" as const,
                    title: "Swipe up & down",
                    copy: "Move seamlessly between Video Stories, Dilemmas, and Daily Pulses.",
                  },
                  {
                    icon: "swap-horizontal-outline" as const,
                    title: "Swipe left & right",
                    copy: "Glide between Business, Finance, and For You channels.",
                  },
                  {
                    icon: "heart-outline" as const,
                    title: "Double-tap to like",
                    copy: "Single-tap pauses a video; double-tap likes it instantly.",
                  },
                  {
                    icon: "add-circle-outline" as const,
                    title: "Tap + to share a dilemma",
                    copy: "Style a custom canvas, add optional quiz choices, or save as draft.",
                  },
                ].map((tip) => (
                  <View
                    key={tip.title}
                    style={[styles.tipRow, { backgroundColor: palette.surfaceAlt }]}
                  >
                    <View style={[styles.tipIcon, { backgroundColor: palette.surface }]}>
                      <Ionicons name={tip.icon} size={20} color={palette.coral} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.tipTitle, { color: palette.textPrimary }]}>
                        {tip.title}
                      </Text>
                      <Text style={[styles.tipCopy, { color: palette.textMuted }]}>
                        {tip.copy}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              <Pressable
                onPress={() => void handleEnableReminders()}
                style={[styles.notifCard, { backgroundColor: palette.surfaceAlt }]}
              >
                <Ionicons
                  name={notifEnabled ? "notifications" : "notifications-outline"}
                  size={20}
                  color={notifEnabled ? palette.mint : palette.coral}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.tipTitle, { color: palette.textPrimary }]}>
                    {notifEnabled ? "Daily reminders enabled" : "Turn on daily streak reminders"}
                  </Text>
                  <Text style={[styles.tipCopy, { color: palette.textMuted }]}>
                    Get a gentle nudge for your {dailyGoal} goal.
                  </Text>
                </View>
                {notifEnabled && (
                  <Ionicons name="checkmark-circle" size={20} color={palette.mint} />
                )}
              </Pressable>
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step === 2 && (
            <Pressable
              onPress={() => setStep(1)}
              style={[styles.backPill, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[styles.backPillText, { color: palette.textPrimary }]}>Back</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => (step === 1 ? setStep(2) : handleFinish())}
            style={[styles.primaryBtn, { backgroundColor: sankofaTheme.colors.coralAccent }]}
          >
            <Text style={styles.primaryBtnText}>
              {step === 1 ? "Continue" : "Start Learning"}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
  },
  progressRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 24,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  body: {
    paddingBottom: 24,
  },
  title: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
    marginBottom: 24,
  },
  sectionLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  chipsRow: {
    flexDirection: "row",
    gap: 10,
  },
  worldChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
  },
  worldChipText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  goalList: {
    gap: 10,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    minHeight: 50,
    borderRadius: 12,
  },
  goalText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  tipsList: {
    gap: 10,
    marginBottom: 16,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 14,
  },
  tipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  tipTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  tipCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  notifCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 12,
  },
  backPill: {
    paddingHorizontal: 20,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  backPillText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  primaryBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
