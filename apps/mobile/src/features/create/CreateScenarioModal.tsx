import React, { useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type CanvasStyle, type FeedItem } from "../../data/mockFeed";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";
import type { PostDraft } from "../me/MeScreen";

type PostType = "scenario" | "insight" | "video";
type ComposerStep = "canvas" | "answers" | "visibility";
type PostVisibility = "public" | "draft";

const SYSTEM_HASHTAGS = [
  "#Pricing",
  "#CashFlow",
  "#Suppliers",
  "#Staff",
  "#Growth",
  "#Marketing",
  "#Margins",
  "#Delivery",
  "#Inventory",
  "#Retail",
  "#SME",
] as const;

function inferHashtagsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const picks: string[] = [];
  if (/(cash|credit|loan|overdraft|bank|profit|capital|pay|invoice)/.test(lower)) {
    picks.push("#CashFlow");
  }
  if (/(price|pricing|fee|margin|discount|cost|fuel)/.test(lower)) {
    picks.push("#Pricing", "#Margins");
  }
  if (/(supplier|vendor|wholesale|stock|inventory|restock)/.test(lower)) {
    picks.push("#Suppliers");
  }
  if (/(staff|hire|team|worker|employee|salary)/.test(lower)) {
    picks.push("#Staff");
  }
  if (/(deliver|rider|dispatch|transport)/.test(lower)) {
    picks.push("#Delivery");
  }
  if (/(customer|brand|social|sales|grow|expand|branch|scale)/.test(lower)) {
    picks.push("#Growth");
  }
  if (picks.length === 0) {
    picks.push("#Pricing", "#CashFlow");
  }
  return Array.from(new Set(picks)).slice(0, 3);
}

function inferCategoryFromText(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("#cashflow") || /(cash|credit|overdraft|loan|capital)/.test(lower)) {
    return "Cash Flow";
  }
  if (lower.includes("#suppliers") || /(supplier|wholesale|vendor|stock)/.test(lower)) {
    return "Suppliers";
  }
  if (lower.includes("#staff") || /(staff|team|hire|employee)/.test(lower)) {
    return "Staff";
  }
  if (lower.includes("#growth") || /(grow|expand|branch|scale|marketing)/.test(lower)) {
    return "Growth";
  }
  return "Pricing";
}

function inferAiChoicesFromText(text: string): string[] {
  const lower = text.toLowerCase();
  if (/(fuel|delivery|menu|price|pricing|fee)/.test(lower)) {
    return [
      "Add a small transparent delivery fee so core prices stay steady",
      "Absorb the full cost increase indefinitely and shrink margins",
      "Raise every item price sharply without explaining to regulars",
    ];
  }
  if (/(staff|employee|hire|worker|team)/.test(lower)) {
    return [
      "Cross-train existing staff and set clear performance targets first",
      "Hire two extra people immediately before revenue grows",
      "Ignore the workload bottleneck and hope peak season passes",
    ];
  }
  return [
    "Negotiate a 50% upfront deposit and balance after peak week",
    "Take a short-term overdraft to pay 100% immediately",
    "Cut order size in half and risk running out of top sellers",
  ];
}

const POST_MODES: Array<{ id: PostType; label: string }> = [
  { id: "scenario", label: "SCENARIO" },
  { id: "insight", label: "INSIGHT" },
  { id: "video", label: "VIDEO" },
];

const CANVAS_BACKGROUNDS = [
  { color: "#14213D", defaultText: "#FFFFFF", isLight: false },
  { color: "#123C32", defaultText: "#FFFFFF", isLight: false },
  { color: "#8C2F2B", defaultText: "#FFFFFF", isLight: false },
  { color: "#3A2346", defaultText: "#FFFFFF", isLight: false },
  { color: "#18181B", defaultText: "#FFFFFF", isLight: false },
  { color: "#F4EFE6", defaultText: "#14213D", isLight: true },
] as const;

const FONT_STYLES: Array<{ id: CanvasStyle["fontStyle"]; label: string }> = [
  { id: "sans", label: "Modern" },
  { id: "bold", label: "Bold" },
  { id: "mono", label: "Mono" },
  { id: "serif", label: "Classic" },
];

const DARK_BG_TEXT_COLORS = ["#FFFFFF", "#FDE68A", "#A7F3D0", "#FFD1CC"] as const;
const LIGHT_BG_TEXT_COLORS = ["#14213D", "#2B2B2B", "#8C2F2B", "#123C32"] as const;

export function getCanvasFontStyle(fontStyle: CanvasStyle["fontStyle"]) {
  if (fontStyle === "bold") {
    return {
      fontFamily: sankofaTheme.typography.fontFamily.bold,
      fontWeight: "800" as const,
      letterSpacing: -0.5,
    };
  }
  if (fontStyle === "mono") {
    return {
      fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
      fontWeight: "600" as const,
      letterSpacing: -0.2,
    };
  }
  if (fontStyle === "serif") {
    return {
      fontFamily: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" }),
      fontWeight: "600" as const,
      letterSpacing: 0,
    };
  }
  return {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontWeight: "600" as const,
    letterSpacing: -0.2,
  };
}

interface CreateScenarioModalProps {
  initialDraft?: PostDraft | null;
  onCancel: () => void;
  onPostItem: (item: FeedItem, fromDraftId?: string) => void;
  onSaveDraft: (draft: PostDraft) => void;
}

export function CreateScenarioModal({
  initialDraft,
  onCancel,
  onPostItem,
  onSaveDraft,
}: CreateScenarioModalProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();

  const initialBgIdx = initialDraft?.canvasStyle
    ? Math.max(
        0,
        CANVAS_BACKGROUNDS.findIndex((b) => b.color === initialDraft.canvasStyle?.backgroundColor),
      )
    : 0;
  const initialFontIdx = initialDraft?.canvasStyle
    ? Math.max(
        0,
        FONT_STYLES.findIndex((f) => f.id === initialDraft.canvasStyle?.fontStyle),
      )
    : 0;
  const [step, setStep] = useState<ComposerStep>("canvas");
  const [postType, setPostType] = useState<PostType>(initialDraft?.postType ?? "scenario");
  const [draft, setDraft] = useState(initialDraft?.text ?? "");
  const [bulletMode, setBulletMode] = useState(false);
  const [structured, setStructured] = useState(false);

  const [bgIndex, setBgIndex] = useState(initialBgIdx);
  const [fontIndex, setFontIndex] = useState(initialFontIdx);
  const [textColorIndex, setTextColorIndex] = useState(0);

  // Step 2: Optional quiz answers
  const [includeQuiz, setIncludeQuiz] = useState(
    initialDraft?.includeQuiz ?? (initialDraft?.postType !== "insight"),
  );
  const [choices, setChoices] = useState<string[]>(
    initialDraft?.choices && initialDraft.choices.length === 3
      ? initialDraft.choices
      : ["", "", ""],
  );
  const [bestChoiceIndex, setBestChoiceIndex] = useState(initialDraft?.bestChoiceIndex ?? 0);

  // Step 3: Post visibility
  const [visibility, setVisibility] = useState<PostVisibility>("public");

  const contentFade = useRef(new Animated.Value(1)).current;

  const category = inferCategoryFromText(draft);

  // Detect active #hashtag token being typed at the end of the text
  const activeHashMatch = draft.match(/(^|\s)(#[a-zA-Z0-9_]*)$/);
  const activeHashQuery = activeHashMatch ? (activeHashMatch[2] ?? "").toLowerCase() : null;
  const suggestedHashtags =
    activeHashQuery !== null
      ? (() => {
          const contextFirst = inferHashtagsFromText(draft);
          const merged = Array.from(new Set([...contextFirst, ...SYSTEM_HASHTAGS]));
          return merged
            .filter((tag) => tag.toLowerCase().startsWith(activeHashQuery))
            .slice(0, 6);
        })()
      : [];

  function handleInsertHashtag(tag: string) {
    if (activeHashMatch) {
      const prefix = activeHashMatch[1] ?? "";
      const replaced = draft.replace(/(^|\s)(#[a-zA-Z0-9_]*)$/, `${prefix}${tag} `);
      setDraft(replaced);
    } else {
      const spacer = draft.length > 0 && !draft.endsWith(" ") ? " " : "";
      setDraft(`${draft}${spacer}${tag} `);
    }
  }

  const activeBg = CANVAS_BACKGROUNDS[bgIndex] ?? CANVAS_BACKGROUNDS[0];
  const activeFont = FONT_STYLES[fontIndex] ?? { id: "sans" as const, label: "Modern" };
  const textColorOptions = activeBg.isLight ? LIGHT_BG_TEXT_COLORS : DARK_BG_TEXT_COLORS;
  const activeTextColor =
    textColorOptions[textColorIndex % textColorOptions.length] ?? activeBg.defaultText;

  const isLightCanvas = activeBg.isLight && postType !== "video";
  const canvasBgColor = postType === "video" ? sankofaTheme.colors.darkCanvas : activeBg.color;
  const chromeTextColor = isLightCanvas ? "#14213D" : "#FFFFFF";
  const chromeMutedColor = isLightCanvas ? "rgba(20, 33, 61, 0.65)" : "rgba(255, 255, 255, 0.68)";
  const chromePillBg = isLightCanvas ? "rgba(20, 33, 61, 0.08)" : "rgba(255, 255, 255, 0.14)";

  const hasValidDraft = draft.trim().length >= 8 && postType !== "video";
  const hasAllChoices = choices.every((c) => c.trim().length > 0);

  function handleDraftChange(nextVal: string) {
    // Auto-continue bullet list on Enter when bulletMode is active
    if (
      bulletMode &&
      nextVal.length === draft.length + 1 &&
      nextVal.endsWith("\n") &&
      !draft.endsWith("• ")
    ) {
      setDraft(`${nextVal}• `);
    } else {
      setDraft(nextVal);
    }
    if (structured) setStructured(false);
  }

  function handleToggleBullets() {
    if (bulletMode) {
      setBulletMode(false);
      return;
    }
    setBulletMode(true);
    const trimmed = draft.trimEnd();
    if (!trimmed) {
      setDraft("• ");
    } else if (!trimmed.split("\n").pop()?.trimStart().startsWith("•")) {
      setDraft(`${trimmed}\n• `);
    }
  }

  function handleSelectType(nextType: PostType) {
    if (nextType === postType) return;
    contentFade.setValue(0.3);
    setPostType(nextType);
    setIncludeQuiz(nextType === "scenario");
    setStructured(false);
    Animated.timing(contentFade, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }

  function handlePickBg(idx: number) {
    setBgIndex(idx);
    setTextColorIndex(0);
  }

  function handleAiRefineCanvas() {
    const base = draft.trim();
    const existingTags = base.match(/#[a-zA-Z0-9_]+/g) ?? [];
    const textWithoutTags = base.replace(/#[a-zA-Z0-9_]+/g, "").trim();

    if (postType === "insight") {
      const refinedBody = textWithoutTags
        ? `${textWithoutTags.replace(/\.$/, "")}. Key takeaway: protect working capital before scaling fixed overhead.`
        : "Never fund slow-moving stock with a 32% commercial overdraft—negotiate 30-day supplier credit instead.";
      const autoTags =
        existingTags.length > 0 ? existingTags : inferHashtagsFromText(refinedBody);
      setDraft(`${refinedBody} ${autoTags.join(" ")}`);
      setStructured(true);
      return;
    }

    const refinedBody = textWithoutTags
      ? `${textWithoutTags.replace(/\?*$/, "")}? You have 48 hours to decide without hurting cash flow or losing repeat customers.`
      : "My main wholesale supplier wants cash upfront instead of 14-day credit, right before our busiest sales week. What should I do first?";

    const autoTags =
      existingTags.length > 0 ? existingTags : inferHashtagsFromText(refinedBody);

    setDraft(`${refinedBody} ${autoTags.join(" ")}`);
    setChoices(inferAiChoicesFromText(refinedBody));
    setBestChoiceIndex(0);
    setIncludeQuiz(true);
    setStructured(true);
  }

  function handleAiFillChoices() {
    setChoices(inferAiChoicesFromText(draft));
    setBestChoiceIndex(0);
  }

  function handleUpdateChoice(index: number, value: string) {
    setChoices((prev) => prev.map((item, i) => (i === index ? value : item)));
  }

  function handleSaveDraft() {
    if (draft.trim().length < 8 || postType === "video") return;
    onSaveDraft({
      id: initialDraft?.id ?? `draft-${Date.now()}`,
      postType,
      category,
      text: draft.trim(),
      savedAt: "Just now",
      canvasStyle: {
        backgroundColor: activeBg.color,
        textColor: activeTextColor,
        fontStyle: activeFont.id,
      },
      includeQuiz,
      choices,
      bestChoiceIndex,
    });
  }

  function handlePost() {
    if (!hasValidDraft) return;

    const canvasStyle: CanvasStyle = {
      backgroundColor: activeBg.color,
      textColor: activeTextColor,
      fontStyle: activeFont.id,
    };

    if (postType === "insight" || !includeQuiz) {
      const lines = draft
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const bulletLines = lines
        .filter((line) => line.startsWith("•"))
        .map((line) => line.replace(/^•\s*/, "").trim())
        .filter((line) => line.length > 0);
      const nonBulletLines = lines.filter((line) => !line.startsWith("•"));
      const finalHeadline =
        nonBulletLines.length > 0
          ? nonBulletLines.join("\n")
          : (bulletLines[0] ?? draft.trim());
      const finalBullets =
        nonBulletLines.length > 0 ? bulletLines : bulletLines.slice(1);

      onPostItem(
        {
          id: `user-insight-${Date.now()}`,
          kind: "pulse",
          channel: ["For You", category === "Cash Flow" ? "Finance" : "Business"],
          tag: `${category.toUpperCase()} ${postType === "scenario" ? "SCENARIO" : "INSIGHT"} · COMMUNITY`,
          headline: finalHeadline,
          bullets: finalBullets,
          takeawayTitle: "",
          takeawayBody: "",
          source: "Community Post",
          publishedAgo: "Just now",
          canvasStyle,
          likes: 1,
          comments: 0,
          saves: 0,
          shares: 0,
        },
        initialDraft?.id,
      );
      return;
    }

    const finalChoices = hasAllChoices
      ? choices
      : [
          "Negotiate a partial upfront deposit and keep terms flexible",
          "Use a short-term overdraft to pay everything immediately",
          "Pause orders until cash reserves recover",
        ];

    onPostItem({
      id: `user-scenario-${Date.now()}`,
      kind: "dilemma",
      channel: ["For You", category === "Cash Flow" ? "Finance" : "Business"],
      tag: `${category.toUpperCase()} SCENARIO · +15 XP`,
      xpReward: 15,
      prompt: draft.trim(),
      framework: `${category} Decision Framework`,
      canvasStyle,
      options: finalChoices.map((label, idx) => ({
        id: String.fromCharCode(97 + idx),
        label: label.trim() || `Option ${idx + 1}`,
        isBest: idx === bestChoiceIndex,
        explanation:
          idx === bestChoiceIndex
            ? "Best move: protects cash flow while keeping customer trust and supplier leverage."
            : "Adds avoidable cash or customer-retention risk compared to the balanced option.",
      })),
      likes: 1,
      comments: 0,
      saves: 0,
      shares: 0,
    }, initialDraft?.id);
  }

  // STEP 3: Post Visibility (Public vs Save as Draft)
  if (step === "visibility") {
    const isPublic = visibility === "public";
    return (
      <View
        style={[
          styles.root,
          {
            backgroundColor: palette.canvas,
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        <View style={[styles.step2TopBar, { borderBottomColor: palette.border }]}>
          <Pressable
            onPress={() => setStep(postType === "scenario" ? "answers" : "canvas")}
            style={styles.backRow}
          >
            <Ionicons name="chevron-back" size={22} color={palette.textPrimary} />
            <Text style={[styles.backText, { color: palette.textPrimary }]}>Back</Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>Visibility</Text>

          <View style={styles.backRow} />
        </View>

        <ScrollView contentContainerStyle={styles.step2Body} showsVerticalScrollIndicator={false}>
          <View style={[styles.questionPreview, { backgroundColor: activeBg.color }]}>
            <Text
              numberOfLines={3}
              style={[
                styles.questionPreviewText,
                getCanvasFontStyle(activeFont.id),
                { color: activeTextColor },
              ]}
            >
              {draft.trim()}
            </Text>
            <Text style={[styles.previewBadge, { color: chromeMutedColor }]}>
              {category} ·{" "}
              {postType === "insight"
                ? "Business Insight"
                : includeQuiz
                  ? "Interactive Scenario Quiz"
                  : "Open Scenario"}
            </Text>
          </View>

          <Text style={[styles.step2Label, { color: palette.textMuted }]}>
            WHO CAN SEE THIS POST?
          </Text>

          <View style={styles.visibilityList}>
            <Pressable
              onPress={() => setVisibility("public")}
              style={[
                styles.visibilityRow,
                {
                  backgroundColor: isPublic ? palette.ctaBg : palette.surfaceAlt,
                },
              ]}
            >
              <Ionicons
                name="globe-outline"
                size={22}
                color={isPublic ? palette.ctaText : palette.textPrimary}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.visibilityTitle,
                    { color: isPublic ? palette.ctaText : palette.textPrimary },
                  ]}
                >
                  Everyone (Public Feed)
                </Text>
                <Text
                  style={[
                    styles.visibilityDesc,
                    {
                      color: isPublic ? "rgba(255,255,255,0.78)" : palette.textMuted,
                    },
                  ]}
                >
                  Publish now to the Sankofa Feed and your profile Posts.
                </Text>
              </View>
              <Ionicons
                name={isPublic ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={isPublic ? palette.ctaText : palette.textMuted}
              />
            </Pressable>

            <Pressable
              onPress={() => setVisibility("draft")}
              style={[
                styles.visibilityRow,
                {
                  backgroundColor: !isPublic ? palette.ctaBg : palette.surfaceAlt,
                },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={22}
                color={!isPublic ? palette.ctaText : palette.textPrimary}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.visibilityTitle,
                    { color: !isPublic ? palette.ctaText : palette.textPrimary },
                  ]}
                >
                  Save as Draft (Only you)
                </Text>
                <Text
                  style={[
                    styles.visibilityDesc,
                    {
                      color: !isPublic ? "rgba(255,255,255,0.78)" : palette.textMuted,
                    },
                  ]}
                >
                  Keep it private in your Profile Drafts and publish whenever you are ready.
                </Text>
              </View>
              <Ionicons
                name={!isPublic ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={!isPublic ? palette.ctaText : palette.textMuted}
              />
            </Pressable>
          </View>

          <Pressable
            onPress={() => (isPublic ? handlePost() : handleSaveDraft())}
            style={[styles.primaryFinishBtn, { backgroundColor: sankofaTheme.colors.coralAccent }]}
          >
            <Text style={styles.primaryFinishText}>
              {isPublic ? "Post to Feed" : "Save to Drafts"}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    );
  }

  // STEP 2: Optional Quiz Answer Setup (one step at a time)
  if (step === "answers") {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[
          styles.root,
          {
            backgroundColor: palette.canvas,
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={[styles.step2TopBar, { borderBottomColor: palette.border }]}>
          <Pressable onPress={() => setStep("canvas")} style={styles.backRow}>
            <Ionicons name="chevron-back" size={22} color={palette.textPrimary} />
            <Text style={[styles.backText, { color: palette.textPrimary }]}>Back</Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>Quiz Answers</Text>

          <Pressable onPress={() => setStep("visibility")} style={styles.postPill}>
            <Text style={styles.postText}>Next</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.step2Body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Compact preview of the question they just wrote */}
          <View style={[styles.questionPreview, { backgroundColor: activeBg.color }]}>
            <Text
              numberOfLines={3}
              style={[
                styles.questionPreviewText,
                getCanvasFontStyle(activeFont.id),
                { color: activeTextColor },
              ]}
            >
              {draft.trim()}
            </Text>
          </View>

          {/* Checkbox toggle: Do you want to add answers (Quiz)? */}
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: includeQuiz }}
            onPress={() => setIncludeQuiz((prev) => !prev)}
            style={[styles.quizToggleRow, { backgroundColor: palette.surfaceAlt }]}
          >
            <Ionicons
              name={includeQuiz ? "checkbox" : "square-outline"}
              size={24}
              color={includeQuiz ? palette.coral : palette.textMuted}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.quizToggleTitle, { color: palette.textPrimary }]}>
                Add interactive answers (Quiz)
              </Text>
              <Text style={[styles.quizToggleSub, { color: palette.textMuted }]}>
                Let people pick an answer choice and earn XP.
              </Text>
            </View>
          </Pressable>

          {includeQuiz ? (
            <>
              <View style={styles.step2HeaderRow}>
                <Text style={[styles.step2Label, { color: palette.textMuted }]}>
                  ANSWER CHOICES (TAP CHECK FOR BEST)
                </Text>
                <Pressable
                  onPress={handleAiFillChoices}
                  style={[styles.aiSmallPill, { backgroundColor: palette.surfaceAlt }]}
                >
                  <Ionicons name="sparkles-outline" size={14} color={palette.textPrimary} />
                  <Text style={[styles.aiSmallText, { color: palette.textPrimary }]}>
                    Fill with AI
                  </Text>
                </Pressable>
              </View>

              <View style={styles.step2ChoicesList}>
                {choices.map((choiceText, idx) => {
                  const isBest = idx === bestChoiceIndex;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.step2ChoiceRow,
                        {
                          backgroundColor: isBest ? palette.mintBg : palette.surfaceAlt,
                        },
                      ]}
                    >
                      <Pressable
                        accessibilityLabel={`Mark choice ${idx + 1} as best`}
                        onPress={() => setBestChoiceIndex(idx)}
                        style={styles.bestToggle}
                      >
                        <Ionicons
                          name={isBest ? "checkmark-circle" : "ellipse-outline"}
                          size={22}
                          color={isBest ? palette.mint : palette.textMuted}
                        />
                      </Pressable>
                      <TextInput
                        value={choiceText}
                        onChangeText={(val) => handleUpdateChoice(idx, val)}
                        placeholder={`Write choice ${idx + 1}...`}
                        placeholderTextColor={palette.textMuted}
                        style={[styles.step2Input, { color: palette.textPrimary }]}
                      />
                    </View>
                  );
                })}
              </View>

              <Text style={[styles.step2Hint, { color: palette.textMuted }]}>
                Leave blank or tap Fill with AI if you want Sankofa AI to generate smart options for
                you.
              </Text>
            </>
          ) : (
            <Text style={[styles.step2Hint, { color: palette.textMuted }]}>
              Readers will see your custom canvas card as a standard post without quiz choices. Tap
              Next to choose visibility.
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // STEP 1: Full-bleed WhatsApp-Status-style Canvas
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[
        styles.root,
        {
          backgroundColor: canvasBgColor,
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close composer"
          onPress={onCancel}
          style={styles.headerAction}
        >
          <Ionicons name="close" size={26} color={chromeTextColor} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: chromeTextColor }]}>New Post</Text>

        <Pressable
          disabled={!hasValidDraft}
          onPress={() => setStep(postType === "scenario" ? "answers" : "visibility")}
          style={[styles.postPill, !hasValidDraft && styles.disabled]}
        >
          <Text style={styles.postText}>Next</Text>
        </Pressable>
      </View>

      {/* Full-bleed Canvas Area */}
      <Animated.View style={[styles.canvasArea, { opacity: contentFade }]}>
        {postType === "video" ? (
          <View style={styles.videoDisabledState}>
            <View style={styles.videoIconCircle}>
              <Ionicons
                name="videocam-off-outline"
                size={28}
                color={sankofaTheme.colors.coolGrey}
              />
            </View>
            <Text style={styles.videoDisabledTitle}>Video uploads coming soon</Text>
            <Text style={styles.videoDisabledCopy}>
              Switch to Scenario or Insight below to compose on the canvas and post to the Feed.
            </Text>
          </View>
        ) : (
          <View style={styles.canvasInner}>
            <TextInput
              value={draft}
              onChangeText={handleDraftChange}
              placeholder={
                postType === "scenario"
                  ? "Describe a business dilemma... use # for hashtags"
                  : "Share a business lesson or tip... use # for hashtags"
              }
              placeholderTextColor={chromeMutedColor}
              multiline
              textAlign={bulletMode || draft.includes("• ") ? "left" : "center"}
              style={[
                styles.canvasInput,
                getCanvasFontStyle(activeFont.id),
                { color: activeTextColor },
              ]}
              autoFocus
            />

            {structured && (
              <View style={[styles.aiPreviewNote, { backgroundColor: chromePillBg }]}>
                <Ionicons name="checkmark-circle" size={15} color={sankofaTheme.colors.mintAccent} />
                <Text style={[styles.aiPreviewText, { color: chromeTextColor }]}>
                  {postType === "scenario"
                    ? "Text, #hashtags & answers ready · tap Next"
                    : "Text & #hashtags ready · tap Next"}
                </Text>
              </View>
            )}
          </View>
        )}
      </Animated.View>

      {/* Live AI #Hashtag Suggestions bar when typing '#' */}
      {postType !== "video" && suggestedHashtags.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.hashSuggestRow}
          style={styles.chipsScroll}
        >
          {suggestedHashtags.map((tag) => (
            <Pressable
              key={tag}
              onPress={() => handleInsertHashtag(tag)}
              style={[styles.hashChip, { backgroundColor: chromePillBg }]}
            >
              <Text style={[styles.hashChipText, { color: chromeTextColor }]}>{tag}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* Canvas Styling Controls */}
      {postType !== "video" && (
        <View style={styles.controlsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.swatchesRow}
          >
            {CANVAS_BACKGROUNDS.map((bg, idx) => {
              const selected = idx === bgIndex;
              return (
                <Pressable
                  key={bg.color}
                  accessibilityLabel={`Canvas color ${idx + 1}`}
                  onPress={() => handlePickBg(idx)}
                  style={[
                    styles.swatchOuter,
                    selected && { borderColor: chromeTextColor, borderWidth: 2 },
                  ]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: bg.color }]} />
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.toolsRow}>
            <Pressable
              onPress={() => setFontIndex((prev) => (prev + 1) % FONT_STYLES.length)}
              style={[styles.toolPill, { backgroundColor: chromePillBg }]}
            >
              <Text style={[styles.toolPillText, { color: chromeTextColor }]}>
                Aa · {activeFont.label}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTextColorIndex((prev) => (prev + 1) % textColorOptions.length)}
              style={[styles.toolPill, { backgroundColor: chromePillBg }]}
            >
              <View
                style={[
                  styles.textColorPreview,
                  { backgroundColor: activeTextColor, borderColor: chromeMutedColor },
                ]}
              />
              <Text style={[styles.toolPillText, { color: chromeTextColor }]}>Text</Text>
            </Pressable>

            <Pressable
              onPress={handleToggleBullets}
              style={[
                styles.toolPill,
                {
                  backgroundColor: bulletMode ? chromeTextColor : chromePillBg,
                },
              ]}
            >
              <Ionicons
                name="list-outline"
                size={15}
                color={bulletMode ? canvasBgColor : chromeTextColor}
              />
              <Text
                style={[
                  styles.toolPillText,
                  { color: bulletMode ? canvasBgColor : chromeTextColor },
                ]}
              >
                Bullets
              </Text>
            </Pressable>

            <Pressable
              onPress={handleAiRefineCanvas}
              style={[styles.toolPill, { backgroundColor: chromePillBg }]}
            >
              <Ionicons name="sparkles-outline" size={14} color={chromeTextColor} />
              <Text style={[styles.toolPillText, { color: chromeTextColor }]}>AI Assist</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* TikTok / Camera-style Bottom Mode Switcher */}
      <View style={styles.bottomModeBar}>
        {POST_MODES.map((mode) => {
          const isSelected = mode.id === postType;
          const isVideo = mode.id === "video";
          return (
            <Pressable
              key={mode.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              onPress={() => handleSelectType(mode.id)}
              style={styles.modeTab}
            >
              <Text
                style={[
                  styles.modeTabLabel,
                  { color: isSelected ? chromeTextColor : chromeMutedColor },
                  isVideo && !isSelected && { opacity: 0.55 },
                ]}
              >
                {mode.label}
              </Text>
              <View
                style={[
                  styles.modeDot,
                  isSelected ? styles.modeDotActive : styles.modeDotHidden,
                ]}
              />
            </Pressable>
          );
        })}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  step2TopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 64,
    minHeight: 40,
  },
  backText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 15,
  },
  headerAction: {
    minWidth: 64,
    minHeight: 40,
    justifyContent: "center",
  },
  cancelText: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
  },
  headerTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  draftBtn: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  draftBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 14,
    fontWeight: "600",
  },
  postPill: {
    backgroundColor: sankofaTheme.colors.coralAccent,
    paddingHorizontal: 16,
    minHeight: 34,
    borderRadius: sankofaTheme.radius.full,
    justifyContent: "center",
  },
  postText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.4,
  },
  step2Body: {
    padding: sankofaTheme.spacing.pageMargin,
    gap: 18,
  },
  questionPreview: {
    borderRadius: 16,
    padding: 18,
  },
  questionPreviewText: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
  },
  step2HeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  step2Label: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.7,
  },
  aiSmallPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: sankofaTheme.radius.full,
  },
  aiSmallText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
  },
  step2ChoicesList: {
    gap: 10,
  },
  step2ChoiceRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  bestToggle: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  step2Input: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 15,
    paddingVertical: 4,
  },
  step2Hint: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  previewBadge: {
    marginTop: 10,
    textAlign: "center",
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontWeight: "600",
  },
  quizToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
  },
  quizToggleTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
  quizToggleSub: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    marginTop: 2,
  },
  visibilityList: {
    gap: 10,
  },
  visibilityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
  },
  visibilityTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  visibilityDesc: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  primaryFinishBtn: {
    marginTop: 8,
    minHeight: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryFinishText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  chipsScroll: {
    flexGrow: 0,
  },
  hashSuggestRow: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    paddingBottom: 10,
    gap: 8,
  },
  hashChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: sankofaTheme.radius.full,
  },
  hashChipText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
  canvasArea: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  canvasInner: {
    alignItems: "center",
    gap: 14,
  },
  canvasInput: {
    width: "100%",
    fontSize: 24,
    lineHeight: 34,
    minHeight: 120,
    textAlignVertical: "center",
  },
  aiPreviewNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: sankofaTheme.radius.full,
  },
  aiPreviewText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 12,
  },
  videoDisabledState: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 10,
  },
  videoIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: sankofaTheme.colors.darkSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  videoDisabledTitle: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 17,
    fontWeight: "700",
    color: sankofaTheme.colors.pureWhite,
  },
  videoDisabledCopy: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: sankofaTheme.colors.coolGrey,
    textAlign: "center",
  },
  controlsWrap: {
    gap: 12,
    paddingBottom: 10,
  },
  swatchesRow: {
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    gap: 12,
    alignItems: "center",
  },
  swatchOuter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.35)",
  },
  swatchDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  toolsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: sankofaTheme.spacing.pageMargin,
    gap: 8,
  },
  toolPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    minHeight: 36,
    borderRadius: sankofaTheme.radius.full,
  },
  toolPillText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    fontWeight: "600",
  },
  textColorPreview: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  bottomModeBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    paddingTop: 10,
    paddingBottom: 4,
  },
  modeTab: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 6,
    gap: 5,
  },
  modeTabLabel: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  modeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  modeDotActive: {
    backgroundColor: sankofaTheme.colors.coralAccent,
  },
  modeDotHidden: {
    backgroundColor: "transparent",
  },
});
