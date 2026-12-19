import { Platform } from "react-native";
import defaultStoryImage from "../../../assets/feed/ghana_entrepreneur_warehouse.jpg";
import type { CanvasStyle, DilemmaOption, FeedChannel, FeedComment, FeedItem } from "../../data/mockFeed";

const DEFAULT_HOST = Platform.OS === "web" ? "localhost" : "192.168.3.248";

export function getApiBaseUrl(): string {
  if (Platform.OS === "web") {
    return "http://localhost:3001/api/v1";
  }
  return process.env.EXPO_PUBLIC_API_BASE_URL || `http://${DEFAULT_HOST}:3001/api/v1`;
}

export function getAuthEmulatorBaseUrl(): string {
  if (Platform.OS === "web") {
    return "http://127.0.0.1:9099";
  }
  const host = process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST || `${DEFAULT_HOST}:9099`;
  return `http://${host}`;
}

export interface LiveSessionUser {
  id: string;
  role: string;
  firebaseUid: string;
  email: string | null;
  phoneNumber: string | null;
  firstName: string | null;
  city: string | null;
  avatarUrl: string | null;
}

interface ApiContentDto {
  id: string;
  isSystemPost: boolean;
  type: "VIDEO_STORY" | "DILEMMA" | "DAILY_PULSE";
  channel: string;
  status: string;
  title: string;
  body: string | null;
  hashtags: string[];
  canvasStyle: CanvasStyle | null;
  quizOptions: DilemmaOption[] | null;
  videoUrl: string | null;
  videoFileName: string | null;
  authorId: string | null;
  authorName: string;
  authorCity: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
}

const DEFAULT_STORY_IMAGE = defaultStoryImage;

function mapChannelList(channel: string): FeedChannel[] {
  if (channel === "Business") return ["Business", "For You"];
  if (channel === "Finance") return ["Finance", "For You"];
  return ["For You"];
}

function resolveUploadedMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const origin = getApiBaseUrl().replace(/\/api\/v1\/?$/, "");
  return `${origin}${url.startsWith("/") ? url : `/${url}`}`;
}

function mapDtoToFeedItem(dto: ApiContentDto): FeedItem {
  const hashSuffix = dto.hashtags.length > 0 ? ` ${dto.hashtags.join(" ")}` : "";
  const fullText = dto.title.includes("#") ? dto.title : `${dto.title}${hashSuffix}`;
  const resolvedMedia = resolveUploadedMediaUrl(dto.videoUrl);
  const isUploadedImage = Boolean(
    resolvedMedia && /\.(jpe?g|png|webp)(\?.*)?$/i.test(resolvedMedia),
  );
  const isUploadedVideo = Boolean(
    resolvedMedia && /\.(mp4|mov|webm)(\?.*)?$/i.test(resolvedMedia),
  );

  if (dto.type === "VIDEO_STORY") {
    return {
      id: dto.id,
      kind: "video",
      channel: mapChannelList(dto.channel),
      tag: `${dto.channel.toUpperCase()} STORY`,
      title: fullText,
      framework: dto.authorName,
      caption: dto.body ?? "",
      duration: isUploadedImage ? "Photo" : "1:45",
      progress: 0.2,
      image: isUploadedImage && resolvedMedia ? { uri: resolvedMedia } : DEFAULT_STORY_IMAGE,
      videoUrl: isUploadedVideo && resolvedMedia ? resolvedMedia : undefined,
      likes: dto.likesCount,
      comments: dto.commentsCount,
      saves: dto.savesCount,
      shares: dto.sharesCount,
    };
  }

  if (dto.type === "DILEMMA") {
    const options: DilemmaOption[] =
      Array.isArray(dto.quizOptions) && dto.quizOptions.length > 0
        ? dto.quizOptions.map((opt, idx) => ({
            id: opt.id || String.fromCharCode(97 + idx),
            label: opt.label,
            isBest: Boolean(opt.isBest),
            explanation:
              opt.explanation ||
              (opt.isBest
                ? "Best move: protects working capital and customer trust."
                : "Carries avoidable cash flow or margin risk."),
          }))
        : [
            {
              id: "a",
              label: "Protect cash flow and negotiate staged terms",
              isBest: true,
              explanation: "Best move: preserves working capital.",
            },
            {
              id: "b",
              label: "Absorb the full cost immediately",
              isBest: false,
              explanation: "Erodes operating margin quickly.",
            },
          ];

    return {
      id: dto.id,
      kind: "dilemma",
      channel: mapChannelList(dto.channel),
      tag: `${dto.channel.toUpperCase()} SCENARIO · +15 XP`,
      xpReward: 15,
      prompt: fullText,
      framework: dto.isSystemPost ? "Sankofa Decision Framework" : `By ${dto.authorName}`,
      canvasStyle: dto.canvasStyle ?? undefined,
      options,
      likes: dto.likesCount,
      comments: dto.commentsCount,
      saves: dto.savesCount,
      shares: dto.sharesCount,
    };
  }

  const bodyLines = (dto.body ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  return {
    id: dto.id,
    kind: "pulse",
    channel: mapChannelList(dto.channel),
    tag: `${dto.channel.toUpperCase()} INSIGHT`,
    headline: fullText,
    bullets: bodyLines,
    takeawayTitle: "",
    takeawayBody: "",
    source: dto.authorName,
    publishedAgo: new Date(dto.updatedAt).toLocaleDateString(),
    canvasStyle: dto.canvasStyle ?? undefined,
    likes: dto.likesCount,
    comments: dto.commentsCount,
    saves: dto.savesCount,
    shares: dto.sharesCount,
  };
}

export async function fetchLiveFeed(): Promise<{
  items: FeedItem[];
  authorIdsByPost: Record<string, string | null>;
  isSystemByPost: Record<string, boolean>;
}> {
  const res = await fetch(`${getApiBaseUrl()}/feed`);
  if (!res.ok) {
    throw new Error(`Failed to load feed (${res.status})`);
  }
  const json = (await res.json()) as { data?: ApiContentDto[] };
  const rows = Array.isArray(json.data) ? json.data : [];
  const authorIdsByPost: Record<string, string | null> = {};
  const isSystemByPost: Record<string, boolean> = {};
  for (const r of rows) {
    authorIdsByPost[r.id] = r.authorId;
    isSystemByPost[r.id] = r.isSystemPost;
  }
  return {
    items: rows.map(mapDtoToFeedItem),
    authorIdsByPost,
    isSystemByPost,
  };
}

async function exchangeIdTokenForSession(idToken: string): Promise<LiveSessionUser> {
  const sessionRes = await fetch(`${getApiBaseUrl()}/auth/session`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
  });

  const sessionJson = (await sessionRes.json()) as {
    data?: LiveSessionUser;
    error?: { message?: string };
  };

  if (!sessionRes.ok || !sessionJson.data) {
    throw new Error(sessionJson.error?.message || "Could not verify session with backend.");
  }

  return sessionJson.data;
}

/**
 * Sends a real Firebase Phone Auth OTP via the Auth Emulator (`accounts:sendVerificationCode`).
 * Returns `sessionInfo` plus the emulator's generated dev OTP hint when running against the local emulator.
 */
export async function sendPhoneOtpEmulator(
  phoneNumber: string,
): Promise<{ sessionInfo: string; devOtpCode?: string }> {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "demo-sankofa-local-key";
  const emu = getAuthEmulatorBaseUrl();

  const res = await fetch(
    `${emu}/identitytoolkit.googleapis.com/v1/accounts:sendVerificationCode?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phoneNumber, recaptchaToken: "emulator-recaptcha-token" }),
    },
  );
  const json = (await res.json()) as {
    sessionInfo?: string;
    error?: { message?: string };
  };
  if (!res.ok || !json.sessionInfo) {
    throw new Error(json.error?.message || "Could not send verification code.");
  }

  // In local emulator dev, fetch the generated code so the developer can test immediately
  let devOtpCode: string | undefined;
  try {
    const codesRes = await fetch(
      `${emu}/emulator/v1/projects/sankofa-local/verificationCodes`,
    );
    if (codesRes.ok) {
      const codesJson = (await codesRes.json()) as {
        verificationCodes?: Array<{ sessionInfo: string; code: string }>;
      };
      const match = codesJson.verificationCodes?.find(
        (entry) => entry.sessionInfo === json.sessionInfo,
      );
      devOtpCode = match?.code;
    }
  } catch {
    // Non-blocking in production / non-emulator environments
  }

  return { sessionInfo: json.sessionInfo, devOtpCode };
}

/**
 * Verifies a real Firebase Phone Auth OTP (`accounts:signInWithPhoneNumber`) and exchanges
 * the resulting Firebase ID token for a verified PostgreSQL session.
 */
export async function verifyPhoneOtpEmulator(params: {
  sessionInfo: string;
  code: string;
}): Promise<{ idToken: string; refreshToken?: string; user: LiveSessionUser }> {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "demo-sankofa-local-key";
  const emu = getAuthEmulatorBaseUrl();

  const res = await fetch(
    `${emu}/identitytoolkit.googleapis.com/v1/accounts:signInWithPhoneNumber?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionInfo: params.sessionInfo,
        code: params.code.trim(),
      }),
    },
  );
  const json = (await res.json()) as {
    idToken?: string;
    refreshToken?: string;
    error?: { message?: string };
  };
  if (!res.ok || !json.idToken) {
    throw new Error(
      json.error?.message?.includes("INVALID_CODE")
        ? "Invalid OTP code. Please check the 6-digit code and try again."
        : json.error?.message || "OTP verification failed.",
    );
  }

  const user = await exchangeIdTokenForSession(json.idToken);
  return { idToken: json.idToken, refreshToken: json.refreshToken, user };
}

export async function signInOrRegisterEmulator(params: {
  email: string;
  password: string;
}): Promise<{ idToken: string; refreshToken?: string; user: LiveSessionUser }> {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "demo-sankofa-local-key";
  const emu = getAuthEmulatorBaseUrl();

  // Try sign-in first; if account does not exist yet, auto-register!
  let authRes = await fetch(
    `${emu}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: params.email,
        password: params.password,
        returnSecureToken: true,
      }),
    },
  );

  let authJson = (await authRes.json()) as {
    idToken?: string;
    refreshToken?: string;
    error?: { message?: string };
  };

  if (!authRes.ok) {
    const errMsg = authJson.error?.message ?? "";
    if (errMsg.includes("EMAIL_NOT_FOUND") || errMsg.includes("INVALID_LOGIN_CREDENTIALS")) {
      authRes = await fetch(
        `${emu}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: params.email,
            password: params.password,
            returnSecureToken: true,
          }),
        },
      );
      authJson = (await authRes.json()) as {
        idToken?: string;
        refreshToken?: string;
        error?: { message?: string };
      };
    }
  }

  if (!authRes.ok || !authJson.idToken) {
    throw new Error(authJson.error?.message || "Authentication failed.");
  }

  const user = await exchangeIdTokenForSession(authJson.idToken);
  return { idToken: authJson.idToken, refreshToken: authJson.refreshToken, user };
}

export async function createLivePost(
  idToken: string,
  item: FeedItem,
): Promise<FeedItem> {
  const type =
    item.kind === "video"
      ? "VIDEO_STORY"
      : item.kind === "dilemma"
        ? "DILEMMA"
        : "DAILY_PULSE";
  const channel = item.channel.includes("Finance")
    ? "Finance"
    : item.channel.includes("Business")
      ? "Business"
      : "For You";
  const title =
    item.kind === "video"
      ? item.title
      : item.kind === "dilemma"
        ? item.prompt
        : item.headline;
  const hashtags = title.match(/#[a-zA-Z0-9_]+/g) ?? [];
  const body =
    item.kind === "pulse" && item.bullets.length > 0 ? item.bullets.join("\n") : undefined;

  const res = await fetch(`${getApiBaseUrl()}/feed`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title,
      body,
      type,
      channel,
      hashtags,
      canvasStyle: item.kind !== "video" ? item.canvasStyle : undefined,
      quizOptions: item.kind === "dilemma" ? item.options : undefined,
    }),
  });

  const json = (await res.json()) as { data?: ApiContentDto; error?: { message?: string } };
  if (!res.ok || !json.data) {
    throw new Error(json.error?.message || "Failed to publish post.");
  }
  return mapDtoToFeedItem(json.data);
}

export async function syncLiveReaction(
  idToken: string,
  itemId: string,
  payload: { liked?: boolean; saved?: boolean },
): Promise<void> {
  await fetch(`${getApiBaseUrl()}/feed/${itemId}/reactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function fetchLiveComments(itemId: string): Promise<FeedComment[]> {
  const res = await fetch(`${getApiBaseUrl()}/feed/${itemId}/comments`);
  if (!res.ok) return [];
  const json = (await res.json()) as {
    data?: Array<{ id: string; authorName: string; body: string; likesCount: number; createdAt: string }>;
  };
  return (json.data ?? []).map((c) => ({
    id: c.id,
    author: c.authorName,
    initials: c.authorName.slice(0, 2).toUpperCase(),
    timeAgo: new Date(c.createdAt).toLocaleDateString(),
    text: c.body,
    likes: c.likesCount,
    liked: false,
  }));
}

export async function postLiveComment(
  idToken: string,
  itemId: string,
  body: string,
): Promise<FeedComment> {
  const res = await fetch(`${getApiBaseUrl()}/feed/${itemId}/comments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ body }),
  });
  const json = (await res.json()) as {
    data?: { id: string; authorName: string; body: string; likesCount: number; createdAt: string };
    error?: { message?: string };
  };
  if (!res.ok || !json.data) {
    throw new Error(json.error?.message || "Failed to post comment.");
  }
  const c = json.data;
  return {
    id: c.id,
    author: c.authorName,
    initials: c.authorName.slice(0, 2).toUpperCase(),
    timeAgo: "Just now",
    text: c.body,
    likes: c.likesCount,
    liked: false,
  };
}
