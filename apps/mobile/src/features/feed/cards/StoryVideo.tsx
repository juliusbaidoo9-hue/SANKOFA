import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { useSession } from "../../../app/session";
import { resolveMediaUrl } from "../../../services/api/media-url";
import { sankofaTheme as t } from "../../../theme/tokens";
import { shouldPlayStoryVideo } from "./story-video";

/**
 * Legend Story video on a Story card, TikTok-style: it plays muted and on loop
 * while its card is on screen and pauses when you swipe away. Tap the video for
 * sound. With Data saver on (or outside the main feed) it waits for a tap, so it
 * never spends data the learner didn't choose to spend.
 */
export function StoryVideo(props: { url: string; title: string; active?: boolean }) {
  const { state } = useSession();
  const dataSaver = state.status === "signedIn" && state.me.profile.settings.dataSaver;
  const uri = resolveMediaUrl(props.url);
  const [started, setStarted] = useState(!dataSaver && props.active !== undefined);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);
  const { height } = useWindowDimensions();

  const player = useVideoPlayer(started && uri ? uri : null, (p) => {
    p.loop = true;
    p.muted = true;
  });

  useEffect(() => {
    const sub = player.addListener("statusChange", ({ status }) => {
      if (status === "error") setFailed(true);
    });
    return () => sub.remove();
  }, [player]);

  const playing = shouldPlayStoryVideo({ started, active: props.active, failed });
  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [player, playing]);

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  if (!uri || failed) return null;

  // Portrait video, capped so the title and question still fit on the card.
  const frame = { maxHeight: Math.round(height * 0.5) };

  if (!started) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play video: ${props.title}`}
        onPress={() => {
          setStarted(true);
          setMuted(false);
        }}
        style={({ pressed }) => [styles.frame, frame, styles.poster, pressed && { opacity: 0.85 }]}
      >
        <View style={styles.playCircle}>
          <Text style={styles.playGlyph}>▶</Text>
        </View>
        <Text style={styles.posterText}>Play video</Text>
        {dataSaver ? <Text style={styles.posterNote}>Data saver is on</Text> : null}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={muted ? "Turn video sound on" : "Turn video sound off"}
      onPress={() => setMuted((m) => !m)}
      style={[styles.frame, frame]}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
      />
      <View style={styles.soundBadge} pointerEvents="none">
        <Text style={styles.soundText}>{muted ? "Tap for sound" : "Sound on"}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 9 / 16,
    alignSelf: "center",
    borderRadius: t.radius.card,
    overflow: "hidden",
    backgroundColor: "#000000",
    marginBottom: t.spacing.md,
  },
  poster: {
    backgroundColor: t.colors.navyRaised,
    alignItems: "center",
    justifyContent: "center",
    gap: t.spacing.xs,
  },
  playCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: t.colors.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  // Navy on Coral, per the brand rule for Coral fills.
  playGlyph: { color: t.colors.navy, fontSize: 24, marginLeft: 4 },
  posterText: { fontFamily: t.fonts.title, color: t.colors.white, fontSize: 16 },
  posterNote: { fontFamily: t.fonts.body, color: t.colors.mutedOnNavy, fontSize: 13 },
  soundBadge: {
    position: "absolute",
    left: t.spacing.sm,
    bottom: t.spacing.sm,
    backgroundColor: "rgba(11, 31, 58, 0.85)",
    borderRadius: 14,
    paddingHorizontal: t.spacing.sm,
    paddingVertical: 4,
  },
  soundText: { fontFamily: t.fonts.label, color: t.colors.white, fontSize: 12 },
});
