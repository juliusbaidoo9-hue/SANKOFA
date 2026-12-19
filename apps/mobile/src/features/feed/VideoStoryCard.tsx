import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient, type LinearGradientProps } from "expo-linear-gradient";
import { useVideoPlayer, VideoView, type VideoViewProps } from "expo-video";
import type { VideoStoryItem } from "../../data/mockFeed";
import { sankofaTheme } from "../../theme/tokens";
import { ActionRail } from "./ActionRail";

const Gradient = LinearGradient as unknown as React.ComponentType<LinearGradientProps>;
const ExpoVideoView = VideoView as unknown as React.ComponentType<VideoViewProps>;
const DOUBLE_TAP_DELAY_MS = 220;

interface VideoStoryCardProps {
  item: VideoStoryItem;
  height: number;
  isActive?: boolean;
  liked: boolean;
  saved: boolean;
  commentCount: number;
  onToggleLike: () => void;
  onLikeOnly: () => void;
  onToggleSave: () => void;
  onPressComments: () => void;
  onPressCreator?: () => void;
}

function LoopingVideoBackdrop({
  uri,
  shouldPlay,
}: {
  uri: string;
  shouldPlay: boolean;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    if (shouldPlay) {
      p.play();
    }
  });

  useEffect(() => {
    if (shouldPlay) {
      player.play();
    } else {
      player.pause();
    }
  }, [player, shouldPlay]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ExpoVideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        allowsPictureInPicture={false}
      />
    </View>
  );
}

export function VideoStoryCard({
  item,
  height,
  isActive = true,
  liked,
  saved,
  commentCount,
  onToggleLike,
  onLikeOnly,
  onToggleSave,
  onPressComments,
  onPressCreator,
}: VideoStoryCardProps) {
  const [paused, setPaused] = useState(false);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;

  // Reset manual pause whenever the card leaves view so returning to it auto-plays cleanly
  useEffect(() => {
    if (!isActive) {
      setPaused(false);
    }
  }, [isActive]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  function triggerHeartBurst() {
    heartScale.setValue(0.4);
    heartOpacity.setValue(1);
    Animated.parallel([
      Animated.spring(heartScale, {
        toValue: 1.15,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(240),
        Animated.timing(heartOpacity, {
          toValue: 0,
          duration: 280,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }

  function handleSurfacePress() {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY_MS) {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = 0;
      onLikeOnly();
      triggerHeartBurst();
      return;
    }

    lastTapRef.current = now;
    singleTapTimerRef.current = setTimeout(() => {
      singleTapTimerRef.current = null;
      setPaused((prev) => !prev);
    }, DOUBLE_TAP_DELAY_MS);
  }

  return (
    <Pressable onPress={handleSurfacePress} style={[styles.container, { height }]}>
      {item.videoUrl ? (
        <LoopingVideoBackdrop uri={item.videoUrl} shouldPlay={isActive && !paused} />
      ) : (
        <Image source={item.image} style={StyleSheet.absoluteFill} resizeMode="cover" />
      )}

      {/* Subtle top scrim (12%) for floating channel tabs */}
      <Gradient
        colors={["rgba(8, 14, 26, 0.65)", "rgba(8, 14, 26, 0)"]}
        style={styles.topScrim}
        pointerEvents="none"
      />

      {/* Bottom scrim so title, caption, and action rail stay high-contrast */}
      <Gradient
        colors={["rgba(8, 14, 26, 0)", "rgba(8, 14, 26, 0.72)", "rgba(8, 14, 26, 0.94)"]}
        locations={[0, 0.5, 1]}
        style={styles.bottomScrim}
        pointerEvents="none"
      />

      {/* Double-tap heart burst */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.heartBurst,
          {
            opacity: heartOpacity,
            transform: [{ scale: heartScale }],
          },
        ]}
      >
        <Ionicons name="heart" size={84} color={sankofaTheme.colors.coralAccent} />
      </Animated.View>

      {paused && (
        <View style={styles.pausedBadge} pointerEvents="none">
          <Ionicons name="play" size={32} color={sankofaTheme.colors.pureWhite} />
        </View>
      )}

      {/* Bottom-anchored overlay row (TikTok-style) */}
      <View style={styles.bottomOverlay}>
        <View style={styles.metaColumn}>
          <Text style={styles.tag}>{item.tag}</Text>
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.framework}>{item.framework}</Text>
          <View style={styles.captionBox}>
            <Text style={styles.captionText}>{item.caption}</Text>
          </View>
        </View>

        <View style={styles.railColumn}>
          <ActionRail
            likes={item.likes}
            comments={commentCount}
            saves={item.saves}
            shares={item.shares}
            liked={liked}
            saved={saved}
            variant="dark"
            shareTitle={item.title}
            onPressCreator={onPressCreator}
            onToggleLike={onToggleLike}
            onToggleSave={onToggleSave}
            onPressComments={onPressComments}
          />
        </View>
      </View>

      {/* Thin 2px video progress scrubber directly above bottom nav */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(item.progress * 100)}%` }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    backgroundColor: sankofaTheme.colors.darkCanvas,
    justifyContent: "flex-end",
  },
  topScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  bottomScrim: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "46%",
  },
  heartBurst: {
    position: "absolute",
    alignSelf: "center",
    top: "42%",
  },
  pausedBadge: {
    position: "absolute",
    alignSelf: "center",
    top: "44%",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(8, 14, 26, 0.6)",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 4,
  },
  bottomOverlay: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingBottom: 18,
    gap: 12,
  },
  metaColumn: {
    flex: 1,
    gap: 6,
  },
  tag: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: sankofaTheme.colors.coralAccent,
  },
  title: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    ...sankofaTheme.typography.headlineMd,
    color: sankofaTheme.colors.pureWhite,
  },
  framework: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "500",
    color: sankofaTheme.colors.silverText,
  },
  captionBox: {
    marginTop: 4,
    backgroundColor: "rgba(8, 14, 26, 0.72)",
    borderRadius: sankofaTheme.radius.default,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  captionText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: sankofaTheme.colors.pureWhite,
  },
  railColumn: {
    paddingBottom: 2,
  },
  progressTrack: {
    width: "100%",
    height: 2,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  progressFill: {
    height: 2,
    backgroundColor: sankofaTheme.colors.coralAccent,
  },
});
