import "server-only";
import { ContentStatus, ContentType, type Prisma } from "@prisma/client";
import { prisma } from "@/infrastructure/database/prisma";
import { NotFoundError } from "@/shared/errors/app-error";

export interface ContentItemDto {
  id: string;
  isSystemPost: boolean;
  type: ContentType;
  channel: string;
  status: ContentStatus;
  title: string;
  body: string | null;
  hashtags: string[];
  canvasStyle: unknown;
  quizOptions: unknown;
  videoUrl: string | null;
  videoFileName: string | null;
  scheduledFor: string | null;
  publishedAt: string | null;
  authorId: string | null;
  authorName: string;
  authorCity: string;
  updatedAt: string;
  viewsCount: number;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
}

type ContentWithAuthor = Prisma.ContentItemGetPayload<{
  include: { author: { include: { profile: true } } };
}>;

function toDto(item: ContentWithAuthor): ContentItemDto {
  return {
    id: item.id,
    isSystemPost: item.isSystemPost,
    type: item.type,
    channel: item.channel,
    status: item.status,
    title: item.title,
    body: item.body,
    hashtags: item.hashtags,
    canvasStyle: item.canvasStyle,
    quizOptions: item.quizOptions,
    videoUrl: item.videoUrl,
    videoFileName: item.videoFileName,
    scheduledFor: item.scheduledFor ? item.scheduledFor.toISOString() : null,
    publishedAt: item.publishedAt ? item.publishedAt.toISOString() : null,
    authorId: item.authorId,
    authorName: item.isSystemPost
      ? "Editorial Team"
      : (item.author?.profile?.firstName ?? "Community Member"),
    authorCity: item.author?.profile?.city ?? "Accra",
    updatedAt: item.updatedAt.toISOString(),
    viewsCount: item.viewsCount,
    likesCount: item.likesCount,
    commentsCount: item.commentsCount,
    savesCount: item.savesCount,
    sharesCount: item.sharesCount,
  };
}

export async function listPublicFeed(channel?: string): Promise<ContentItemDto[]> {
  const where: Prisma.ContentItemWhereInput = {
    status: ContentStatus.PUBLISHED,
    ...(channel && channel !== "For You" ? { channel } : {}),
  };

  const rows = await prisma.contentItem.findMany({
    where,
    include: { author: { include: { profile: true } } },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 50,
  });

  return rows.map(toDto);
}

export async function listAdminContent(): Promise<ContentItemDto[]> {
  const rows = await prisma.contentItem.findMany({
    include: { author: { include: { profile: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return rows.map(toDto);
}

export async function createAdminContent(
  actorId: string,
  input: {
    title: string;
    body?: string;
    type: ContentType;
    channel: string;
    status: ContentStatus;
    hashtags?: string[];
    videoUrl?: string;
    videoFileName?: string;
    scheduledFor?: string;
  },
): Promise<ContentItemDto> {
  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.contentItem.create({
      data: {
        authorId: actorId,
        isSystemPost: true,
        type: input.type,
        channel: input.channel,
        status: input.status,
        title: input.title,
        body: input.body ?? null,
        hashtags: input.hashtags ?? [],
        videoUrl: input.videoUrl ?? null,
        videoFileName: input.videoFileName ?? null,
        scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
        publishedAt: input.status === ContentStatus.PUBLISHED ? new Date() : null,
      },
      include: { author: { include: { profile: true } } },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: "CONTENT_CREATED",
        targetType: "ContentItem",
        targetId: item.id,
        metadata: { type: item.type, status: item.status, channel: item.channel },
      },
    });

    return item;
  });

  return toDto(created);
}

export async function updateAdminContent(
  actorId: string,
  contentId: string,
  input: {
    status?: ContentStatus;
    title?: string;
    body?: string | null;
    type?: ContentType;
    channel?: string;
    hashtags?: string[];
    videoUrl?: string | null;
    videoFileName?: string | null;
    scheduledFor?: string | null;
  },
): Promise<ContentItemDto> {
  const existing = await prisma.contentItem.findUnique({ where: { id: contentId } });
  if (!existing) {
    throw new NotFoundError("Content item not found.");
  }

  const nextStatus = input.status ?? existing.status;

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.contentItem.update({
      where: { id: contentId },
      data: {
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.channel !== undefined ? { channel: input.channel } : {}),
        ...(input.hashtags !== undefined ? { hashtags: input.hashtags } : {}),
        ...(input.videoUrl !== undefined ? { videoUrl: input.videoUrl } : {}),
        ...(input.videoFileName !== undefined ? { videoFileName: input.videoFileName } : {}),
        ...(input.scheduledFor !== undefined
          ? { scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null }
          : {}),
        publishedAt:
          nextStatus === ContentStatus.PUBLISHED
            ? (existing.publishedAt ?? new Date())
            : existing.publishedAt,
      },
      include: { author: { include: { profile: true } } },
    });

    await tx.auditLog.create({
      data: {
        actorId,
        action: input.title !== undefined || input.body !== undefined
          ? "CONTENT_UPDATED"
          : "CONTENT_STATUS_UPDATED",
        targetType: "ContentItem",
        targetId: item.id,
        metadata: {
          fromStatus: existing.status,
          toStatus: nextStatus,
          editedFields: Object.keys(input),
        },
      },
    });

    return item;
  });

  return toDto(updated);
}

export async function updateAdminContentStatus(
  actorId: string,
  contentId: string,
  status: ContentStatus,
): Promise<ContentItemDto> {
  return updateAdminContent(actorId, contentId, { status });
}

export async function createCommunityPost(
  authorId: string,
  input: {
    title: string;
    body?: string;
    type: ContentType;
    channel: string;
    hashtags?: string[];
    canvasStyle?: Prisma.InputJsonValue;
    quizOptions?: Prisma.InputJsonValue;
  },
): Promise<ContentItemDto> {
  const created = await prisma.contentItem.create({
    data: {
      authorId,
      isSystemPost: false,
      type: input.type,
      channel: input.channel,
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date(),
      title: input.title,
      body: input.body ?? null,
      hashtags: input.hashtags ?? [],
      canvasStyle: input.canvasStyle,
      quizOptions: input.quizOptions,
    },
    include: { author: { include: { profile: true } } },
  });

  return toDto(created);
}

export async function toggleContentReaction(
  userId: string,
  contentItemId: string,
  input: { liked?: boolean; saved?: boolean },
): Promise<{ liked: boolean; saved: boolean; likesCount: number; savesCount: number }> {
  const existingItem = await prisma.contentItem.findUnique({ where: { id: contentItemId } });
  if (!existingItem) {
    throw new NotFoundError("Content item not found.");
  }

  return prisma.$transaction(async (tx) => {
    const prev = await tx.contentReaction.findUnique({
      where: { userId_contentItemId: { userId, contentItemId } },
    });

    const nextLiked = input.liked ?? prev?.liked ?? false;
    const nextSaved = input.saved ?? prev?.saved ?? false;
    const likeDelta = (nextLiked ? 1 : 0) - (prev?.liked ? 1 : 0);
    const saveDelta = (nextSaved ? 1 : 0) - (prev?.saved ? 1 : 0);

    await tx.contentReaction.upsert({
      where: { userId_contentItemId: { userId, contentItemId } },
      create: { userId, contentItemId, liked: nextLiked, saved: nextSaved },
      update: { liked: nextLiked, saved: nextSaved },
    });

    const updated = await tx.contentItem.update({
      where: { id: contentItemId },
      data: {
        likesCount: Math.max(0, existingItem.likesCount + likeDelta),
        savesCount: Math.max(0, existingItem.savesCount + saveDelta),
      },
    });

    return {
      liked: nextLiked,
      saved: nextSaved,
      likesCount: updated.likesCount,
      savesCount: updated.savesCount,
    };
  });
}

export interface CommentDto {
  id: string;
  authorName: string;
  body: string;
  likesCount: number;
  createdAt: string;
}

export async function listItemComments(contentItemId: string): Promise<CommentDto[]> {
  const rows = await prisma.comment.findMany({
    where: { contentItemId },
    include: { author: { include: { profile: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return rows.map((c) => ({
    id: c.id,
    authorName: c.author.profile?.firstName ?? "Member",
    body: c.body,
    likesCount: c.likesCount,
    createdAt: c.createdAt.toISOString(),
  }));
}

export async function createItemComment(
  authorId: string,
  contentItemId: string,
  body: string,
): Promise<CommentDto> {
  const existingItem = await prisma.contentItem.findUnique({ where: { id: contentItemId } });
  if (!existingItem) {
    throw new NotFoundError("Content item not found.");
  }

  const created = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: { contentItemId, authorId, body },
      include: { author: { include: { profile: true } } },
    });

    await tx.contentItem.update({
      where: { id: contentItemId },
      data: { commentsCount: { increment: 1 } },
    });

    return comment;
  });

  return {
    id: created.id,
    authorName: created.author.profile?.firstName ?? "Member",
    body: created.body,
    likesCount: created.likesCount,
    createdAt: created.createdAt.toISOString(),
  };
}
