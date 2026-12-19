import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BottomNavBar, type AppTab } from "./src/components/BottomNavBar";
import {
  INITIAL_COMMENTS,
  INITIAL_FEED_ITEMS,
  MOCK_PROFILE,
  type FeedComment,
  type FeedItem,
} from "./src/data/mockFeed";
import { type LeaderboardEntry } from "./src/data/mockLearnPlay";
import { AuthSheet, type AuthUser } from "./src/features/auth/AuthSheet";
import { CreateScenarioModal } from "./src/features/create/CreateScenarioModal";
import { CommentsSheet } from "./src/features/feed/CommentsSheet";
import { FeedScreen } from "./src/features/feed/FeedScreen";
import { LearnScreen } from "./src/features/learn/LearnScreen";
import { EditProfileModal, type EditableProfile } from "./src/features/me/EditProfileModal";
import { MeScreen, type PostDraft } from "./src/features/me/MeScreen";
import {
  INITIAL_NOTIFICATIONS,
  NotificationsScreen,
  type ActivityNotification,
} from "./src/features/notifications/NotificationsScreen";
import { OnboardingModal } from "./src/features/onboarding/OnboardingModal";
import { PlayScreen } from "./src/features/play/PlayScreen";
import { SearchScreen } from "./src/features/search/SearchScreen";
import {
  DEFAULT_APP_SETTINGS,
  SettingsScreen,
  type AppSettings,
} from "./src/features/settings/SettingsScreen";
import { loadJson, saveJson, STORAGE_KEYS } from "./src/services/storage/localStore";
import { ThemeProvider, useAppTheme } from "./src/theme/ThemeContext";

type OverlayRoute = "none" | "search" | "notifications" | "settings" | "create" | "edit-profile";

const INITIAL_DRAFTS: PostDraft[] = [
  {
    id: "draft-starter-1",
    postType: "scenario",
    category: "Pricing",
    text: "Fuel went up 15% this week—should I add a delivery fee or raise menu prices slightly?",
    savedAt: "Yesterday",
    canvasStyle: {
      backgroundColor: "#14213D",
      textColor: "#FFFFFF",
      fontStyle: "bold",
    },
    includeQuiz: true,
    choices: [
      "Add a transparent delivery fee so dine-in prices stay steady",
      "Absorb the full fuel hike indefinitely",
      "Cancel all delivery orders immediately",
    ],
    bestChoiceIndex: 0,
  },
];

function SankofaAppShell() {
  const { mode, palette } = useAppTheme();
  const [activeTab, setActiveTab] = useState<AppTab>("feed");
  const [overlay, setOverlay] = useState<OverlayRoute>("none");
  const [searchQuery, setSearchQuery] = useState("");
  const [feedSurface, setFeedSurface] = useState<"dark" | "light">("dark");

  // Guest mode by default until signed in (persisted in AsyncStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authPromptReason, setAuthPromptReason] = useState<string | null>(null);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const pendingActionRef = React.useRef<(() => void) | null>(null);

  function requireAuth(reason: string, action: () => void) {
    if (authUser) {
      action();
      return;
    }
    pendingActionRef.current = action;
    setAuthPromptReason(reason);
  }

  const [feedItems, setFeedItems] = useState<FeedItem[]>(INITIAL_FEED_ITEMS);
  const [userPostIds, setUserPostIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<PostDraft[]>(INITIAL_DRAFTS);
  const [notifications, setNotifications] = useState<ActivityNotification[]>(INITIAL_NOTIFICATIONS);
  const [pendingPosts, setPendingPosts] = useState<FeedItem[]>([]);
  const [editingDraft, setEditingDraft] = useState<PostDraft | null>(null);
  const [viewingLeader, setViewingLeader] = useState<LeaderboardEntry | null>(null);
  const [focusForYouNonce, setFocusForYouNonce] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({
    "vid-1": true,
    "dil-1": true,
  });

  function showToast(msg: string) {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [xpEarned, setXpEarned] = useState(0);

  const [commentsByItem, setCommentsByItem] =
    useState<Record<string, FeedComment[]>>(INITIAL_COMMENTS);
  const [activeCommentsItemId, setActiveCommentsItemId] = useState<string | null>(null);

  const [profile, setProfile] = useState<EditableProfile>({
    name: MOCK_PROFILE.name,
    handle: MOCK_PROFILE.handle,
    industry: MOCK_PROFILE.industry,
    city: MOCK_PROFILE.city,
    bio: MOCK_PROFILE.bio,
    worlds: MOCK_PROFILE.worlds,
    level: MOCK_PROFILE.level,
    avatar: MOCK_PROFILE.avatar,
  });

  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted local state from AsyncStorage on launch
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [
        savedAuth,
        savedOnboardingDone,
        savedSettings,
        savedDrafts,
        savedPending,
        savedUserPosts,
        savedProfile,
        savedXp,
        savedLiked,
        savedBookmarks,
      ] = await Promise.all([
        loadJson<AuthUser | null>(STORAGE_KEYS.authUser),
        loadJson<boolean>(STORAGE_KEYS.onboardingDone),
        loadJson<AppSettings>(STORAGE_KEYS.settings),
        loadJson<PostDraft[]>(STORAGE_KEYS.drafts),
        loadJson<FeedItem[]>(STORAGE_KEYS.pendingPosts),
        loadJson<FeedItem[]>(STORAGE_KEYS.userPosts),
        loadJson<Omit<EditableProfile, "avatar">>(STORAGE_KEYS.profile),
        loadJson<number>(STORAGE_KEYS.xpEarned),
        loadJson<Record<string, boolean>>(STORAGE_KEYS.likedIds),
        loadJson<Record<string, boolean>>(STORAGE_KEYS.savedIds),
      ]);
      if (!active) return;
      if (savedAuth && typeof savedAuth.identifier === "string") setAuthUser(savedAuth);
      if (savedOnboardingDone === true) setOnboardingDone(true);
      if (savedSettings && typeof savedSettings.dailyGoal === "string") {
        setAppSettings(savedSettings);
      }
      if (Array.isArray(savedDrafts)) setDrafts(savedDrafts);
      if (Array.isArray(savedPending)) setPendingPosts(savedPending);
      if (Array.isArray(savedUserPosts) && savedUserPosts.length > 0) {
        setUserPostIds(savedUserPosts.map((p) => p.id));
        setFeedItems((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueSaved = savedUserPosts.filter((p) => !existingIds.has(p.id));
          return [...uniqueSaved, ...prev];
        });
      }
      if (savedProfile && typeof savedProfile.name === "string") {
        setProfile((prev) => ({
          ...prev,
          ...savedProfile,
          avatar: savedProfile.avatarUri ? { uri: savedProfile.avatarUri } : prev.avatar,
        }));
      }
      if (typeof savedXp === "number") setXpEarned(savedXp);
      if (savedLiked && typeof savedLiked === "object") setLikedIds(savedLiked);
      if (savedBookmarks && typeof savedBookmarks === "object") setSavedIds(savedBookmarks);
      setHydrated(true);
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.authUser, authUser);
  }, [authUser, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.onboardingDone, onboardingDone);
  }, [onboardingDone, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.settings, appSettings);
  }, [appSettings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.pendingPosts, pendingPosts);
  }, [pendingPosts, hydrated]);

  // Auto-upload queued offline posts once internet connection returns
  useEffect(() => {
    if (pendingPosts.length === 0) return;

    function flushQueue() {
      const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      if (isOffline) return;
      setPendingPosts((current) => {
        if (current.length === 0) return current;
        setFeedItems((prev) => [...current, ...prev]);
        setUserPostIds((prev) => [...current.map((p) => p.id), ...prev]);
        showToast(
          current.length === 1
            ? "Back online · your queued post is now live on For You"
            : `Back online · ${current.length} queued posts are now live`,
        );
        return [];
      });
    }

    flushQueue();
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("online", flushQueue);
      return () => window.removeEventListener("online", flushQueue);
    }
    return undefined;
  }, [pendingPosts.length]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.drafts, drafts);
  }, [drafts, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    const { avatar: _avatar, ...serializable } = profile;
    void _avatar;
    void saveJson(STORAGE_KEYS.profile, serializable);
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.xpEarned, xpEarned);
  }, [xpEarned, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.likedIds, likedIds);
  }, [likedIds, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.savedIds, savedIds);
  }, [savedIds, hydrated]);

  // Consistent global Light/Dark mode everywhere except full-bleed Feed cards
  const navVariant: "dark" | "light" =
    overlay !== "none" ? mode : activeTab === "feed" ? feedSurface : mode;

  const commentCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of feedItems) {
      const initialList = INITIAL_COMMENTS[item.id]?.length ?? 0;
      const currentList = commentsByItem[item.id]?.length ?? 0;
      const delta = Math.max(0, currentList - initialList);
      counts[item.id] = item.comments + delta;
    }
    return counts;
  }, [feedItems, commentsByItem]);

  const userPosts = useMemo(
    () => feedItems.filter((item) => userPostIds.includes(item.id)),
    [feedItems, userPostIds],
  );

  useEffect(() => {
    if (!hydrated) return;
    void saveJson(STORAGE_KEYS.userPosts, userPosts);
  }, [userPosts, hydrated]);

  const likedItems = useMemo(
    () => feedItems.filter((item) => Boolean(likedIds[item.id])),
    [feedItems, likedIds],
  );

  const savedItems = useMemo(
    () => feedItems.filter((item) => Boolean(savedIds[item.id])),
    [feedItems, savedIds],
  );

  const activeCommentsItem = feedItems.find((i) => i.id === activeCommentsItemId) ?? null;
  const activeCommentsTitle = activeCommentsItem
    ? activeCommentsItem.kind === "video"
      ? activeCommentsItem.title
      : activeCommentsItem.kind === "dilemma"
        ? activeCommentsItem.prompt
        : activeCommentsItem.headline
    : "";

  function handleToggleLike(id: string) {
    requireAuth("Sign in to like posts", () => {
      setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    });
  }

  function handleLikeOnly(id: string) {
    requireAuth("Sign in to like posts", () => {
      setLikedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
    });
  }

  function handleToggleSave(id: string) {
    requireAuth("Sign in to save posts", () => {
      setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    });
  }

  function handleSelectDilemmaOption(itemId: string, optionId: string) {
    requireAuth("Sign in to answer & earn XP", () => {
      if (selectedOptions[itemId]) return;
      setSelectedOptions((prev) => ({ ...prev, [itemId]: optionId }));
      const item = feedItems.find((i) => i.id === itemId);
      if (item?.kind === "dilemma") {
        const picked = item.options.find((o) => o.id === optionId);
        if (picked?.isBest) {
          setXpEarned((prev) => prev + item.xpReward);
        }
      }
    });
  }

  function handleAddCommentForItem(itemId: string, text: string) {
    requireAuth("Sign in to comment", () => {
      const initials = profile.name
        .split(/\s+/)
        .map((part) => part[0] ?? "")
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const newComment: FeedComment = {
        id: `comment-${Date.now()}`,
        author: profile.name,
        initials: initials || "ME",
        badge: profile.level,
        timeAgo: "Just now",
        text,
        likes: 0,
        liked: false,
      };

      setCommentsByItem((prev) => ({
        ...prev,
        [itemId]: [newComment, ...(prev[itemId] ?? [])],
      }));
    });
  }

  function handleAddComment(text: string) {
    if (!activeCommentsItemId) return;
    handleAddCommentForItem(activeCommentsItemId, text);
  }

  function handleToggleCommentLikeForItem(itemId: string, commentId: string) {
    requireAuth("Sign in to like comments", () => {
      setCommentsByItem((prev) => ({
        ...prev,
        [itemId]: (prev[itemId] ?? []).map((c) => {
          if (c.id !== commentId) return c;
          const nextLiked = !c.liked;
          return { ...c, liked: nextLiked, likes: c.likes + (nextLiked ? 1 : -1) };
        }),
      }));
    });
  }

  function handleToggleCommentLike(commentId: string) {
    if (!activeCommentsItemId) return;
    handleToggleCommentLikeForItem(activeCommentsItemId, commentId);
  }

  function handlePostItem(newItem: FeedItem, fromDraftId?: string) {
    if (fromDraftId) {
      setDrafts((prev) => prev.filter((d) => d.id !== fromDraftId));
    }
    setEditingDraft(null);
    setOverlay("none");

    const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    if (isOffline) {
      setPendingPosts((prev) => [newItem, ...prev]);
      showToast("No internet · post queued and will upload once you're back online");
      return;
    }

    setFeedItems((prev) => [newItem, ...prev]);
    setUserPostIds((prev) => [newItem.id, ...prev]);
    setActiveTab("feed");
    setFocusForYouNonce((n) => n + 1);
    const isLightCard =
      newItem.kind === "pulse"
        ? !newItem.canvasStyle || newItem.canvasStyle.backgroundColor === "#F4EFE6"
        : newItem.kind === "dilemma" && newItem.canvasStyle?.backgroundColor === "#F4EFE6";
    setFeedSurface(isLightCard ? "light" : "dark");
    showToast("Posted to For You");
  }

  function handleSaveDraft(draft: PostDraft) {
    setDrafts((prev) => {
      const exists = prev.some((d) => d.id === draft.id);
      if (exists) {
        return prev.map((d) => (d.id === draft.id ? draft : d));
      }
      return [draft, ...prev];
    });
    setEditingDraft(null);
    setOverlay("none");
    setActiveTab("me");
  }

  return (
    <>
      <StatusBar style={navVariant === "light" ? "dark" : "light"} />
      <View style={[styles.root, { backgroundColor: palette.canvas }]}>
        <View style={styles.content}>
          {activeTab === "feed" && (
            <FeedScreen
              items={feedItems}
              likedIds={likedIds}
              savedIds={savedIds}
              selectedOptions={selectedOptions}
              commentCounts={commentCounts}
              onToggleLike={handleToggleLike}
              onLikeOnly={handleLikeOnly}
              onToggleSave={handleToggleSave}
              onSelectDilemmaOption={handleSelectDilemmaOption}
              onOpenComments={(id) => setActiveCommentsItemId(id)}
              onOpenSearch={(q) => {
                setSearchQuery(q ?? "");
                setOverlay("search");
              }}
              onOpenNotifications={() => {
                requireAuth("Sign in to view your activity", () => setOverlay("notifications"));
              }}
              unreadNotificationsCount={
                authUser ? notifications.filter((n) => !n.read).length : 0
              }
              onPressCreator={(item) => {
                if (userPostIds.includes(item.id)) {
                  setActiveTab("me");
                  return;
                }
                setViewingLeader({
                  rank: 1,
                  name: item.kind === "pulse" ? item.source : "Ama Osei",
                  city: "Accra",
                  xp: 640,
                });
              }}
              focusForYouNonce={focusForYouNonce}
              onActiveSurfaceChange={setFeedSurface}
            />
          )}

          {activeTab === "learn" && (
            <LearnScreen
              onEarnXp={(amount) => setXpEarned((prev) => prev + amount)}
              onRequireAuth={requireAuth}
            />
          )}

          {activeTab === "play" && (
            <PlayScreen
              onEarnXp={(amount) => setXpEarned((prev) => prev + amount)}
              onRequireAuth={requireAuth}
              onPressLeaderProfile={(entry) => {
                if (entry.isYou) {
                  requireAuth("Sign in to view your profile", () => setActiveTab("me"));
                } else {
                  setViewingLeader(entry);
                }
              }}
            />
          )}

          {activeTab === "me" && (
            <MeScreen
              profile={profile}
              xpEarned={xpEarned}
              userPosts={userPosts}
              savedItems={savedItems}
              likedItems={likedItems}
              drafts={drafts}
              onUpdateAvatar={(uri) =>
                setProfile((prev) => ({ ...prev, avatarUri: uri, avatar: { uri } }))
              }
              likedIds={likedIds}
              savedIds={savedIds}
              selectedOptions={selectedOptions}
              commentCounts={commentCounts}
              commentsByItem={commentsByItem}
              onToggleLike={handleToggleLike}
              onLikeOnly={handleLikeOnly}
              onToggleSave={handleToggleSave}
              onSelectDilemmaOption={handleSelectDilemmaOption}
              onAddCommentForItem={handleAddCommentForItem}
              onToggleCommentLikeForItem={handleToggleCommentLikeForItem}
              onPressHashtag={(tag) => {
                setSearchQuery(tag);
                setOverlay("search");
              }}
              onEditDraft={(draft) => {
                setEditingDraft(draft);
                setOverlay("create");
              }}
              onDeleteDraft={(id) => setDrafts((prev) => prev.filter((d) => d.id !== id))}
              onDeletePost={(id) => {
                setUserPostIds((prev) => prev.filter((pid) => pid !== id));
                setFeedItems((prev) => prev.filter((item) => item.id !== id));
              }}
              onEditProfile={() => setOverlay("edit-profile")}
              onOpenSettings={() => setOverlay("settings")}
            />
          )}
        </View>

        <BottomNavBar
          activeTab={activeTab}
          variant={navVariant}
          onSelectTab={(tab) => {
            if (tab === "me") {
              requireAuth("Sign in to view your profile", () => setActiveTab("me"));
              return;
            }
            setActiveTab(tab);
          }}
          onPressCreate={() => {
            requireAuth("Sign in to create a post", () => {
              setEditingDraft(null);
              setOverlay("create");
            });
          }}
        />
      </View>

      <CommentsSheet
        visible={activeCommentsItemId !== null}
        itemTitle={activeCommentsTitle}
        comments={activeCommentsItemId ? (commentsByItem[activeCommentsItemId] ?? []) : []}
        totalCount={activeCommentsItemId ? (commentCounts[activeCommentsItemId] ?? 0) : 0}
        onClose={() => setActiveCommentsItemId(null)}
        onAddComment={handleAddComment}
        onToggleCommentLike={handleToggleCommentLike}
      />

      <Modal
        visible={overlay === "search"}
        animationType="slide"
        onRequestClose={() => setOverlay("none")}
      >
        <SearchScreen
          key={searchQuery || "search-empty"}
          initialQuery={searchQuery}
          items={feedItems}
          onSelectPost={(post) => {
            setFeedItems((prev) => [post, ...prev.filter((i) => i.id !== post.id)]);
            setSearchQuery("");
            setOverlay("none");
            setActiveTab("feed");
            setFocusForYouNonce((n) => n + 1);
          }}
          onClose={() => {
            setSearchQuery("");
            setOverlay("none");
          }}
        />
      </Modal>

      <Modal
        visible={overlay === "notifications"}
        animationType="slide"
        onRequestClose={() => setOverlay("none")}
      >
        <NotificationsScreen
          notifications={notifications}
          onPressNotification={(notif) => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
            );
            setOverlay("none");

            if (notif.type === "follow") {
              setViewingLeader({
                rank: 4,
                name: notif.actor,
                city: "Takoradi",
                xp: 470,
              });
              return;
            }

            if (notif.type === "streak") {
              setActiveTab("me");
              return;
            }

            const target =
              feedItems.find((i) => i.id === notif.targetPostId) ?? feedItems[0];
            if (target) {
              setFeedItems((prev) => [target, ...prev.filter((i) => i.id !== target.id)]);
              setActiveTab("feed");
              setFocusForYouNonce((n) => n + 1);
              if (notif.type === "comment") {
                setActiveCommentsItemId(target.id);
              }
            }
          }}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onClose={() => setOverlay("none")}
        />
      </Modal>

      <Modal
        visible={overlay === "settings"}
        animationType="slide"
        onRequestClose={() => setOverlay("none")}
      >
        <SettingsScreen
          settings={appSettings}
          worlds={profile.worlds}
          onUpdateSettings={setAppSettings}
          onUpdateWorlds={(nextWorlds) => setProfile((prev) => ({ ...prev, worlds: nextWorlds }))}
          onClose={() => setOverlay("none")}
          onEditProfile={() => setOverlay("edit-profile")}
          onOpenNotifications={() => setOverlay("notifications")}
          onReplayOnboarding={() => {
            setOverlay("none");
            setShowOnboarding(true);
          }}
          onSignOut={() => {
            setAuthUser(null);
            setOverlay("none");
            setActiveTab("feed");
          }}
          onDeleteAccount={() => {
            setAuthUser(null);
            setOnboardingDone(false);
            setDrafts([]);
            setUserPostIds([]);
            setLikedIds({});
            setSavedIds({});
            setXpEarned(0);
            setOverlay("none");
            setActiveTab("feed");
            showToast("Account data cleared on this device");
          }}
        />
      </Modal>

      <Modal
        visible={overlay === "edit-profile"}
        animationType="slide"
        onRequestClose={() => setOverlay("none")}
      >
        <EditProfileModal
          profile={profile}
          onCancel={() => setOverlay("none")}
          onSave={(updated) => {
            setProfile(updated);
            setOverlay("none");
          }}
        />
      </Modal>

      <Modal
        visible={viewingLeader !== null}
        animationType="slide"
        onRequestClose={() => setViewingLeader(null)}
      >
        {viewingLeader && (
          <MeScreen
            isOwner={false}
            onClose={() => setViewingLeader(null)}
            profile={{
              name: viewingLeader.name,
              handle: `@${viewingLeader.name.toLowerCase().replace(/\s+/g, ".")}`,
              industry: "SME Founder",
              city: viewingLeader.city,
              bio: `Ranked #${viewingLeader.rank} this week in Ghana. Building sustainable margins and learning daily on Sankofa.`,
              worlds: ["Pricing", "Cash Flow", "Growth"],
              level: viewingLeader.rank <= 2 ? "Strategist" : "Builder",
              avatar: MOCK_PROFILE.avatar,
            }}
            xpEarned={viewingLeader.xp}
            streakDays={Math.max(4, 15 - viewingLeader.rank * 2)}
            completedCount={24 + (6 - viewingLeader.rank) * 5}
            userPosts={feedItems.slice(0, 3)}
            savedItems={[]}
            likedItems={[]}
            drafts={[]}
            likedIds={likedIds}
            savedIds={savedIds}
            selectedOptions={selectedOptions}
            commentCounts={commentCounts}
            commentsByItem={commentsByItem}
            onToggleLike={handleToggleLike}
            onLikeOnly={handleLikeOnly}
            onToggleSave={handleToggleSave}
            onSelectDilemmaOption={handleSelectDilemmaOption}
            onAddCommentForItem={handleAddCommentForItem}
            onToggleCommentLikeForItem={handleToggleCommentLikeForItem}
            onPressHashtag={(tag) => {
              setViewingLeader(null);
              setSearchQuery(tag);
              setOverlay("search");
            }}
            onEditDraft={() => undefined}
            onDeleteDraft={() => undefined}
            onEditProfile={() => undefined}
            onOpenSettings={() => undefined}
          />
        )}
      </Modal>

      <Modal
        visible={overlay === "create"}
        animationType="slide"
        onRequestClose={() => {
          setEditingDraft(null);
          setOverlay("none");
        }}
      >
        <CreateScenarioModal
          key={editingDraft?.id ?? "new-post"}
          initialDraft={editingDraft}
          onCancel={() => {
            setEditingDraft(null);
            setOverlay("none");
          }}
          onPostItem={handlePostItem}
          onSaveDraft={handleSaveDraft}
        />
      </Modal>
      <AuthSheet
        visible={authPromptReason !== null}
        reason={authPromptReason ?? "Sign in to continue"}
        onClose={() => {
          pendingActionRef.current = null;
          setAuthPromptReason(null);
        }}
        onAuthenticated={(user) => {
          setAuthUser(user);
          setAuthPromptReason(null);
          const pending = pendingActionRef.current;
          pendingActionRef.current = null;
          if (!onboardingDone) {
            setShowOnboarding(true);
          } else {
            pending?.();
          }
        }}
      />

      <OnboardingModal
        visible={showOnboarding}
        initialWorlds={profile.worlds}
        initialDailyGoal={appSettings.dailyGoal}
        onComplete={({ worlds, dailyGoal }) => {
          setProfile((prev) => ({ ...prev, worlds }));
          setAppSettings((prev) => ({ ...prev, dailyGoal }));
          setOnboardingDone(true);
          setShowOnboarding(false);
          showToast("Feed personalized for you");
        }}
      />
      {toastMessage && (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={styles.toastPill}>
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        </View>
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode="light">
        <SankofaAppShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  toastWrap: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 92,
    alignItems: "center",
  },
  toastPill: {
    backgroundColor: "#14213D",
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
  },
  toastText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
});
