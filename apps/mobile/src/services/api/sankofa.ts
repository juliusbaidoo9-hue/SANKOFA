import {
  AccountDeletionResponseSchema,
  BadgeListResponseSchema,
  CardInteractionResponseSchema,
  CardResponseSchema,
  CompleteCardResponseSchema,
  FeedResponseSchema,
  MeResponseSchema,
  QuizAnswerResponseSchema,
  ReportCardResponseSchema,
  SavedCardsResponseSchema,
  type CompleteCardRequest,
  type ReportCardRequest,
  type UpdateCardInteractionRequest,
  type UpdateProfileRequest,
} from "@sankofa/contracts";
import { getIdToken } from "../auth/firebase";
import { createApiClient } from "./client";

const request = createApiClient({ getToken: getIdToken });

/** Typed calls to the Sankofa /api/v1 endpoints used by the learner app. */
export const sankofaApi = {
  startSession: async () =>
    (await request("/auth/session", { method: "POST", schema: MeResponseSchema })).data,

  getMe: async () => (await request("/me", { schema: MeResponseSchema })).data,

  updateProfile: async (input: UpdateProfileRequest) =>
    (await request("/me/profile", { method: "PATCH", body: input, schema: MeResponseSchema })).data,

  /** Multipart upload of a picked photo; the server crops it to a square. */
  uploadAvatar: async (photo: { uri: string; mimeType: string; name: string }) => {
    const form = new FormData();
    // React Native's FormData streams the file from its local uri.
    form.append("file", {
      uri: photo.uri,
      type: photo.mimeType,
      name: photo.name,
    } as unknown as Blob);
    return (
      await request("/me/avatar", {
        method: "POST",
        body: form,
        schema: MeResponseSchema,
        timeoutMs: 60_000,
      })
    ).data;
  },

  removeAvatar: async () =>
    (await request("/me/avatar", { method: "DELETE", schema: MeResponseSchema })).data,

  getFeed: async (cursor?: string) =>
    (await request("/feed", { query: { cursor }, schema: FeedResponseSchema })).data,

  getGuestPreview: async () =>
    (await request("/feed/preview", { auth: false, schema: FeedResponseSchema })).data,

  getFirstWin: async () =>
    (await request("/onboarding/first-win", { schema: CardResponseSchema })).data,

  completeCard: async (cardId: string, input: CompleteCardRequest = {}) =>
    (
      await request(`/cards/${cardId}/complete`, {
        method: "POST",
        body: input,
        schema: CompleteCardResponseSchema,
      })
    ).data,

  setInteraction: async (cardId: string, input: UpdateCardInteractionRequest) =>
    (
      await request(`/cards/${cardId}/interaction`, {
        method: "PUT",
        body: input,
        schema: CardInteractionResponseSchema,
      })
    ).data,

  answerQuiz: async (questionId: string, selectedIndex: number) =>
    (
      await request(`/quiz-questions/${questionId}/answers`, {
        method: "POST",
        body: { selectedIndex },
        schema: QuizAnswerResponseSchema,
      })
    ).data,

  requestAccountDeletion: async () =>
    (
      await request("/me/account-deletion", {
        method: "POST",
        body: { confirm: "DELETE" },
        schema: AccountDeletionResponseSchema,
      })
    ).data,

  getSaved: async () =>
    (await request("/me/saved", { schema: SavedCardsResponseSchema })).data.cards,

  reportCard: async (cardId: string, input: ReportCardRequest) =>
    (
      await request(`/cards/${cardId}/reports`, {
        method: "POST",
        body: input,
        schema: ReportCardResponseSchema,
      })
    ).data,

  getBadges: async () =>
    (await request("/me/badges", { schema: BadgeListResponseSchema })).data.badges,
};
