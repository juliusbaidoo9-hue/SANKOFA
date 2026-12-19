import React, { useRef, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MOCK_PROFILE } from "../../data/mockFeed";
import {
  CHOP_BAR_SIMULATOR_TURNS,
  GUESS_BUSINESS_ROUNDS,
  WEEKLY_LEADERBOARD,
  type LeaderboardEntry,
  type SimulatorChoice,
} from "../../data/mockLearnPlay";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

function getRankBadgeColor(rank: number): string {
  if (rank === 1) return "#D99B26";
  if (rank === 2) return "#7E8A9A";
  if (rank === 3) return "#B87333";
  return "#475569";
}

function getInitials(name: string): string {
  const clean = name.replace(/\s*\(.*?\)\s*/g, "").trim();
  const parts = clean.split(/\s+/);
  return parts
    .map((p) => p[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

type PlayTab = "scenarios" | "leaderboard";
type PlayModal = "none" | "simulator" | "guess";

interface PlayScreenProps {
  onEarnXp: (amount: number) => void;
  onPressLeaderProfile?: (entry: LeaderboardEntry) => void;
  onRequireAuth?: (reason: string, action: () => void) => void;
}

export function PlayScreen({
  onEarnXp,
  onPressLeaderProfile,
  onRequireAuth,
}: PlayScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: rawWindowWidth } = useWindowDimensions();
  const { palette } = useAppTheme();
  const [viewportWidth, setViewportWidth] = useState(Math.min(rawWindowWidth, 430));
  const [activeTab, setActiveTab] = useState<PlayTab>("scenarios");
  const [activeModal, setActiveModal] = useState<PlayModal>("none");
  const pagerRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  function handleLayout(event: LayoutChangeEvent) {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== viewportWidth) {
      setViewportWidth(nextWidth);
    }
  }

  function handleStartMode(mode: PlayModal, label: string) {
    if (onRequireAuth) {
      onRequireAuth(`Sign in to play ${label}`, () => setActiveModal(mode));
    } else {
      setActiveModal(mode);
    }
  }
  function handleSelectTab(tab: PlayTab) {
    setActiveTab(tab);
    pagerRef.current?.scrollTo({ x: tab === "scenarios" ? 0 : viewportWidth, animated: true });
  }

  function handlePagerEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const pageIndex = Math.round(event.nativeEvent.contentOffset.x / Math.max(viewportWidth, 1));
    setActiveTab(pageIndex === 1 ? "leaderboard" : "scenarios");
  }

  return (
    <View
      onLayout={handleLayout}
      style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top + 8 }]}
    >
      {/* Centered Top Tabs (Scenarios · Leaderboard) — swipeable left/right */}
      <View style={[styles.topTabs, { borderBottomColor: palette.border }]}>
        {(
          [
            { id: "scenarios", label: "Scenarios" },
            { id: "leaderboard", label: "Leaderboard" },
          ] as const
        ).map((tab) => {
          const isSelected = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              onPress={() => handleSelectTab(tab.id)}
              style={[
                styles.topTabBtn,
                isSelected && { borderBottomColor: palette.textPrimary },
              ]}
            >
              <Text
                style={[
                  styles.topTabLabel,
                  { color: isSelected ? palette.textPrimary : palette.textMuted },
                  isSelected && styles.topTabLabelActive,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handlePagerEnd}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {/* Page 0: Scenarios */}
        <ScrollView
          style={{ width: viewportWidth }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Borderless solid featured scenario */}
          <Pressable
            onPress={() => handleStartMode("simulator", "Business Simulator")}
            style={({ pressed }) => [
              styles.featuredBanner,
              { backgroundColor: palette.surfaceAlt },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.eyebrow, { color: palette.coralText }]}>
              SIMULATOR · +100 XP
            </Text>
            <Text style={[styles.featuredTitle, { color: palette.textPrimary }]}>
              Open a Chop Bar in Osu
            </Text>
            <Text style={[styles.featuredCopy, { color: palette.textSecondary }]}>
              Start with GHC 15,000. Navigate rent, supplier spikes, and cash flow month by month.
            </Text>
            <View style={styles.ctaRow}>
              <View style={[styles.playBtn, { backgroundColor: palette.ctaBg }]}>
                <Ionicons name="play" size={14} color={palette.ctaText} />
                <Text style={[styles.playBtnText, { color: palette.ctaText }]}>Play Scenario</Text>
              </View>
            </View>
          </Pressable>

          {/* Flat borderless challenge rows */}
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>MORE MODES</Text>

          <Pressable
            onPress={() => handleStartMode("guess", "Guess the Business")}
            style={({ pressed }) => [styles.flatRow, pressed && styles.pressed]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Guess the Business
              </Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                Clues reveal a famous African company · fewer clues = more XP
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
          </Pressable>

          <View style={[styles.hairline, { backgroundColor: palette.border }]} />

          <View style={[styles.flatRow, styles.disabledRow]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                Live Quiz Battle
              </Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                Fridays at 8 PM · Real-time timed quiz
              </Text>
            </View>
            <View style={[styles.soonChip, { backgroundColor: palette.chipBg }]}>
              <Text style={[styles.soonChipText, { color: palette.chipText }]}>Soon</Text>
            </View>
          </View>

          <View style={[styles.hairline, { backgroundColor: palette.border }]} />

          <View style={[styles.flatRow, styles.disabledRow]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Duel a Friend</Text>
              <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                5-question head-to-head challenge
              </Text>
            </View>
            <View style={[styles.soonChip, { backgroundColor: palette.chipBg }]}>
              <Text style={[styles.soonChipText, { color: palette.chipText }]}>Soon</Text>
            </View>
          </View>
        </ScrollView>

        {/* Page 1: Leaderboard */}
        <ScrollView
          style={{ width: viewportWidth }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
            THIS WEEK · GHANA
          </Text>

          {WEEKLY_LEADERBOARD.map((entry, idx) => (
            <View key={entry.rank}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View ${entry.name}'s profile`}
                onPress={() => onPressLeaderProfile?.(entry)}
                style={({ pressed }) => [
                  styles.leaderRow,
                  entry.isYou && {
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.leaderAvatarWrap}>
                  {entry.isYou ? (
                    <Image source={MOCK_PROFILE.avatar} style={styles.leaderAvatarImg} />
                  ) : (
                    <View
                      style={[
                        styles.leaderAvatarCircle,
                        { backgroundColor: palette.surfaceAlt },
                      ]}
                    >
                      <Text style={[styles.leaderAvatarInitials, { color: palette.textPrimary }]}>
                        {getInitials(entry.name)}
                      </Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.rankBadge,
                      {
                        backgroundColor: getRankBadgeColor(entry.rank),
                        borderColor: entry.isYou ? palette.surfaceAlt : palette.canvas,
                      },
                    ]}
                  >
                    <Text style={styles.rankBadgeText}>{entry.rank}</Text>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.leaderName, { color: palette.textPrimary }]}>
                    {entry.name}
                  </Text>
                  <Text style={[styles.leaderCity, { color: palette.textMuted }]}>
                    {entry.city}
                  </Text>
                </View>
                <Text style={[styles.leaderXp, { color: palette.mint }]}>{entry.xp} XP</Text>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </Pressable>
              {idx < WEEKLY_LEADERBOARD.length - 1 && (
                <View style={[styles.hairline, { backgroundColor: palette.border }]} />
              )}
            </View>
          ))}
        </ScrollView>
      </ScrollView>

      <Modal
        visible={activeModal === "simulator"}
        animationType="slide"
        onRequestClose={() => setActiveModal("none")}
      >
        <BusinessSimulatorModal
          onClose={() => setActiveModal("none")}
          onFinish={(xp) => {
            onEarnXp(xp);
            setActiveModal("none");
          }}
        />
      </Modal>

      <Modal
        visible={activeModal === "guess"}
        animationType="slide"
        onRequestClose={() => setActiveModal("none")}
      >
        <GuessBusinessModal onClose={() => setActiveModal("none")} onEarnXp={onEarnXp} />
      </Modal>
    </View>
  );
}

function BusinessSimulatorModal({
  onClose,
  onFinish,
}: {
  onClose: () => void;
  onFinish: (xp: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [turnIndex, setTurnIndex] = useState(0);
  const [cash, setCash] = useState(15000);
  const [customers, setCustomers] = useState(20);
  const [picked, setPicked] = useState<SimulatorChoice | null>(null);

  const turn = CHOP_BAR_SIMULATOR_TURNS[turnIndex];
  const isLastTurn = turnIndex >= CHOP_BAR_SIMULATOR_TURNS.length - 1;

  function handlePick(choice: SimulatorChoice) {
    if (picked) return;
    setPicked(choice);
    setCash((prev) => prev + choice.cashDelta);
    setCustomers((prev) => Math.max(0, prev + choice.customersDelta));
  }

  function handleNext() {
    if (isLastTurn) {
      onFinish(100);
      return;
    }
    setPicked(null);
    setTurnIndex((prev) => prev + 1);
  }

  if (!turn) return null;

  return (
    <View
      style={[
        styles.modalRoot,
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
        <Pressable onPress={onClose} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={palette.textPrimary} />
        </Pressable>
        <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
          Month {turn.month} · Chop Bar
        </Text>
        <View style={styles.backBtn} />
      </View>

      <View style={[styles.metricsBar, { backgroundColor: palette.surfaceAlt }]}>
        <View style={styles.metricCell}>
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>CASH</Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
            GHC {cash.toLocaleString()}
          </Text>
        </View>
        <View style={styles.metricCell}>
          <Text style={[styles.metricLabel, { color: palette.textMuted }]}>DAILY CUSTOMERS</Text>
          <Text style={[styles.metricValue, { color: palette.textPrimary }]}>{customers}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: palette.coralText }]}>
          DECISION · MONTH {turn.month}
        </Text>
        <Text style={[styles.simTitle, { color: palette.textPrimary }]}>{turn.title}</Text>
        <Text style={[styles.simCopy, { color: palette.textSecondary }]}>{turn.situation}</Text>

        <View style={styles.optionsList}>
          {turn.choices.map((choice) => {
            const isSelected = picked?.id === choice.id;
            return (
              <Pressable
                key={choice.id}
                onPress={() => handlePick(choice)}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: isSelected ? palette.mintBg : palette.surfaceAlt,
                  },
                  picked && !isSelected && { opacity: 0.45 },
                ]}
              >
                <Text style={[styles.optionText, { color: palette.textPrimary }]}>
                  {choice.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {picked && (
          <View style={[styles.outcomeBox, { backgroundColor: palette.surfaceAlt }]}>
            <Text style={[styles.outcomeFramework, { color: palette.mint }]}>
              {picked.framework}
            </Text>
            <Text style={[styles.outcomeText, { color: palette.textSecondary }]}>
              {picked.outcome}
            </Text>

            <Pressable
              onPress={handleNext}
              style={[styles.primaryBtn, { backgroundColor: palette.ctaBg }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                {isLastTurn ? "Finish Scenario (+100 XP)" : "Next Month"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function GuessBusinessModal({
  onClose,
  onEarnXp,
}: {
  onClose: () => void;
  onEarnXp: (amount: number) => void;
}) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [roundIndex, setRoundIndex] = useState(0);
  const [cluesRevealed, setCluesRevealed] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);

  const round = GUESS_BUSINESS_ROUNDS[roundIndex];
  if (!round) return null;

  const isCorrect = selected === round.answer;
  const rewardXp = Math.max(10, 30 - (cluesRevealed - 1) * 10);

  function handleGuess(option: string) {
    if (selected) return;
    setSelected(option);
    if (option === round?.answer) {
      onEarnXp(rewardXp);
    }
  }

  function handleNextRound() {
    if (roundIndex >= GUESS_BUSINESS_ROUNDS.length - 1) {
      onClose();
      return;
    }
    setRoundIndex((prev) => prev + 1);
    setCluesRevealed(1);
    setSelected(null);
  }

  return (
    <View
      style={[
        styles.modalRoot,
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 16),
        },
      ]}
    >
      <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
        <Pressable onPress={onClose} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={palette.textPrimary} />
        </Pressable>
        <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>Guess the Business</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
        <Text style={[styles.eyebrow, { color: palette.coralText }]}>
          ROUND {roundIndex + 1} OF {GUESS_BUSINESS_ROUNDS.length} · +{rewardXp} XP
        </Text>

        <View style={styles.cluesList}>
          {round.clues.slice(0, cluesRevealed).map((clue, idx) => (
            <View key={idx} style={[styles.clueCard, { backgroundColor: palette.surfaceAlt }]}>
              <Text style={[styles.clueNumber, { color: palette.textMuted }]}>CLUE {idx + 1}</Text>
              <Text style={[styles.clueText, { color: palette.textPrimary }]}>{clue}</Text>
            </View>
          ))}
        </View>

        {!selected && cluesRevealed < round.clues.length && (
          <Pressable
            onPress={() => setCluesRevealed((prev) => prev + 1)}
            style={styles.revealBtn}
          >
            <Text style={[styles.revealBtnText, { color: palette.coralText }]}>
              Reveal next clue (-10 XP)
            </Text>
          </Pressable>
        )}

        <View style={styles.optionsList}>
          {round.options.map((option) => {
            const pickedThis = selected === option;
            const correctOption = selected !== null && option === round.answer;
            const wrongPicked = pickedThis && !isCorrect;

            return (
              <Pressable
                key={option}
                onPress={() => handleGuess(option)}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: correctOption
                      ? palette.mintBg
                      : wrongPicked
                        ? palette.dangerBg
                        : palette.surfaceAlt,
                  },
                ]}
              >
                <Text style={[styles.optionText, { color: palette.textPrimary }]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>

        {selected && (
          <View style={[styles.outcomeBox, { backgroundColor: palette.surfaceAlt }]}>
            <Text style={[styles.outcomeFramework, { color: palette.mint }]}>
              {isCorrect ? `Correct · +${rewardXp} XP` : `Answer: ${round.answer}`}
            </Text>
            <Text style={[styles.outcomeText, { color: palette.textSecondary }]}>
              {round.takeaway}
            </Text>
            <Pressable
              onPress={handleNextRound}
              style={[styles.primaryBtn, { backgroundColor: palette.ctaBg }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                {roundIndex >= GUESS_BUSINESS_ROUNDS.length - 1 ? "Done" : "Next Company"}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topTabs: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 28,
    paddingTop: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topTabBtn: {
    paddingBottom: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  topTabLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    fontWeight: "500",
  },
  topTabLabelActive: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontWeight: "700",
  },
  pager: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 22,
    paddingBottom: 40,
  },
  featuredBanner: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 28,
    gap: 8,
  },
  eyebrow: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  featuredTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 21,
    fontWeight: "700",
  },
  featuredCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  ctaRow: {
    flexDirection: "row",
    marginTop: 8,
  },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 40,
    borderRadius: sankofaTheme.radius.full,
  },
  playBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "600",
  },
  sectionLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.9,
    marginBottom: 6,
  },
  flatRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
    gap: 12,
  },
  disabledRow: {
    opacity: 0.6,
  },
  rowTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "600",
  },
  rowSub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    marginTop: 3,
  },
  soonChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: sankofaTheme.radius.full,
  },
  soonChipText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 11,
    fontWeight: "600",
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
  },
  leaderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    gap: 12,
  },
  leaderAvatarWrap: {
    width: 46,
    height: 46,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  leaderAvatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  leaderAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  leaderAvatarInitials: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  rankBadge: {
    position: "absolute",
    top: -2,
    right: -3,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  rankBadgeText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  leaderName: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    fontWeight: "600",
  },
  leaderCity: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
    marginTop: 1,
  },
  leaderXp: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.78,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    flex: 1,
    textAlign: "center",
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
  },
  metricsBar: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    gap: 24,
  },
  metricCell: {
    gap: 2,
  },
  metricLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  metricValue: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
  },
  modalBody: {
    padding: sankofaTheme.spacing.pageMargin,
    gap: 14,
  },
  simTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    ...sankofaTheme.typography.headlineLg,
  },
  simCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    lineHeight: 23,
  },
  optionsList: {
    gap: 10,
    marginTop: 6,
  },
  optionButton: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: "center",
  },
  optionText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  outcomeBox: {
    marginTop: 8,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  outcomeFramework: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
  },
  outcomeText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
  },
  primaryBtn: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: sankofaTheme.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  cluesList: {
    gap: 10,
  },
  clueCard: {
    borderRadius: 14,
    padding: 15,
    gap: 4,
  },
  clueNumber: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.6,
  },
  clueText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  revealBtn: {
    alignSelf: "flex-start",
    paddingVertical: 6,
  },
  revealBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
});
