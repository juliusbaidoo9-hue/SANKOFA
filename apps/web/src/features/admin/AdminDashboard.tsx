"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
  Switch,
} from "@headlessui/react";
import {
  Bars3Icon,
  CalendarDaysIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChevronUpDownIcon,
  CloudArrowUpIcon,
  Cog6ToothIcon,
  DocumentTextIcon,
  EllipsisHorizontalIcon,
  EyeIcon,
  InboxStackIcon,
  PencilSquareIcon,
  PlusIcon,
  UsersIcon,
  VideoCameraIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import { getFirebaseClientAuth } from "@/lib/firebase-client";
import { MobilePostPreview } from "./MobilePostPreview";

export type ContentType = "VIDEO_STORY" | "DILEMMA" | "DAILY_PULSE";
export type ContentStatus =
  | "PUBLISHED"
  | "SCHEDULED"
  | "IN_REVIEW"
  | "DRAFT"
  | "ARCHIVED"
  | "REJECTED";
export type Channel = "Business" | "Finance" | "For You";
export type SankofaRole = "LEARNER" | "VERIFIED_EXPERT" | "EDITOR" | "MODERATOR" | "ADMIN";

export interface AuthenticatedAdmin {
  id: string;
  email: string | null;
  firstName: string | null;
  role: string;
}

interface CmsContentItem {
  id: string;
  isSystemPost: boolean;
  type: ContentType;
  channel: string;
  status: ContentStatus;
  title: string;
  body: string | null;
  hashtags: string[];
  canvasStyle?: { backgroundColor?: string; textColor?: string } | null;
  quizOptions?: Array<{ id: string; label: string; isBest: boolean; explanation?: string }> | null;
  videoUrl: string | null;
  videoFileName: string | null;
  scheduledFor: string | null;
  publishedAt: string | null;
  authorName: string;
  authorCity: string;
  updatedAt: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  city: string;
  role: SankofaRole;
  isActive: boolean;
  createdAt: string;
}

type AdminSection = "overview" | "content" | "moderation" | "users" | "settings";

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}> = [
  { id: "overview", label: "Overview", icon: ChartBarIcon },
  { id: "content", label: "Content CMS", icon: DocumentTextIcon },
  { id: "moderation", label: "Moderation", icon: InboxStackIcon },
  { id: "users", label: "Users & Roles", icon: UsersIcon },
  { id: "settings", label: "Settings", icon: Cog6ToothIcon },
];

const STATUS_FILTERS: Array<ContentStatus | "ALL"> = [
  "ALL",
  "PUBLISHED",
  "SCHEDULED",
  "IN_REVIEW",
  "DRAFT",
  "ARCHIVED",
];

const APP_MEMBER_ROLES: SankofaRole[] = ["LEARNER", "VERIFIED_EXPERT"];
const STAFF_ROLES: SankofaRole[] = ["EDITOR", "MODERATOR", "ADMIN"];

function isStaffRole(role: SankofaRole): boolean {
  return role === "ADMIN" || role === "EDITOR" || role === "MODERATOR";
}

function statusBadgeClasses(status: ContentStatus): string {
  if (status === "PUBLISHED") return "bg-emerald-50 text-emerald-700";
  if (status === "SCHEDULED") return "bg-indigo-50 text-indigo-700";
  if (status === "IN_REVIEW") return "bg-amber-50 text-amber-700";
  if (status === "REJECTED") return "bg-red-50 text-red-700";
  if (status === "ARCHIVED") return "bg-neutral-100 text-neutral-500";
  return "bg-slate-100 text-slate-700";
}

function formatType(type: ContentType): string {
  if (type === "VIDEO_STORY") return "Video Story";
  if (type === "DILEMMA") return "Scenario";
  return "Daily Pulse";
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

interface AdminDashboardProps {
  currentAdmin?: AuthenticatedAdmin;
  onSignOut?: () => void;
}

export function AdminDashboard({ currentAdmin, onSignOut }: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>("overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [content, setContent] = useState<CmsContentItem[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<ContentStatus | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [userDirectoryTab, setUserDirectoryTab] = useState<"members" | "team">("members");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;
  const [previewContentId, setPreviewContentId] = useState<string | null>(null);
  const previewContent = content.find((c) => c.id === previewContentId) ?? null;

  // Create / Edit Content Dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newHashtags, setNewHashtags] = useState("");
  const [newType, setNewType] = useState<ContentType>("VIDEO_STORY");
  const [newChannel, setNewChannel] = useState<Channel>("Business");
  const [publishMode, setPublishMode] = useState<"NOW" | "DRAFT" | "SCHEDULE">("NOW");
  const [scheduledFor, setScheduledFor] = useState("");
  const [videoFileName, setVideoFileName] = useState<string | null>(null);
  const [uploadedMediaUrl, setUploadedMediaUrl] = useState<string | null>(null);
  const [uploadedMediaType, setUploadedMediaType] = useState<"image" | "video" | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDimensions, setVideoDimensions] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Add Dashboard User Modal state
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffCity, setStaffCity] = useState("Accra");
  const [staffRole, setStaffRole] = useState<SankofaRole>("EDITOR");
  const [staffFormError, setStaffFormError] = useState<string | null>(null);

  // Settings switches
  const [guestModeEnabled, setGuestModeEnabled] = useState(true);
  const [requireReviewBeforePublish, setRequireReviewBeforePublish] = useState(false);
  const [storageProvider, setStorageProvider] = useState<"R2" | "S3">("R2");

  const authedFetch = useCallback(async (url: string, init?: RequestInit) => {
    const token = await getFirebaseClientAuth().currentUser?.getIdToken();
    const res = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
    const json = (await res.json()) as { data?: unknown; error?: { message?: string } };
    if (!res.ok) {
      throw new Error(json.error?.message ?? `Request failed (${res.status})`);
    }
    return json.data;
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    setApiError(null);
    try {
      const [contentRows, userRows] = await Promise.all([
        authedFetch("/api/v1/admin/content") as Promise<CmsContentItem[]>,
        authedFetch("/api/v1/admin/users") as Promise<AdminUserRow[]>,
      ]);
      setContent(Array.isArray(contentRows) ? contentRows : []);
      setUsers(Array.isArray(userRows) ? userRows : []);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoadingData(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const appMembers = useMemo(() => users.filter((u) => !isStaffRole(u.role)), [users]);
  const dashboardTeam = useMemo(() => users.filter((u) => isStaffRole(u.role)), [users]);
  const visibleUsers = userDirectoryTab === "members" ? appMembers : dashboardTeam;

  const moderationItems = useMemo(
    () => content.filter((c) => !c.isSystemPost && c.status === "IN_REVIEW"),
    [content],
  );

  const filteredContent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return content.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.authorName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [content, statusFilter, searchQuery]);

  async function uploadFileToServer(file: File, mediaType: "image" | "video", previewUrl: string) {
    setUploadingMedia(true);
    setUploadProgress(35);
    try {
      const token = await getFirebaseClientAuth().currentUser?.getIdToken();
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/v1/admin/uploads", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const json = (await res.json()) as {
        data?: { url: string; fileName: string; mediaType: "image" | "video" };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message ?? `Upload failed (${res.status})`);
      }

      setUploadedMediaUrl(json.data.url);
      setUploadedMediaType(mediaType);
      setVideoFileName(json.data.fileName);
      setVideoPreviewUrl(previewUrl);
      setUploadProgress(100);
    } catch (err) {
      URL.revokeObjectURL(previewUrl);
      setUploadedMediaUrl(null);
      setUploadedMediaType(null);
      setVideoFileName(null);
      setVideoPreviewUrl(null);
      setUploadProgress(0);
      setVideoError(err instanceof Error ? err.message : "Failed to upload media file.");
    } finally {
      setUploadingMedia(false);
    }
  }

  function handleMediaFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);
    setVideoDimensions(null);
    setUploadedMediaUrl(null);

    const objectUrl = URL.createObjectURL(file);

    if (file.type.startsWith("image/")) {
      const img = new window.Image();
      img.onload = () => {
        setVideoDimensions(`${img.naturalWidth}×${img.naturalHeight}`);
        void uploadFileToServer(file, "image", objectUrl);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setVideoError("Could not read image. Please upload a valid JPG, PNG, or WebP picture.");
      };
      img.src = objectUrl;
      return;
    }

    if (file.type.startsWith("video/")) {
      const probe = document.createElement("video");
      probe.preload = "metadata";
      probe.onloadedmetadata = () => {
        const w = probe.videoWidth;
        const h = probe.videoHeight;
        const ratio = h > 0 ? w / h : 0;
        if (ratio < 0.52 || ratio > 0.62) {
          URL.revokeObjectURL(objectUrl);
          setVideoFileName(null);
          setVideoPreviewUrl(null);
          setUploadProgress(0);
          setVideoError(
            `Video must be 9:16 vertical (detected ${w}×${h}). Please upload a portrait 9:16 video.`,
          );
          return;
        }

        setVideoDimensions(`${w}×${h}`);
        void uploadFileToServer(file, "video", objectUrl);
      };
      probe.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        setVideoError("Could not read video metadata. Please upload a valid MP4 or MOV file.");
      };
      probe.src = objectUrl;
      return;
    }

    URL.revokeObjectURL(objectUrl);
    setVideoError("Unsupported format. Please select a JPG, PNG, WebP picture or 9:16 MP4/MOV video.");
  }

  function openEditModal(item: CmsContentItem) {
    setPreviewContentId(null);
    setEditingContentId(item.id);
    setNewTitle(item.title);
    setNewBody(item.body ?? "");
    setNewHashtags(item.hashtags.join(" "));
    setNewType(item.type);
    setNewChannel(
      item.channel === "Business" || item.channel === "Finance" ? item.channel : "For You",
    );
    setPublishMode(
      item.status === "DRAFT" ? "DRAFT" : item.status === "SCHEDULED" ? "SCHEDULE" : "NOW",
    );
    setScheduledFor(item.scheduledFor ? item.scheduledFor.slice(0, 16) : "");
    setVideoFileName(item.videoFileName);
    setUploadedMediaUrl(item.videoUrl);
    setUploadedMediaType(
      item.videoUrl && /\.(jpe?g|png|webp)(\?.*)?$/i.test(item.videoUrl)
        ? "image"
        : item.videoUrl
          ? "video"
          : null,
    );
    setVideoPreviewUrl(item.videoUrl);
    setVideoDimensions(null);
    setVideoError(null);
    setUploadProgress(item.videoUrl ? 100 : 0);
    setUploadingMedia(false);
    setCreateOpen(true);
  }

  function resetCreateModal() {
    setEditingContentId(null);
    setNewTitle("");
    setNewBody("");
    setNewHashtags("");
    setPublishMode("NOW");
    setScheduledFor("");
    setVideoFileName(null);
    setUploadedMediaUrl(null);
    setUploadedMediaType(null);
    setVideoPreviewUrl(null);
    setVideoDimensions(null);
    setVideoError(null);
    setUploadProgress(0);
    setUploadingMedia(false);
    setCreateOpen(false);
  }

  async function handleCreateOfficialPost(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || uploadingMedia) return;

    const parsedHashtags = newHashtags
      .split(/[\s,]+/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));

    if (editingContentId) {
      try {
        const updated = (await authedFetch(`/api/v1/admin/content/${editingContentId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: newTitle.trim(),
            body: newBody.trim() || null,
            type: newType,
            channel: newChannel,
            hashtags: parsedHashtags,
            videoUrl: uploadedMediaUrl,
            videoFileName: videoFileName,
            scheduledFor: publishMode === "SCHEDULE" && scheduledFor ? scheduledFor : null,
          }),
        })) as CmsContentItem;
        setContent((prev) => prev.map((item) => (item.id === editingContentId ? updated : item)));
        resetCreateModal();
      } catch (err) {
        setApiError(err instanceof Error ? err.message : "Failed to save post changes.");
      }
      return;
    }

    const status: ContentStatus =
      publishMode === "DRAFT"
        ? "DRAFT"
        : publishMode === "SCHEDULE"
          ? "SCHEDULED"
          : requireReviewBeforePublish
            ? "IN_REVIEW"
            : "PUBLISHED";

    try {
      const created = (await authedFetch("/api/v1/admin/content", {
        method: "POST",
        body: JSON.stringify({
          title: newTitle.trim(),
          body: newBody.trim() || undefined,
          type: newType,
          channel: newChannel,
          status,
          hashtags: parsedHashtags.length > 0 ? parsedHashtags : undefined,
          videoUrl: uploadedMediaUrl ?? undefined,
          videoFileName: videoFileName ?? undefined,
          scheduledFor: publishMode === "SCHEDULE" && scheduledFor ? scheduledFor : undefined,
        }),
      })) as CmsContentItem;
      setContent((prev) => [created, ...prev]);
      resetCreateModal();
      setSection("content");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to create post.");
    }
  }

  async function handleUpdateContentStatus(id: string, status: ContentStatus) {
    try {
      const updated = (await authedFetch(`/api/v1/admin/content/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      })) as CmsContentItem;
      setContent((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function handleAddDashboardUser(e: React.FormEvent) {
    e.preventDefault();
    setStaffFormError(null);
    if (!staffName.trim() || !staffEmail.trim() || staffPassword.length < 8) {
      setStaffFormError("Name, email, and an 8+ character password are required.");
      return;
    }

    try {
      const created = (await authedFetch("/api/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: staffName.trim(),
          email: staffEmail.trim(),
          password: staffPassword,
          city: staffCity.trim() || "Accra",
          role: staffRole,
        }),
      })) as AdminUserRow;
      setUsers((prev) => [created, ...prev]);
      setStaffName("");
      setStaffEmail("");
      setStaffPassword("");
      setStaffCity("Accra");
      setStaffRole("EDITOR");
      setAddStaffOpen(false);
      setUserDirectoryTab("team");
    } catch (err) {
      setStaffFormError(err instanceof Error ? err.message : "Failed to create user.");
    }
  }

  async function handleChangeRole(userId: string, role: SankofaRole) {
    try {
      const updated = (await authedFetch(`/api/v1/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      })) as AdminUserRow;
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to update role.");
    }
  }

  async function handleToggleSuspendUser(user: AdminUserRow) {
    try {
      const updated = (await authedFetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !user.isActive }),
      })) as AdminUserRow;
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to update account status.");
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#14213D] text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <span className="text-base font-bold tracking-tight">Sankofa CMS</span>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setMobileSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-white/14 text-white"
                  : "text-white/70 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.id === "moderation" && moderationItems.length > 0 && (
                <span className="rounded-full bg-[#FF6F61] px-2 py-0.5 text-xs font-bold text-white">
                  {moderationItems.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-4">
        {currentAdmin && (
          <div className="rounded-lg bg-white/8 px-3 py-2">
            <p className="truncate text-xs font-semibold text-white">
              {currentAdmin.firstName ?? currentAdmin.email}
            </p>
            <p className="truncate text-[11px] text-white/60">
              {currentAdmin.role} · {currentAdmin.email}
            </p>
          </div>
        )}
        <a
          href="/docs"
          className="block rounded-lg bg-white/10 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-white/15"
        >
          Open API Swagger Docs →
        </a>
        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="block w-full rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white"
          >
            Sign out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#2B2B2B]">
      {/* Mobile Sidebar Drawer */}
      <Dialog
        open={mobileSidebarOpen}
        onClose={setMobileSidebarOpen}
        className="relative z-50 lg:hidden"
      >
        <DialogBackdrop className="fixed inset-0 bg-black/50" />
        <div className="fixed inset-0 flex">
          <DialogPanel className="relative w-64 max-w-xs">{sidebarContent}</DialogPanel>
        </div>
      </Dialog>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E9E9E6] bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg p-2 text-[#14213D] hover:bg-[#F7F7F5] lg:hidden"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-bold text-[#14213D]">
              {NAV_ITEMS.find((n) => n.id === section)?.label}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#14213D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e3159]"
          >
            <PlusIcon className="h-4 w-4" />
            New Post
          </button>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-8">
          {apiError && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#D64545]">
              <span>{apiError}</span>
              <button type="button" onClick={() => setApiError(null)} className="font-bold">
                Dismiss
              </button>
            </div>
          )}

          {loadingData ? (
            <div role="status" aria-label="Loading dashboard" className="space-y-6 animate-pulse">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E9E9E6] bg-white p-5 space-y-3"
                  >
                    <div className="h-3 w-24 rounded bg-[#E9E9E6]" />
                    <div className="h-7 w-14 rounded bg-[#E9E9E6]" />
                    <div className="h-3 w-32 rounded bg-[#F0F0ED]" />
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-[#E9E9E6] bg-white">
                <div className="border-b border-[#E9E9E6] px-5 py-4">
                  <div className="h-4 w-32 rounded bg-[#E9E9E6]" />
                </div>
                <div className="divide-y divide-[#E9E9E6]">
                  {[0, 1, 2, 3].map((row) => (
                    <div key={row} className="flex items-center justify-between px-5 py-4">
                      <div className="space-y-2">
                        <div className="h-3.5 w-64 rounded bg-[#E9E9E6]" />
                        <div className="h-3 w-40 rounded bg-[#F0F0ED]" />
                      </div>
                      <div className="h-5 w-20 rounded-full bg-[#E9E9E6]" />
                    </div>
                  ))}
                </div>
              </div>
              <span className="sr-only">Loading dashboard</span>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {section === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      {
                        label: "Published Units",
                        value: content.filter((c) => c.status === "PUBLISHED").length,
                        sub: "Live in PostgreSQL",
                      },
                      {
                        label: "Pending Moderation",
                        value: moderationItems.length,
                        sub: "Community submissions",
                      },
                      {
                        label: "App Users",
                        value: appMembers.length,
                        sub: "Learners & Verified Experts",
                      },
                      {
                        label: "Dashboard Team",
                        value: dashboardTeam.length,
                        sub: "Admins · Editors · Moderators",
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-[#E9E9E6] bg-white p-5"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          {stat.label}
                        </p>
                        <p className="mt-2 text-2xl font-bold text-[#14213D]">{stat.value}</p>
                        <p className="mt-1 text-xs text-neutral-500">{stat.sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#E9E9E6] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E9E9E6] px-5 py-4">
                      <h2 className="text-sm font-bold text-[#14213D]">Recent Content</h2>
                      <button
                        type="button"
                        onClick={() => setSection("content")}
                        className="text-xs font-semibold text-[#C3473D] hover:underline"
                      >
                        View all →
                      </button>
                    </div>
                    <div className="divide-y divide-[#E9E9E6]">
                      {content.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setPreviewContentId(item.id)}
                          className="flex cursor-pointer items-center justify-between px-5 py-3.5 text-sm transition hover:bg-[#F7F7F5]/80"
                        >
                          <div>
                            <p className="font-semibold text-[#14213D]">{item.title}</p>
                            <p className="text-xs text-neutral-500">
                              {formatType(item.type)} · {item.channel} · {item.authorName}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClasses(
                              item.status,
                            )}`}
                          >
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* CONTENT CMS */}
              {section === "content" && (
                <div className="space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search content by title or author..."
                      className="w-full rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D] sm:max-w-xs"
                    />

                    <Listbox value={statusFilter} onChange={setStatusFilter}>
                      <div className="relative w-48">
                        <ListboxButton className="flex w-full items-center justify-between rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2 text-sm font-medium text-[#14213D]">
                          <span>Status: {statusFilter.replace("_", " ")}</span>
                          <ChevronUpDownIcon className="h-4 w-4 text-neutral-400" />
                        </ListboxButton>
                        <ListboxOptions className="absolute right-0 z-20 mt-1 w-full rounded-lg border border-[#E9E9E6] bg-white p-1 shadow-lg">
                          {STATUS_FILTERS.map((st) => (
                            <ListboxOption
                              key={st}
                              value={st}
                              className="cursor-pointer rounded-md px-3 py-2 text-sm text-[#2B2B2B] data-[focus]:bg-[#F7F7F5]"
                            >
                              {st.replace("_", " ")}
                            </ListboxOption>
                          ))}
                        </ListboxOptions>
                      </div>
                    </Listbox>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-[#E9E9E6] bg-white">
                    <table className="min-w-full divide-y divide-[#E9E9E6] text-left text-sm">
                      <thead className="bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        <tr>
                          <th className="px-5 py-3">Title</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Channel</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Views</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E9E9E6]">
                        {filteredContent.map((item) => (
                          <tr
                            key={item.id}
                            onClick={() => setPreviewContentId(item.id)}
                            className="cursor-pointer transition hover:bg-[#F7F7F5]/60"
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-[#14213D]">{item.title}</p>
                              <p className="text-xs text-neutral-500">
                                {item.authorName} · {formatDate(item.updatedAt)}
                                {item.scheduledFor
                                  ? ` · Scheduled: ${formatDate(item.scheduledFor)}`
                                  : ""}
                                {item.videoFileName ? ` · Video: ${item.videoFileName}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-neutral-600">
                              {formatType(item.type)}
                            </td>
                            <td className="px-4 py-3.5 text-neutral-600">{item.channel}</td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClasses(
                                  item.status,
                                )}`}
                              >
                                {item.status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-neutral-600">
                              {item.viewsCount.toLocaleString()}
                            </td>
                            <td
                              className="px-4 py-3.5 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="relative inline-block text-left">
                                <Menu>
                                  <MenuButton className="rounded-lg p-1.5 text-neutral-500 hover:bg-[#F7F7F5] hover:text-[#14213D]">
                                    <EllipsisHorizontalIcon className="h-5 w-5" />
                                  </MenuButton>
                                  <MenuItems className="absolute right-0 z-20 mt-1 w-44 rounded-lg border border-[#E9E9E6] bg-white p-1 shadow-lg">
                                    <MenuItem>
                                      <button
                                        type="button"
                                        onClick={() => setPreviewContentId(item.id)}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-xs font-semibold text-[#14213D] data-[focus]:bg-[#F7F7F5]"
                                      >
                                        <EyeIcon className="h-3.5 w-3.5" />
                                        Preview post
                                      </button>
                                    </MenuItem>
                                    <MenuItem>
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(item)}
                                        className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-xs font-semibold text-[#14213D] data-[focus]:bg-[#F7F7F5]"
                                      >
                                        <PencilSquareIcon className="h-3.5 w-3.5" />
                                        Edit post
                                      </button>
                                    </MenuItem>
                                    {item.status !== "PUBLISHED" && (
                                      <MenuItem>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateContentStatus(item.id, "PUBLISHED")
                                          }
                                          className="block w-full rounded-md px-3 py-1.5 text-left text-xs font-medium text-emerald-700 data-[focus]:bg-emerald-50"
                                        >
                                          Publish live
                                        </button>
                                      </MenuItem>
                                    )}
                                    {item.status !== "IN_REVIEW" && (
                                      <MenuItem>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateContentStatus(item.id, "IN_REVIEW")
                                          }
                                          className="block w-full rounded-md px-3 py-1.5 text-left text-xs font-medium text-amber-700 data-[focus]:bg-amber-50"
                                        >
                                          Move to review
                                        </button>
                                      </MenuItem>
                                    )}
                                    {item.status !== "ARCHIVED" && (
                                      <MenuItem>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleUpdateContentStatus(item.id, "ARCHIVED")
                                          }
                                          className="block w-full rounded-md px-3 py-1.5 text-left text-xs font-medium text-neutral-600 data-[focus]:bg-neutral-100"
                                        >
                                          Archive
                                        </button>
                                      </MenuItem>
                                    )}
                                  </MenuItems>
                                </Menu>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MODERATION QUEUE (Live community submissions in IN_REVIEW) */}
              {section === "moderation" && (
                <div className="space-y-3">
                  {moderationItems.length === 0 ? (
                    <div className="rounded-xl border border-[#E9E9E6] bg-white p-8 text-center text-sm text-neutral-500">
                      All caught up! No pending community submissions.
                    </div>
                  ) : (
                    moderationItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E9E9E6] bg-white p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs text-neutral-500">
                            <span className="font-bold text-[#14213D]">{item.authorName}</span>
                            <span>· {item.authorCity}</span>
                            <span>· {formatType(item.type)}</span>
                            <span>· {formatDate(item.updatedAt)}</span>
                          </div>
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                            IN REVIEW
                          </span>
                        </div>

                        <p className="mt-3 text-sm font-medium leading-relaxed text-[#2B2B2B]">
                          {item.title}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex gap-2">
                            {item.hashtags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-[#F7F7F5] px-2.5 py-0.5 text-xs font-semibold text-[#14213D]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewContentId(item.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E9E9E6] px-3 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-[#F7F7F5]"
                            >
                              <EyeIcon className="h-3.5 w-3.5" />
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E9E9E6] px-3 py-1.5 text-xs font-semibold text-[#14213D] hover:bg-[#F7F7F5]"
                            >
                              <PencilSquareIcon className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleUpdateContentStatus(item.id, "REJECTED")}
                              className="rounded-lg border border-[#E9E9E6] px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleUpdateContentStatus(item.id, "PUBLISHED")}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#3EB489] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#349b76]"
                            >
                              <CheckCircleIcon className="h-4 w-4" />
                              Approve &amp; Publish
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* USERS & ROLES (Isolated App Users vs. Dashboard Team) */}
              {section === "users" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex rounded-xl border border-[#E9E9E6] bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setUserDirectoryTab("members")}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          userDirectoryTab === "members"
                            ? "bg-[#14213D] text-white"
                            : "text-neutral-600 hover:text-[#14213D]"
                        }`}
                      >
                        App Users ({appMembers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserDirectoryTab("team")}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                          userDirectoryTab === "team"
                            ? "bg-[#14213D] text-white"
                            : "text-neutral-600 hover:text-[#14213D]"
                        }`}
                      >
                        Dashboard Team ({dashboardTeam.length})
                      </button>
                    </div>

                    {userDirectoryTab === "team" && (
                      <button
                        type="button"
                        onClick={() => setAddStaffOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#14213D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1e3159]"
                      >
                        <PlusIcon className="h-4 w-4" />
                        Add Dashboard User
                      </button>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-xl border border-[#E9E9E6] bg-white">
                    <table className="min-w-full divide-y divide-[#E9E9E6] text-left text-sm">
                      <thead className="bg-[#F7F7F5] text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        <tr>
                          <th className="px-5 py-3">
                            {userDirectoryTab === "members" ? "App User" : "Team Member"}
                          </th>
                          <th className="px-4 py-3">City</th>
                          <th className="px-4 py-3">Role</th>
                          <th className="px-4 py-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E9E9E6]">
                        {visibleUsers.map((u) => (
                          <tr
                            key={u.id}
                            onClick={() => setSelectedUserId(u.id)}
                            className="cursor-pointer transition hover:bg-[#F7F7F5]"
                          >
                            <td className="px-5 py-3.5">
                              <p className="font-semibold text-[#14213D]">{u.name}</p>
                              <p className="text-xs text-neutral-500">{u.email}</p>
                            </td>
                            <td className="px-4 py-3.5 text-neutral-600">{u.city}</td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-[#14213D]">
                                {u.role.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  u.isActive
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {u.isActive ? "ACTIVE" : "SUSPENDED"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SETTINGS */}
              {section === "settings" && (
                <div className="max-w-2xl space-y-4">
                  <div className="rounded-xl border border-[#E9E9E6] bg-white p-5 space-y-4">
                    <h2 className="text-sm font-bold text-[#14213D]">Platform Controls</h2>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#14213D]">Guest Browsing Mode</p>
                        <p className="text-xs text-neutral-500">
                          Allow visitors to browse the Feed before signing in via Firebase Auth.
                        </p>
                      </div>
                      <Switch
                        checked={guestModeEnabled}
                        onChange={setGuestModeEnabled}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          guestModeEnabled ? "bg-[#3EB489]" : "bg-neutral-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            guestModeEnabled ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </Switch>
                    </div>

                    <div className="border-t border-[#E9E9E6] pt-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#14213D]">
                          Editorial Review Required
                        </p>
                        <p className="text-xs text-neutral-500">
                          Hold newly drafted official posts in In Review before publishing.
                        </p>
                      </div>
                      <Switch
                        checked={requireReviewBeforePublish}
                        onChange={setRequireReviewBeforePublish}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          requireReviewBeforePublish ? "bg-[#3EB489]" : "bg-neutral-300"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            requireReviewBeforePublish ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </Switch>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E9E9E6] bg-white p-5 space-y-3">
                    <h2 className="text-sm font-bold text-[#14213D]">Auth &amp; Media Storage</h2>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-600">Authentication Provider</span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Firebase Auth (Live)
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-600">S3-Compatible Object Storage</span>
                      <div className="flex gap-1.5">
                        {(["R2", "S3"] as const).map((provider) => (
                          <button
                            key={provider}
                            type="button"
                            onClick={() => setStorageProvider(provider)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                              storageProvider === provider
                                ? "bg-[#14213D] text-white"
                                : "bg-[#F7F7F5] text-neutral-600"
                            }`}
                          >
                            {provider === "R2" ? "Cloudflare R2" : "AWS S3"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Add Dashboard Team User Modal (Creates real Firebase + PostgreSQL account) */}
      <Dialog open={addStaffOpen} onClose={() => undefined} className="relative z-50">
        <DialogBackdrop className="fixed inset-0 bg-black/45" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-bold text-[#14213D]">
                Add Dashboard User
              </DialogTitle>
              <button
                type="button"
                onClick={() => setAddStaffOpen(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-[#F7F7F5] hover:text-[#14213D]"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddDashboardUser(e)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Full Name
                </label>
                <input
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Kofi Boateng"
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] px-3.5 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Work Email
                </label>
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="kofi@sankofa.app"
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] px-3.5 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Temporary Password
                </label>
                <input
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] px-3.5 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    City
                  </label>
                  <input
                    value={staffCity}
                    onChange={(e) => setStaffCity(e.target.value)}
                    placeholder="Accra"
                    className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] px-3.5 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Dashboard Role
                  </label>
                  <Listbox value={staffRole} onChange={setStaffRole}>
                    <div className="relative mt-1.5">
                      <ListboxButton className="flex w-full items-center justify-between rounded-lg border border-[#E9E9E6] bg-white px-3 py-2 text-sm font-medium text-[#14213D]">
                        <span>{staffRole}</span>
                        <ChevronUpDownIcon className="h-4 w-4 text-neutral-400" />
                      </ListboxButton>
                      <ListboxOptions className="absolute z-20 mt-1 w-full rounded-lg border border-[#E9E9E6] bg-white p-1 shadow-lg">
                        {STAFF_ROLES.map((role) => (
                          <ListboxOption
                            key={role}
                            value={role}
                            className="cursor-pointer rounded-md px-3 py-2 text-xs font-semibold text-[#2B2B2B] data-[focus]:bg-[#F7F7F5]"
                          >
                            {role}
                          </ListboxOption>
                        ))}
                      </ListboxOptions>
                    </div>
                  </Listbox>
                </div>
              </div>

              {staffFormError && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-[#D64545]">
                  {staffFormError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddStaffOpen(false)}
                  className="rounded-lg border border-[#E9E9E6] px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-[#F7F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#14213D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e3159]"
                >
                  Create Dashboard User
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>

      {/* Right-Side Slide-Over User Details & Actions Drawer */}
      <Dialog
        open={selectedUser !== null}
        onClose={() => setSelectedUserId(null)}
        className="relative z-50"
      >
        <DialogBackdrop className="fixed inset-0 bg-black/35" />
        <div className="fixed inset-0 flex justify-end">
          <DialogPanel className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            {selectedUser && (
              <>
                <div className="flex items-center justify-between border-b border-[#E9E9E6] px-6 py-4">
                  <div>
                    <DialogTitle className="text-base font-bold text-[#14213D]">
                      {selectedUser.name}
                    </DialogTitle>
                    <p className="text-xs text-neutral-500">
                      {selectedUser.email} · {selectedUser.city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    className="rounded-lg p-1.5 text-neutral-400 hover:bg-[#F7F7F5] hover:text-[#14213D]"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 space-y-6 overflow-y-auto p-6">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#F7F7F5] p-3.5 text-center">
                      <p className="text-sm font-bold text-[#14213D]">
                        {selectedUser.role.replace("_", " ")}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-neutral-500">Role</p>
                    </div>
                    <div className="rounded-xl bg-[#F7F7F5] p-3.5 text-center">
                      <p
                        className={`text-sm font-bold ${
                          selectedUser.isActive ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {selectedUser.isActive ? "ACTIVE" : "SUSPENDED"}
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-neutral-500">Status</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Assign Role (RBAC)
                    </label>
                    <Listbox
                      value={selectedUser.role}
                      onChange={(role) => void handleChangeRole(selectedUser.id, role)}
                    >
                      <div className="relative mt-1.5">
                        <ListboxButton className="flex w-full items-center justify-between rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#14213D]">
                          <span>{selectedUser.role.replace("_", " ")}</span>
                          <ChevronUpDownIcon className="h-4 w-4 text-neutral-400" />
                        </ListboxButton>
                        <ListboxOptions className="absolute z-20 mt-1 w-full rounded-lg border border-[#E9E9E6] bg-white p-1 shadow-lg">
                          {(isStaffRole(selectedUser.role) ? STAFF_ROLES : APP_MEMBER_ROLES).map(
                            (role) => (
                              <ListboxOption
                                key={role}
                                value={role}
                                className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-[#2B2B2B] data-[focus]:bg-[#F7F7F5]"
                              >
                                {role.replace("_", " ")}
                              </ListboxOption>
                            ),
                          )}
                        </ListboxOptions>
                      </div>
                    </Listbox>
                  </div>

                  <div className="space-y-2.5 border-t border-[#E9E9E6] pt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Account Actions
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleToggleSuspendUser(selectedUser)}
                      className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                        selectedUser.isActive
                          ? "bg-red-50 text-[#D64545] hover:bg-red-100"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      {selectedUser.isActive ? "Suspend Account" : "Reactivate Account"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </DialogPanel>
        </div>
      </Dialog>

      {/* Mobile-Accurate Post Preview Modal */}
      <Dialog
        open={previewContent !== null}
        onClose={() => setPreviewContentId(null)}
        className="relative z-50"
      >
        <DialogBackdrop className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" />
        <div className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4">
          <DialogPanel className="w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {previewContent && (
              <div className="grid grid-cols-1 md:grid-cols-[360px_1fr]">
                {/* Left: Pixel-Accurate Mobile App Feed Preview */}
                <div className="flex items-center justify-center bg-[#F7F7F5] p-5 border-b md:border-b-0 md:border-r border-[#E9E9E6]">
                  <MobilePostPreview item={previewContent} />
                </div>

                {/* Right: Editorial Details & Context-Aware Status Controls */}
                <div className="flex flex-col justify-between p-6">
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClasses(
                              previewContent.status,
                            )}`}
                          >
                            {previewContent.status.replace("_", " ")}
                          </span>
                          <span className="text-xs font-medium text-neutral-500">
                            {previewContent.isSystemPost ? "Official Post" : "Community Post"}
                          </span>
                        </div>
                        <DialogTitle className="mt-2 text-lg font-bold text-[#14213D]">
                          {previewContent.title}
                        </DialogTitle>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewContentId(null)}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-[#F7F7F5] hover:text-[#14213D]"
                      >
                        <XMarkIcon className="h-5 w-5" />
                      </button>
                    </div>

                    {previewContent.body && (
                      <div className="rounded-xl bg-[#F7F7F5] p-4 text-sm leading-relaxed text-[#2B2B2B]">
                        {previewContent.body}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-lg border border-[#E9E9E6] p-3">
                        <p className="font-semibold uppercase tracking-wider text-neutral-400">
                          Format &amp; Channel
                        </p>
                        <p className="mt-1 font-semibold text-[#14213D]">
                          {formatType(previewContent.type)} · {previewContent.channel}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E9E9E6] p-3">
                        <p className="font-semibold uppercase tracking-wider text-neutral-400">
                          Author
                        </p>
                        <p className="mt-1 font-semibold text-[#14213D]">
                          {previewContent.authorName} ({previewContent.authorCity})
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E9E9E6] p-3">
                        <p className="font-semibold uppercase tracking-wider text-neutral-400">
                          Engagement
                        </p>
                        <p className="mt-1 font-semibold text-[#14213D]">
                          {previewContent.viewsCount.toLocaleString()} views ·{" "}
                          {previewContent.likesCount} likes · {previewContent.commentsCount}{" "}
                          comments
                        </p>
                      </div>
                      <div className="rounded-lg border border-[#E9E9E6] p-3">
                        <p className="font-semibold uppercase tracking-wider text-neutral-400">
                          {previewContent.scheduledFor ? "Scheduled For" : "Last Updated"}
                        </p>
                        <p className="mt-1 font-semibold text-[#14213D]">
                          {formatDate(previewContent.scheduledFor ?? previewContent.updatedAt)}
                        </p>
                      </div>
                    </div>

                    {previewContent.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {previewContent.hashtags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[#F7F7F5] px-2.5 py-1 text-xs font-semibold text-[#14213D]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Context-Aware Status & Edit Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E9E9E6] pt-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(previewContent)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9E9E6] px-4 py-2 text-xs font-semibold text-[#14213D] hover:bg-[#F7F7F5]"
                    >
                      <PencilSquareIcon className="h-3.5 w-3.5" />
                      Edit post
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {previewContent.status !== "PUBLISHED" && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateContentStatus(previewContent.id, "PUBLISHED")
                          }
                          className="rounded-lg bg-[#3EB489] px-4 py-2 text-xs font-semibold text-white hover:bg-[#349b76]"
                        >
                          Publish live
                        </button>
                      )}
                      {previewContent.status !== "IN_REVIEW" && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateContentStatus(previewContent.id, "IN_REVIEW")
                          }
                          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                        >
                          Move to review
                        </button>
                      )}
                      {previewContent.status !== "ARCHIVED" && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdateContentStatus(previewContent.id, "ARCHIVED")
                          }
                          className="rounded-lg border border-[#E9E9E6] px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-[#F7F7F5]"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </DialogPanel>
        </div>
      </Dialog>

      {/* Create Official Post Modal (Explicit close only) */}
      <Dialog open={createOpen} onClose={() => undefined} className="relative z-50">
        <DialogBackdrop className="fixed inset-0 bg-black/45" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-bold text-[#14213D]">
                {editingContentId ? "Edit Content" : "Create Official Content"}
              </DialogTitle>
              <button
                type="button"
                onClick={resetCreateModal}
                className="rounded-lg p-1 text-neutral-400 hover:bg-[#F7F7F5] hover:text-[#14213D]"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateOfficialPost(e)} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Format
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as ContentType)}
                    className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] bg-white px-3 py-2 text-sm text-[#2B2B2B]"
                  >
                    <option value="VIDEO_STORY">Photo / Video Story</option>
                    <option value="DILEMMA">Scenario Dilemma</option>
                    <option value="DAILY_PULSE">Daily Pulse</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Channel
                  </label>
                  <select
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value as Channel)}
                    className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] bg-white px-3 py-2 text-sm text-[#2B2B2B]"
                  >
                    <option value="Business">Business</option>
                    <option value="Finance">Finance</option>
                    <option value="For You">For You</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Headline / Prompt
                </label>
                <textarea
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  rows={2}
                  placeholder="Write an official Video Story title, Dilemma prompt, or Daily Pulse headline..."
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] p-3 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Caption / Bullet Points (Optional)
                </label>
                <textarea
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  rows={3}
                  placeholder="Add a caption or put each Daily Pulse bullet on its own line..."
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] p-3 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Hashtags (Optional)
                </label>
                <input
                  value={newHashtags}
                  onChange={(e) => setNewHashtags(e.target.value)}
                  placeholder="#CashFlow #GhanaSME #Pricing"
                  className="mt-1.5 w-full rounded-lg border border-[#E9E9E6] px-3 py-2 text-sm text-[#2B2B2B] outline-none focus:border-[#14213D]"
                />
              </div>

              {(newType === "VIDEO_STORY" || newType === "DAILY_PULSE") && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Media File (Photo: JPG/PNG/WebP · or 9:16 Video: MP4/MOV)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-[#F7F7F5] px-4 py-5 text-center hover:border-[#14213D]">
                    <CloudArrowUpIcon className="h-7 w-7 text-[#14213D]" />
                    <span className="mt-1.5 text-sm font-semibold text-[#14213D]">
                      {videoFileName ? videoFileName : "Click to upload a photo or 9:16 video"}
                    </span>
                    <span className="mt-0.5 text-xs text-neutral-500">
                      Saves to local /uploads (swappable to{" "}
                      {storageProvider === "R2" ? "Cloudflare R2" : "AWS S3"})
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                      onChange={handleMediaFileChange}
                      className="hidden"
                    />
                  </label>

                  {videoError && (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-[#D64545]">
                      {videoError}
                    </p>
                  )}

                  {uploadProgress > 0 && !videoError && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-xs text-neutral-600">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <VideoCameraIcon className="h-3.5 w-3.5 text-[#3EB489]" />
                          {uploadProgress === 100
                            ? `${uploadedMediaType === "image" ? "Photo uploaded" : "9:16 video uploaded"}${videoDimensions ? ` · ${videoDimensions}` : ""}`
                            : "Uploading file..."}
                        </span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E9E9E6]">
                        <div
                          className="h-full bg-[#3EB489] transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {videoPreviewUrl && uploadedMediaType === "image" && (
                    <div className="mt-3 flex justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={videoPreviewUrl}
                        alt="Uploaded preview"
                        className="max-h-60 rounded-xl border border-[#E9E9E6] object-cover"
                      />
                    </div>
                  )}

                  {videoPreviewUrl && uploadedMediaType === "video" && (
                    <div className="mt-3 flex justify-center">
                      <video
                        src={videoPreviewUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="aspect-[9/16] max-h-60 rounded-xl bg-black object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Publishing Option
                </label>
                <Listbox value={publishMode} onChange={setPublishMode}>
                  <div className="relative mt-1.5">
                    <ListboxButton className="flex w-full items-center justify-between rounded-lg border border-[#E9E9E6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#14213D]">
                      <span>
                        {publishMode === "NOW"
                          ? "Publish Now"
                          : publishMode === "DRAFT"
                            ? "Save as Draft"
                            : "Schedule Auto-Post"}
                      </span>
                      <ChevronUpDownIcon className="h-4 w-4 text-neutral-400" />
                    </ListboxButton>
                    <ListboxOptions className="absolute z-20 mt-1 w-full rounded-lg border border-[#E9E9E6] bg-white p-1 shadow-lg">
                      {(
                        [
                          { id: "NOW", label: "Publish Now" },
                          { id: "DRAFT", label: "Save as Draft" },
                          { id: "SCHEDULE", label: "Schedule Auto-Post" },
                        ] as const
                      ).map((opt) => (
                        <ListboxOption
                          key={opt.id}
                          value={opt.id}
                          className="cursor-pointer rounded-md px-3 py-2 text-sm text-[#2B2B2B] data-[focus]:bg-[#F7F7F5]"
                        >
                          {opt.label}
                        </ListboxOption>
                      ))}
                    </ListboxOptions>
                  </div>
                </Listbox>

                {publishMode === "SCHEDULE" && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-[#E9E9E6] bg-[#F7F7F5] px-3 py-2">
                    <CalendarDaysIcon className="h-4 w-4 text-[#14213D]" />
                    <input
                      type="datetime-local"
                      value={scheduledFor}
                      onChange={(e) => setScheduledFor(e.target.value)}
                      className="flex-1 bg-transparent text-xs font-medium text-[#14213D] outline-none"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetCreateModal}
                  className="rounded-lg border border-[#E9E9E6] px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-[#F7F7F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingMedia}
                  className="rounded-lg bg-[#FF6F61] px-4 py-2 text-sm font-semibold text-white hover:bg-[#e55f52] disabled:opacity-60"
                >
                  {editingContentId
                    ? "Save Changes"
                    : publishMode === "DRAFT"
                      ? "Save as Draft"
                      : publishMode === "SCHEDULE"
                        ? "Schedule Post"
                        : requireReviewBeforePublish
                          ? "Submit for Review"
                          : "Publish Now"}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
