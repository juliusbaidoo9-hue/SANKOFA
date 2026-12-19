"use client";

import React, { useRef, useState } from "react";
import {
  BellIcon as BellOutlineIcon,
  BoltIcon as BoltOutlineIcon,
  BookOpenIcon as BookOutlineIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  UserIcon as UserOutlineIcon,
} from "@heroicons/react/24/outline";
import {
  BookmarkIcon,
  ChatBubbleOvalLeftEllipsisIcon,
  HeartIcon,
  PlayCircleIcon,
  PlayIcon,
  PlusIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/solid";

export interface PreviewableContent {
  id: string;
  isSystemPost: boolean;
  type: "VIDEO_STORY" | "DILEMMA" | "DAILY_PULSE";
  channel: string;
  title: string;
  body: string | null;
  hashtags: string[];
  canvasStyle?: { backgroundColor?: string; textColor?: string } | null;
  quizOptions?: Array<{ id: string; label: string; isBest: boolean; explanation?: string }> | null;
  videoUrl: string | null;
  videoFileName: string | null;
  authorName: string;
  authorCity: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
}

const CHANNELS = ["Business", "Finance", "For You"] as const;
const HASHTAG_SPLIT_REGEX = /(#[a-zA-Z0-9_]+)/g;
const HASHTAG_TOKEN_REGEX = /^#[a-zA-Z0-9_]+$/;

function formatCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(count);
}

function InlineHashtagText({
  text,
  hashtagColor,
}: {
  text: string;
  hashtagColor: string;
}) {
  const parts = text.split(HASHTAG_SPLIT_REGEX);
  return (
    <>
      {parts.map((part, idx) =>
        HASHTAG_TOKEN_REGEX.test(part) ? (
          <span key={`${part}-${idx}`} style={{ color: hashtagColor, fontWeight: 700 }}>
            {part}
          </span>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

/**
 * Exact Ionicons `arrow-redo` silhouette used in mobile `ActionRail.tsx`.
 */
function ForwardShareIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 512 512" className="h-[26px] w-[26px]" fill={color} aria-hidden="true">
      <path d="M448 256L272 88v96C103.57 184 64 304.77 64 424c48.61-62.24 91.6-96 208-96v96z" />
    </svg>
  );
}

/**
 * Pixel-accurate replica of the Sankofa mobile Feed viewport (`FeedScreen.tsx`,
 * `VideoStoryCard.tsx`, `DilemmaCard.tsx`, `DailyPulseCard.tsx`, `ActionRail.tsx`,
 * and `BottomNavBar.tsx`).
 */
export function MobilePostPreview({ item }: { item: PreviewableContent }) {
  const [paused, setPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  function handleToggleVideoPlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  }

  const hashSuffix = item.hashtags.length > 0 ? ` ${item.hashtags.join(" ")}` : "";
  const fullText = item.title.includes("#") ? item.title : `${item.title}${hashSuffix}`;

  const customBg = item.canvasStyle?.backgroundColor;
  const isLightOverlay =
    item.type === "DAILY_PULSE"
      ? !customBg || customBg === "#F4EFE6"
      : item.type === "DILEMMA" && customBg === "#F4EFE6";

  const activeChannel =
    item.channel === "Business" || item.channel === "Finance" ? item.channel : "For You";

  const topIconColor = isLightOverlay ? "#14213D" : "#FFFFFF";
  const activeTabColor = isLightOverlay ? "#14213D" : "#FFFFFF";
  const inactiveTabColor = isLightOverlay ? "#5D5F5D" : "rgba(255, 255, 255, 0.65)";

  const railIconColor = isLightOverlay ? "#14213D" : "#FFFFFF";
  const railLabelColor = isLightOverlay ? "#5D5F5D" : "#FFFFFF";

  const navBg = isLightOverlay ? "#F7F7F5" : "#0B0F1A";
  const navBorder = isLightOverlay ? "#E2E3E1" : "#1E293B";
  const navInactive = isLightOverlay ? "#5D5F5D" : "#94A3B8";

  const isUploadedImage = Boolean(
    item.videoUrl && /\.(jpe?g|png|webp)(\?.*)?$/i.test(item.videoUrl),
  );
  const isUploadedVideo = Boolean(
    item.videoUrl && /\.(mp4|mov|webm)(\?.*)?$/i.test(item.videoUrl),
  );

  const dilemmaOptions =
    Array.isArray(item.quizOptions) && item.quizOptions.length > 0
      ? item.quizOptions
      : [
          { id: "a", label: "Protect cash flow and negotiate staged terms", isBest: true },
          { id: "b", label: "Absorb the full cost immediately", isBest: false },
        ];

  const pulseBullets = (item.body ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const actionRail = (
    <div className="flex flex-col items-center gap-[18px]">
      {!item.isSystemPost && (
        <div className="relative mb-1 flex h-[44px] w-[44px] items-center justify-center">
          <div
            className="flex h-[42px] w-[42px] items-center justify-center rounded-full border-[1.5px] bg-[#1D2C4D] text-sm font-bold text-white"
            style={{ borderColor: railIconColor }}
          >
            {item.authorName.charAt(0).toUpperCase()}
          </div>
          <div className="absolute -bottom-1 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-[#FF6F61]">
            <PlusIcon className="h-2.5 w-2.5 text-white" />
          </div>
        </div>
      )}

      <div className="flex flex-col items-center gap-0.5">
        <HeartIcon className="h-[28px] w-[28px]" style={{ color: railIconColor }} />
        <span className="text-[12px] font-semibold" style={{ color: railLabelColor }}>
          {formatCount(item.likesCount)}
        </span>
      </div>

      <div className="flex flex-col items-center gap-0.5">
        <ChatBubbleOvalLeftEllipsisIcon
          className="h-[26px] w-[26px]"
          style={{ color: railIconColor }}
        />
        <span className="text-[12px] font-semibold" style={{ color: railLabelColor }}>
          {formatCount(item.commentsCount)}
        </span>
      </div>

      <div className="flex flex-col items-center gap-0.5">
        <BookmarkIcon className="h-[25px] w-[25px]" style={{ color: railIconColor }} />
        <span className="text-[12px] font-semibold" style={{ color: railLabelColor }}>
          {formatCount(item.savesCount)}
        </span>
      </div>

      <div className="flex flex-col items-center gap-0.5">
        <ForwardShareIcon color={railIconColor} />
        <span className="text-[12px] font-semibold" style={{ color: railLabelColor }}>
          {formatCount(item.sharesCount)}
        </span>
      </div>
    </div>
  );

  return (
    <div
      className="relative flex h-[640px] w-[312px] shrink-0 flex-col overflow-hidden rounded-[36px] border-[6px] border-[#14213D] shadow-2xl select-none"
      style={{ backgroundColor: isLightOverlay ? "#F7F7F5" : "#0B0F1A" }}
    >
      {/* Main Feed Viewport */}
      <div className="relative flex-1 overflow-hidden">
        {/* 1. VIDEO / PHOTO STORY CARD (Matches VideoStoryCard.tsx) */}
        {item.type === "VIDEO_STORY" && (
          <div className="relative flex h-full w-full flex-col justify-end bg-[#0B0F1A]">
            {isUploadedImage && item.videoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.videoUrl}
                alt={item.title}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : isUploadedVideo && item.videoUrl ? (
              <div
                onClick={handleToggleVideoPlay}
                className="absolute inset-0 cursor-pointer"
              >
                <video
                  ref={videoRef}
                  src={item.videoUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
                {paused && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/45">
                      <PlayIcon className="h-7 w-7 translate-x-0.5 text-white" />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#14213D] to-[#0B0F1A] px-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                  <VideoCameraIcon className="h-6 w-6 text-white/80" />
                </div>
                {item.videoFileName && (
                  <p className="mt-2 max-w-[200px] truncate text-[11px] text-white/60">
                    {item.videoFileName}
                  </p>
                )}
              </div>
            )}

            {/* Top Scrim */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[108px]"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(8, 14, 26, 0.65), rgba(8, 14, 26, 0))",
              }}
            />

            {/* Bottom Scrim */}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%]"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(8, 14, 26, 0), rgba(8, 14, 26, 0.72) 50%, rgba(8, 14, 26, 0.94))",
              }}
            />

            {/* Bottom Overlay Row */}
            <div className="relative z-10 flex items-end justify-between px-4 pb-3.5">
              <div className="min-w-0 flex-1 pr-3 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.6px] text-[#FF6F61]">
                  {item.channel.toUpperCase()} STORY
                </p>
                <p className="line-clamp-2 text-[17px] font-bold leading-[22px] text-white">
                  <InlineHashtagText text={fullText} hashtagColor="#FF8B7F" />
                </p>
                <p className="text-[12px] font-medium text-[#CBD5E1]">{item.authorName}</p>
                {item.body && (
                  <p className="line-clamp-2 text-[12px] leading-[17px] text-white/80">
                    {item.body}
                  </p>
                )}
              </div>
              <div className="shrink-0">{actionRail}</div>
            </div>

            {/* Thin 2px video progress bar directly above bottom nav */}
            <div className="relative z-10 h-[2px] w-full bg-white/20">
              <div className="h-full w-[22%] bg-[#FF6F61]" />
            </div>
          </div>
        )}

        {/* 2. SCENARIO DILEMMA CARD (Matches DilemmaCard.tsx) */}
        {item.type === "DILEMMA" && (
          <div
            className="relative flex h-full w-full flex-col justify-between px-4 pt-[68px] pb-4"
            style={{ backgroundColor: customBg ?? "#14213D" }}
          >
            <div className="flex flex-1 flex-col justify-center pr-[52px]">
              <p
                className="mb-2 text-[11px] font-bold uppercase tracking-[0.7px]"
                style={{ color: isLightOverlay ? "#C3473D" : "#FF6F61" }}
              >
                {item.channel.toUpperCase()} SCENARIO · +15 XP
              </p>
              <p
                className="mb-4 text-[18px] font-bold leading-[24px] tracking-[-0.3px]"
                style={{
                  color: item.canvasStyle?.textColor ?? (isLightOverlay ? "#14213D" : "#FFFFFF"),
                }}
              >
                <InlineHashtagText
                  text={fullText}
                  hashtagColor={isLightOverlay ? "#C3473D" : "#FF9B91"}
                />
              </p>

              <div className="space-y-2.5">
                {dilemmaOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className="rounded-[12px] px-3.5 py-2.5 text-[12px] font-medium leading-[17px]"
                    style={{
                      backgroundColor: isLightOverlay
                        ? "rgba(20, 33, 61, 0.08)"
                        : "rgba(255, 255, 255, 0.12)",
                      color: isLightOverlay ? "#14213D" : "#FFFFFF",
                    }}
                  >
                    {opt.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="relative flex items-end justify-between">
              <div
                className="flex items-center gap-1 pb-1 text-[11px] font-medium"
                style={{ color: isLightOverlay ? "#5D5F5D" : "#9EABCE" }}
              >
                <ChevronUpIcon className="h-3.5 w-3.5" />
                <span>Swipe up for next</span>
              </div>
              <div className="absolute right-0 bottom-0">{actionRail}</div>
            </div>
          </div>
        )}

        {/* 3. DAILY PULSE CARD (Matches DailyPulseCard.tsx — Warm Off-White #F7F7F5) */}
        {item.type === "DAILY_PULSE" && (
          <div
            className="relative flex h-full w-full flex-col justify-between px-4 pt-[68px] pb-4"
            style={{ backgroundColor: customBg ?? "#F7F7F5" }}
          >
            <div className="flex flex-1 flex-col justify-center pr-[52px]">
              <p
                className="mb-2 text-[11px] font-bold uppercase tracking-[0.7px]"
                style={{ color: isLightOverlay ? "#C3473D" : "#FF6F61" }}
              >
                {item.channel.toUpperCase()} INSIGHT
              </p>
              <p
                className="mb-4 text-[19px] font-bold leading-[25px] tracking-[-0.4px]"
                style={{
                  color: item.canvasStyle?.textColor ?? (isLightOverlay ? "#14213D" : "#FFFFFF"),
                }}
              >
                <InlineHashtagText
                  text={fullText}
                  hashtagColor={isLightOverlay ? "#C3473D" : "#FF9B91"}
                />
              </p>

              {pulseBullets.length > 0 && (
                <div className="space-y-2.5">
                  {pulseBullets.slice(0, 4).map((bullet, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span
                        className="mt-[7px] h-[5px] w-[5px] shrink-0 rounded-full"
                        style={{ backgroundColor: isLightOverlay ? "#14213D" : "#FFFFFF" }}
                      />
                      <span
                        className="text-[13px] leading-[19px]"
                        style={{
                          color: isLightOverlay ? "#2B2B2B" : "rgba(255, 255, 255, 0.85)",
                        }}
                      >
                        {bullet}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex items-end justify-between">
              <p
                className="pb-1 text-[11px] font-medium"
                style={{ color: isLightOverlay ? "#5D5F5D" : "rgba(255, 255, 255, 0.65)" }}
              >
                Source: {item.authorName} · {new Date(item.updatedAt).toLocaleDateString()}
              </p>
              <div className="absolute right-0 bottom-0">{actionRail}</div>
            </div>
          </div>
        )}

        {/* Floating Top Channel Bar (Exact order: Business · Finance · For You) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-3">
          <div className="flex h-9 w-9 items-center justify-center">
            <BellOutlineIcon className="h-[20px] w-[20px]" style={{ color: topIconColor }} />
          </div>

          <div className="flex items-center gap-3.5">
            {CHANNELS.map((ch) => {
              const isActive = ch === activeChannel;
              return (
                <div key={ch} className="flex flex-col items-center py-1">
                  <span
                    className="text-[13px] leading-none"
                    style={{
                      color: isActive ? activeTabColor : inactiveTabColor,
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    {ch}
                  </span>
                  {isActive && (
                    <span
                      className="mt-1 h-[2px] w-[20px] rounded-full"
                      style={{ backgroundColor: activeTabColor }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex h-9 w-9 items-center justify-center">
            <MagnifyingGlassIcon className="h-[20px] w-[20px]" style={{ color: topIconColor }} />
          </div>
        </div>
      </div>

      {/* Exact BottomNavBar Replica */}
      <div
        className="flex h-[58px] items-center justify-around border-t px-1"
        style={{ backgroundColor: navBg, borderTopColor: navBorder }}
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[#FF6F61]">
          <PlayCircleIcon className="h-[20px] w-[20px]" />
          <span className="text-[10px] font-semibold">Feed</span>
        </div>

        <div
          className="flex flex-1 flex-col items-center justify-center gap-0.5"
          style={{ color: navInactive }}
        >
          <BookOutlineIcon className="h-[20px] w-[20px]" />
          <span className="text-[10px] font-semibold">Learn</span>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div
            className="flex h-[26px] w-[40px] items-center justify-center rounded-[8px]"
            style={{ backgroundColor: isLightOverlay ? "#14213D" : "#FFFFFF" }}
          >
            <PlusIcon
              className="h-[18px] w-[18px]"
              style={{ color: isLightOverlay ? "#FFFFFF" : "#0B0F1A" }}
            />
          </div>
        </div>

        <div
          className="flex flex-1 flex-col items-center justify-center gap-0.5"
          style={{ color: navInactive }}
        >
          <BoltOutlineIcon className="h-[20px] w-[20px]" />
          <span className="text-[10px] font-semibold">Play</span>
        </div>

        <div
          className="flex flex-1 flex-col items-center justify-center gap-0.5"
          style={{ color: navInactive }}
        >
          <UserOutlineIcon className="h-[20px] w-[20px]" />
          <span className="text-[10px] font-semibold">Me</span>
        </div>
      </div>
    </div>
  );
}
