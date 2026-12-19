import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  INITIAL_LEARN_TRACKS,
  type LearnTrack,
  type TrackLesson,
} from "../../data/mockLearnPlay";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

interface LearnScreenProps {
  onEarnXp: (amount: number) => void;
  onRequireAuth?: (reason: string, action: () => void) => void;
}

export function LearnScreen({ onEarnXp, onRequireAuth }: LearnScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();
  const [tracks, setTracks] = useState<LearnTrack[]>(INITIAL_LEARN_TRACKS);
  const [openTrackId, setOpenTrackId] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const openTrack = tracks.find((t) => t.id === openTrackId) ?? null;
  const activeLesson = openTrack?.lessons.find((l) => l.id === activeLessonId) ?? null;

  const continueTrack = tracks[0];
  const nextLesson =
    continueTrack?.lessons.find((l) => !l.completed) ?? continueTrack?.lessons[0];

  function runProtected(reason: string, action: () => void) {
    if (onRequireAuth) {
      onRequireAuth(reason, action);
    } else {
      action();
    }
  }

  function handleCompleteLesson(trackId: string, lessonId: string) {
    let newlyCompleted = false;
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id !== trackId) return track;
        return {
          ...track,
          lessons: track.lessons.map((lesson) => {
            if (lesson.id !== lessonId) return lesson;
            if (!lesson.completed) newlyCompleted = true;
            return { ...lesson, completed: true };
          }),
        };
      }),
    );

    if (newlyCompleted) {
      onEarnXp(20);
    }
    setActiveLessonId(null);
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas, paddingTop: insets.top + 8 }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.pageTitle, { color: palette.textPrimary }]}>Learn</Text>
        <Text style={[styles.pageSubtitle, { color: palette.textMuted }]}>
          2-minute MBA frameworks for daily business decisions.
        </Text>

        {/* Solid, borderless "Up Next" banner */}
        {continueTrack && nextLesson && (
          <Pressable
            onPress={() =>
              runProtected("Sign in to start lessons & earn XP", () => {
                setOpenTrackId(continueTrack.id);
                setActiveLessonId(nextLesson.id);
              })
            }
            style={({ pressed }) => [
              styles.continueBanner,
              { backgroundColor: palette.surfaceAlt },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.continueTop}>
              <Text style={[styles.eyebrow, { color: palette.coralText }]}>
                UP NEXT · {continueTrack.title.toUpperCase()}
              </Text>
              <Text style={[styles.durationText, { color: palette.textMuted }]}>
                {nextLesson.duration}
              </Text>
            </View>
            <Text style={[styles.continueTitle, { color: palette.textPrimary }]}>
              {nextLesson.title}
            </Text>
            <View style={styles.continueFooter}>
              <View style={[styles.continueBtn, { backgroundColor: palette.ctaBg }]}>
                <Text style={[styles.continueBtnText, { color: palette.ctaText }]}>Continue</Text>
                <Ionicons name="arrow-forward" size={14} color={palette.ctaText} />
              </View>
            </View>
          </Pressable>
        )}

        {/* Clean borderless vertical track list */}
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>TRACKS</Text>

        <View>
          {tracks.map((track, index) => {
            const done = track.lessons.filter((l) => l.completed).length;
            const total = track.lessons.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <View key={track.id}>
                <Pressable
                  onPress={() =>
                    runProtected("Sign in to start learning tracks", () => {
                      setOpenTrackId(track.id);
                      setActiveLessonId(null);
                    })
                  }
                  style={({ pressed }) => [styles.trackRow, pressed && styles.pressed]}
                >
                  <View style={styles.trackMain}>
                    <View style={styles.trackHeaderRow}>
                      <Text style={[styles.trackTitle, { color: palette.textPrimary }]}>
                        {track.title}
                      </Text>
                      <Text style={[styles.trackCount, { color: palette.textMuted }]}>
                        {done} / {total}
                      </Text>
                    </View>
                    <Text
                      style={[styles.trackSub, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {track.subtitle}
                    </Text>
                    <View style={[styles.progressTrack, { backgroundColor: palette.surfaceAlt }]}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${pct}%`, backgroundColor: palette.mint },
                        ]}
                      />
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                </Pressable>
                {index < tracks.length - 1 && (
                  <View style={[styles.hairline, { backgroundColor: palette.border }]} />
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal
        visible={openTrack !== null}
        animationType="slide"
        onRequestClose={() => {
          setActiveLessonId(null);
          setOpenTrackId(null);
        }}
      >
        {openTrack && (
          <TrackDetailView
            track={openTrack}
            activeLesson={activeLesson}
            onSelectLesson={(lessonId) => setActiveLessonId(lessonId)}
            onBackFromLesson={() => setActiveLessonId(null)}
            onCompleteLesson={(lessonId) => handleCompleteLesson(openTrack.id, lessonId)}
            onClose={() => {
              setActiveLessonId(null);
              setOpenTrackId(null);
            }}
          />
        )}
      </Modal>
    </View>
  );
}

interface TrackDetailViewProps {
  track: LearnTrack;
  activeLesson: TrackLesson | null;
  onSelectLesson: (lessonId: string) => void;
  onBackFromLesson: () => void;
  onCompleteLesson: (lessonId: string) => void;
  onClose: () => void;
}

function TrackDetailView({
  track,
  activeLesson,
  onSelectLesson,
  onBackFromLesson,
  onCompleteLesson,
  onClose,
}: TrackDetailViewProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();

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
        <Pressable onPress={activeLesson ? onBackFromLesson : onClose} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
        </Pressable>
        <Text style={[styles.modalTitle, { color: palette.textPrimary }]} numberOfLines={1}>
          {track.title}
        </Text>
        <View style={styles.backBtn} />
      </View>

      {activeLesson ? (
        <ScrollView contentContainerStyle={styles.lessonBody} showsVerticalScrollIndicator={false}>
          <Text style={[styles.eyebrow, { color: palette.coralText }]}>
            {activeLesson.framework.toUpperCase()} · {activeLesson.duration.toUpperCase()}
          </Text>
          <Text style={[styles.lessonHeadline, { color: palette.textPrimary }]}>
            {activeLesson.title}
          </Text>
          <Text style={[styles.lessonText, { color: palette.textSecondary }]}>
            {activeLesson.summary}
          </Text>

          <View style={[styles.actionBox, { backgroundColor: palette.surfaceAlt }]}>
            <Text style={[styles.actionBoxLabel, { color: palette.mint }]}>TRY THIS TODAY</Text>
            <Text style={[styles.actionBoxText, { color: palette.textPrimary }]}>
              {activeLesson.actionStep}
            </Text>
          </View>

          {track.disclaimer && (
            <Text style={[styles.disclaimerText, { color: palette.textMuted }]}>
              {track.disclaimer}
            </Text>
          )}

          <Pressable
            onPress={() => onCompleteLesson(activeLesson.id)}
            style={({ pressed }) => [
              styles.completeBtn,
              { backgroundColor: palette.ctaBg },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.completeBtnText, { color: palette.ctaText }]}>
              {activeLesson.completed ? "Done · Back to Track" : "Mark Complete (+20 XP)"}
            </Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.lessonList} showsVerticalScrollIndicator={false}>
          <Text style={[styles.trackModalSub, { color: palette.textMuted }]}>{track.subtitle}</Text>
          {track.disclaimer && (
            <Text style={[styles.disclaimerText, { color: palette.textMuted }]}>
              {track.disclaimer}
            </Text>
          )}

          <View>
            {track.lessons.map((lesson, idx) => (
              <View key={lesson.id}>
                <Pressable
                  onPress={() => onSelectLesson(lesson.id)}
                  style={({ pressed }) => [styles.lessonRow, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={lesson.completed ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={lesson.completed ? palette.mint : palette.textMuted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.lessonRowTitle, { color: palette.textPrimary }]}>
                      {lesson.title}
                    </Text>
                    <Text style={[styles.lessonRowMeta, { color: palette.textMuted }]}>
                      {lesson.framework} · {lesson.duration}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
                </Pressable>
                {idx < track.lessons.length - 1 && (
                  <View style={[styles.hairline, { backgroundColor: palette.border }]} />
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 12,
    paddingBottom: 40,
  },
  pageTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    marginTop: 4,
    marginBottom: 24,
  },
  continueBanner: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    gap: 8,
  },
  continueTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  eyebrow: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  durationText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
  },
  continueTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
  },
  continueFooter: {
    marginTop: 8,
    flexDirection: "row",
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 40,
    borderRadius: sankofaTheme.radius.full,
  },
  continueBtnText: {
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
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
    gap: 14,
  },
  trackMain: {
    flex: 1,
    gap: 5,
  },
  trackHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  trackTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 17,
    fontWeight: "700",
  },
  trackCount: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
  },
  trackSub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    marginTop: 6,
    overflow: "hidden",
  },
  progressFill: {
    height: 3,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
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
  lessonList: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingTop: 16,
    paddingBottom: 36,
    gap: 12,
  },
  trackModalSub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
  },
  lessonRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 12,
  },
  lessonRowTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  lessonRowMeta: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  lessonBody: {
    padding: sankofaTheme.spacing.pageMargin,
    gap: 16,
  },
  lessonHeadline: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    ...sankofaTheme.typography.headlineLg,
  },
  lessonText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 16,
    lineHeight: 26,
  },
  actionBox: {
    borderRadius: 14,
    padding: 16,
    gap: 6,
    marginTop: 4,
  },
  actionBoxLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.7,
  },
  actionBoxText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  disclaimerText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 12,
    fontStyle: "italic",
  },
  completeBtn: {
    marginTop: 12,
    minHeight: 50,
    borderRadius: sankofaTheme.radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  completeBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
});
