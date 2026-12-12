import {
  AccountDeletionResponseSchema,
  AdminCardInputSchema,
  AdminCardListResponseSchema,
  AdminCardResponseSchema,
  AdminMeResponseSchema,
  AdminQuizBankResponseSchema,
  AdminUserListResponseSchema,
  AdminUserResponseSchema,
  ChangeRoleRequestSchema,
  AiDraftInputSchema,
  PipelineRunRequestSchema,
  PipelineRunResponseSchema,
  AdminScheduleResponseSchema,
  AdminReportListResponseSchema,
  AdminReportResponseSchema,
  ContentQualityResponseSchema,
  ReportCardRequestSchema,
  ReportCardResponseSchema,
  ResolveReportRequestSchema,
  MediaAssetResponseSchema,
  MediaListResponseSchema,
  AuditHistoryResponseSchema,
  ClaimVerdictRequestSchema,
  EditorialTransitionRequestSchema,
  RequestAccountDeletionSchema,
  CardInteractionResponseSchema,
  CompleteCardRequestSchema,
  CompleteCardResponseSchema,
  FeedResponseSchema,
  CardResponseSchema,
  GamificationSummaryResponseSchema,
  MeResponseSchema,
  QuizAnswerResponseSchema,
  SavedCardsResponseSchema,
  SubmitQuizAnswerRequestSchema,
  UpdateCardInteractionRequestSchema,
  UpdateProfileRequestSchema,
} from "@sankofa/contracts";
import type { ZodTypeAny } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

/** Converts a shared Zod contract into an OpenAPI 3.1-compatible JSON schema. */
function fromZod(schema: ZodTypeAny) {
  const json = zodToJsonSchema(schema, {
    target: "openApi3",
    $refStrategy: "none",
  }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

const json = (schema: unknown) => ({ "application/json": { schema } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const errorResponses = (codes: string[]) =>
  Object.fromEntries(
    codes.map((code) => [
      code,
      {
        description:
          {
            "400": "Validation failed",
            "401": "Missing, invalid or expired Firebase ID token",
            "403": "Account inactive or not allowed",
            "404": "Not found or not published",
            "409": "Conflict (duplicate submission, or photo still in use)",
          }[code] ?? "Error",
        content: json(ref("ApiErrorResponse")),
      },
    ]),
  );
const uuidPath = (name: string) => ({
  name,
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
});

/**
 * Sankofa OpenAPI 3.1 Specification.
 *
 * Register every new `/api/v1` endpoint and component schema here as modules
 * are built so `/docs` (Swagger UI) stays the live reference for web and mobile.
 */
export function buildOpenApiSpec(serverUrl = "/api/v1") {
  return {
    openapi: "3.1.0",
    info: {
      title: "Sankofa REST API",
      version: "1.0.0",
      description:
        "Versioned `/api/v1` REST API powering the Sankofa mobile application and Admin CMS. Protected routes require a Firebase ID token passed via `Authorization: Bearer <token>`.",
    },
    servers: [
      {
        url: serverUrl,
        description: "Current Sankofa API v1 server",
      },
    ],
    tags: [
      { name: "System", description: "Health checks and operational status" },
      { name: "Auth", description: "Firebase identity verification and session bootstrap" },
      { name: "Users", description: "Profiles, onboarding, worlds, and preferences" },
      { name: "Feed", description: "Personalised vertical-swipe feed and card delivery" },
      { name: "Content", description: "Editorial content and frameworks" },
      { name: "Quizzes", description: "Quiz bank and learner attempts" },
      { name: "Gamification", description: "XP, levels, streaks, and badges" },
      { name: "Admin", description: "Role-protected CMS and moderation endpoints" },
      { name: "Internal", description: "Secret-protected endpoints for the AI content pipeline" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "Firebase JWT",
          description:
            "Paste a valid Firebase ID token obtained from Firebase Auth. Verified server-side via Firebase Admin SDK.",
        },
      },
      schemas: {
        ApiErrorResponse: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message"],
              properties: {
                code: { type: "string", example: "VALIDATION_ERROR" },
                message: { type: "string", example: "Request validation failed." },
                details: { type: "object", additionalProperties: true },
              },
            },
          },
        },
        HealthStatus: {
          type: "object",
          required: ["status", "service", "version", "timestamp", "checks"],
          properties: {
            status: { type: "string", enum: ["ok", "degraded"], example: "ok" },
            service: { type: "string", enum: ["sankofa-api"], example: "sankofa-api" },
            version: { type: "string", enum: ["v1"], example: "v1" },
            timestamp: {
              type: "string",
              format: "date-time",
              example: "2026-12-07T21:50:00.000Z",
            },
            checks: {
              type: "object",
              required: ["database"],
              properties: {
                database: {
                  type: "string",
                  enum: ["connected", "unconfigured", "unreachable"],
                  example: "connected",
                },
              },
            },
          },
        },
        HealthResponse: {
          type: "object",
          required: ["data"],
          properties: {
            data: { $ref: "#/components/schemas/HealthStatus" },
          },
        },
        MeResponse: fromZod(MeResponseSchema),
        RequestAccountDeletion: fromZod(RequestAccountDeletionSchema),
        AccountDeletionResponse: fromZod(AccountDeletionResponseSchema),
        UpdateProfileRequest: fromZod(UpdateProfileRequestSchema),
        GamificationSummaryResponse: fromZod(GamificationSummaryResponseSchema),
        FeedResponse: fromZod(FeedResponseSchema),
        CardResponse: fromZod(CardResponseSchema),
        SavedCardsResponse: fromZod(SavedCardsResponseSchema),
        CompleteCardRequest: fromZod(CompleteCardRequestSchema),
        CompleteCardResponse: fromZod(CompleteCardResponseSchema),
        UpdateCardInteractionRequest: fromZod(UpdateCardInteractionRequestSchema),
        CardInteractionResponse: fromZod(CardInteractionResponseSchema),
        SubmitQuizAnswerRequest: fromZod(SubmitQuizAnswerRequestSchema),
        QuizAnswerResponse: fromZod(QuizAnswerResponseSchema),
        AdminMeResponse: fromZod(AdminMeResponseSchema),
        AdminCardInput: fromZod(AdminCardInputSchema),
        AdminCardResponse: fromZod(AdminCardResponseSchema),
        AdminCardListResponse: fromZod(AdminCardListResponseSchema),
        EditorialTransitionRequest: fromZod(EditorialTransitionRequestSchema),
        ClaimVerdictRequest: fromZod(ClaimVerdictRequestSchema),
        AuditHistoryResponse: fromZod(AuditHistoryResponseSchema),
        AdminQuizBankResponse: fromZod(AdminQuizBankResponseSchema),
        MediaAssetResponse: fromZod(MediaAssetResponseSchema),
        MediaListResponse: fromZod(MediaListResponseSchema),
        AdminUserListResponse: fromZod(AdminUserListResponseSchema),
        ChangeRoleRequest: fromZod(ChangeRoleRequestSchema),
        AdminUserResponse: fromZod(AdminUserResponseSchema),
        ReportCardRequest: fromZod(ReportCardRequestSchema),
        ReportCardResponse: fromZod(ReportCardResponseSchema),
        AdminReportListResponse: fromZod(AdminReportListResponseSchema),
        AdminReportResponse: fromZod(AdminReportResponseSchema),
        ResolveReportRequest: fromZod(ResolveReportRequestSchema),
        ContentQualityResponse: fromZod(ContentQualityResponseSchema),
        AdminScheduleResponse: fromZod(AdminScheduleResponseSchema),
        AiDraftInput: fromZod(AiDraftInputSchema),
        PipelineRunRequest: fromZod(PipelineRunRequestSchema),
        PipelineRunResponse: fromZod(PipelineRunResponseSchema),
      },
    },
    paths: {
      "/health": {
        get: {
          tags: ["System"],
          summary: "Check API and database health",
          description:
            "Returns the operational status of the Sankofa modular backend and PostgreSQL connectivity.",
          responses: {
            "200": {
              description: "API is operational",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/HealthResponse" },
                },
              },
            },
            "503": {
              description: "API is degraded (e.g. database configured but unreachable)",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/HealthResponse" },
                },
              },
            },
            "500": {
              description: "Unexpected server error",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorResponse" },
                },
              },
            },
          },
        },
      },
      "/auth/session": {
        post: {
          tags: ["Auth"],
          summary: "Start a session",
          description:
            "Verifies the Firebase ID token and creates the Sankofa user on first sign-in. Call after every Firebase sign-in.",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Existing learner", content: json(ref("MeResponse")) },
            "201": {
              description: "Learner created on first sign-in",
              content: json(ref("MeResponse")),
            },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/me": {
        get: {
          tags: ["Users"],
          summary: "Get my profile, level, XP and streak",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("MeResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/me/profile": {
        patch: {
          tags: ["Users"],
          summary: "Save onboarding answers and preferences",
          description:
            "Partial update. Send `completeOnboarding: true` on the last step; it needs firstName, worlds and dailyGoalMinutes.",
          security: [{ BearerAuth: [] }],
          requestBody: { required: true, content: json(ref("UpdateProfileRequest")) },
          responses: {
            "200": { description: "Updated", content: json(ref("MeResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/me/avatar": {
        post: {
          tags: ["Users"],
          summary: "Set my profile photo",
          description:
            "Optional. JPEG, PNG or WebP up to 5 MB, checked by content. Stored as a 512px square WebP with metadata removed; the previous photo is deleted. Returns the updated profile.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: ["file"],
                  properties: { file: { type: "string", format: "binary" } },
                },
              },
            },
          },
          responses: {
            "200": { description: "Updated", content: json(ref("MeResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
        delete: {
          tags: ["Users"],
          summary: "Remove my profile photo",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Updated", content: json(ref("MeResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/me/account-deletion": {
        post: {
          tags: ["Users"],
          summary: "Delete my account",
          description:
            'Deactivates the account immediately and signs out every device. Personal data is deleted within 30 days (Ghana Data Protection Act). Body must be `{ "confirm": "DELETE" }`.',
          security: [{ BearerAuth: [] }],
          requestBody: { required: true, content: json(ref("RequestAccountDeletion")) },
          responses: {
            "202": {
              description: "Deletion scheduled",
              content: json(ref("AccountDeletionResponse")),
            },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/me/gamification": {
        get: {
          tags: ["Gamification"],
          summary: "Get XP, level, streak and today's goal",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("GamificationSummaryResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/me/saved": {
        get: {
          tags: ["Feed"],
          summary: "List my saved cards",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("SavedCardsResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/feed": {
        get: {
          tags: ["Feed"],
          summary: "Get my personalised feed (10 cards per page)",
          description:
            "Fresh cards in the learner's worlds and industry first. When they run out, `caughtUp` becomes true and evergreen cards follow.",
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "cursor", in: "query", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "OK", content: json(ref("FeedResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/feed/preview": {
        get: {
          tags: ["Feed"],
          summary: "Guest preview (3 cards, no sign-in)",
          responses: { "200": { description: "OK", content: json(ref("FeedResponse")) } },
        },
      },
      "/onboarding/first-win": {
        get: {
          tags: ["Feed"],
          summary: "Get the onboarding first-win card",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("CardResponse")) },
            ...errorResponses(["401", "403", "404"]),
          },
        },
      },
      "/cards/{cardId}/complete": {
        post: {
          tags: ["Gamification"],
          summary: "Finish a card and collect XP",
          description:
            "Idempotent. Skill Bite +10 XP, 'What would you do?' +15 XP (send choiceIndex). Counts towards the daily goal (+20 XP when met) and streak.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          requestBody: { required: false, content: json(ref("CompleteCardRequest")) },
          responses: {
            "200": { description: "OK", content: json(ref("CompleteCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/cards/{cardId}/reports": {
        post: {
          tags: ["Feed"],
          summary: "Report a mistake on a card",
          description:
            "One report per learner per card; sending again updates it and reopens it. Reason OTHER needs a message. Editors never see who sent it.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          requestBody: { required: true, content: json(ref("ReportCardRequest")) },
          responses: {
            "201": { description: "Received", content: json(ref("ReportCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/cards/{cardId}/interaction": {
        put: {
          tags: ["Feed"],
          summary: "Like or save a card",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          requestBody: { required: true, content: json(ref("UpdateCardInteractionRequest")) },
          responses: {
            "200": { description: "OK", content: json(ref("CardInteractionResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/quiz-questions/{questionId}/answers": {
        post: {
          tags: ["Quizzes"],
          summary: "Answer a quiz question",
          description:
            "+10 XP when right on the first try, +5 when right later. The correct answer and explanation are revealed once answered correctly.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("questionId")],
          requestBody: { required: true, content: json(ref("SubmitQuizAnswerRequest")) },
          responses: {
            "200": { description: "Graded", content: json(ref("QuizAnswerResponse")) },
            ...errorResponses(["400", "401", "403", "404", "409"]),
          },
        },
      },
      "/internal/ai-drafts": {
        post: {
          tags: ["Internal"],
          summary: "Send one AI draft to the CMS inbox",
          description:
            "For the content pipeline. `Authorization: Bearer <CONTENT_PIPELINE_SECRET>`. Always lands as a Draft with origin AI; needs fact-check and editor approval.",
          requestBody: { required: true, content: json(ref("AiDraftInput")) },
          responses: {
            "201": { description: "Draft created" },
            ...errorResponses(["400", "401"]),
          },
        },
      },
      "/internal/pipeline/run": {
        post: {
          tags: ["Internal"],
          summary: "Run the AI content pipeline",
          description:
            "For a daily scheduler. `Authorization: Bearer <CONTENT_PIPELINE_SECRET>`. Gathers from approved sources, filters and ranks, drafts Daily Pulse cards and puts them in the AI drafts inbox as Drafts. `dryRun` saves nothing. Returns what was drafted and why each item was skipped. 500 when the pipeline parts are not configured.",
          requestBody: { required: false, content: json(ref("PipelineRunRequest")) },
          responses: {
            "200": { description: "Run report", content: json(ref("PipelineRunResponse")) },
            ...errorResponses(["400", "401"]),
          },
        },
      },
      "/admin/me": {
        get: {
          tags: ["Admin"],
          summary: "Who is signed in to the CMS",
          description: "Editors, moderators and admins only. `canEdit` is false for moderators.",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("AdminMeResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/admin/cards": {
        get: {
          tags: ["Admin"],
          summary: "List content (25 per page)",
          description:
            "Filter by status, type, origin (`AI` = the AI drafts inbox) and title search. Includes counts per status.",
          security: [{ BearerAuth: [] }],
          parameters: ["status", "type", "origin", "q", "page"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("AdminCardListResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
        post: {
          tags: ["Admin"],
          summary: "Create a card (as Draft)",
          description: "Editors and admins. The body must match the card type.",
          security: [{ BearerAuth: [] }],
          requestBody: { required: true, content: json(ref("AdminCardInput")) },
          responses: {
            "201": { description: "Created", content: json(ref("AdminCardResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/admin/cards/{cardId}": {
        get: {
          tags: ["Admin"],
          summary: "Get a card for editing",
          description:
            "Includes correct answers, facts to check, `readiness` (what blocks approval) and `allowedActions`.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          responses: {
            "200": { description: "OK", content: json(ref("AdminCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
        put: {
          tags: ["Admin"],
          summary: "Save a card",
          description:
            "Replaces the card, its quiz questions and its facts. Only Draft and In review cards can be edited. A changed fact goes back to Unchecked.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          requestBody: { required: true, content: json(ref("AdminCardInput")) },
          responses: {
            "200": { description: "Saved", content: json(ref("AdminCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/cards/{cardId}/transitions": {
        post: {
          tags: ["Admin"],
          summary: "Move a card through the workflow",
          description:
            "Draft → In review → Approved → Scheduled/Published. Approve, Schedule and Publish run the publish gate (editorial rules and fact-check). Request changes and Reject need a note. Schedule needs a future `publishAt`.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          requestBody: { required: true, content: json(ref("EditorialTransitionRequest")) },
          responses: {
            "200": { description: "Moved", content: json(ref("AdminCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/cards/{cardId}/claims/{claimId}/verdict": {
        put: {
          tags: ["Admin"],
          summary: "Record a fact-check verdict",
          description: "Numbers need 2 independent sources (different websites) to pass.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId"), uuidPath("claimId")],
          requestBody: { required: true, content: json(ref("ClaimVerdictRequest")) },
          responses: {
            "200": { description: "Recorded", content: json(ref("AdminCardResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/cards/{cardId}/audit": {
        get: {
          tags: ["Admin"],
          summary: "Card history",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("cardId")],
          responses: {
            "200": { description: "OK", content: json(ref("AuditHistoryResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/media": {
        get: {
          tags: ["Admin"],
          summary: "Photo library",
          security: [{ BearerAuth: [] }],
          parameters: ["q", "page"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("MediaListResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
        post: {
          tags: ["Admin"],
          summary: "Upload a photo",
          description:
            "Editors and admins. JPEG, PNG or WebP up to 8 MB, checked by content. Stored as WebP no wider than 1280px with metadata removed. Credit, alt text and `confirmLicensed=true` (licensed or public domain, not AI-generated) are required.",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: ["file", "credit", "alt", "confirmLicensed"],
                  properties: {
                    file: { type: "string", format: "binary" },
                    credit: { type: "string", example: "Photo: Ama Mensah / Licensed" },
                    alt: {
                      type: "string",
                      example: "A trader arranging tomatoes at Makola market",
                    },
                    confirmLicensed: { type: "string", enum: ["true"] },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Uploaded", content: json(ref("MediaAssetResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/admin/media/{mediaId}": {
        delete: {
          tags: ["Admin"],
          summary: "Delete an unused photo",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("mediaId")],
          responses: {
            "200": { description: "Deleted" },
            ...errorResponses(["400", "401", "403", "404", "409"]),
          },
        },
      },
      "/admin/users": {
        get: {
          tags: ["Admin"],
          summary: "List accounts (admins only)",
          description:
            "Search by email, phone or first name; `role=STAFF` lists editors, moderators and admins. Each search is audit-logged.",
          security: [{ BearerAuth: [] }],
          parameters: ["q", "role", "page"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("AdminUserListResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/admin/users/{userId}/role": {
        put: {
          tags: ["Admin"],
          summary: "Change someone's role (admins only)",
          description:
            "LEARNER, EDITOR, MODERATOR or ADMIN. You can't change your own role, and the last admin can't be demoted. Audit-logged.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("userId")],
          requestBody: { required: true, content: json(ref("ChangeRoleRequest")) },
          responses: {
            "200": { description: "Changed", content: json(ref("AdminUserResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/reports": {
        get: {
          tags: ["Admin"],
          summary: "Mistake reports queue",
          description:
            "Learner reports by status (default OPEN), optionally for one card, with counts per status.",
          security: [{ BearerAuth: [] }],
          parameters: ["status", "cardId", "page"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("AdminReportListResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/admin/reports/{reportId}": {
        put: {
          tags: ["Admin"],
          summary: "Confirm or dismiss a report (editors)",
          description:
            "CONFIRMED counts towards the accuracy score when the reason is a factual error. Audit-logged.",
          security: [{ BearerAuth: [] }],
          parameters: [uuidPath("reportId")],
          requestBody: { required: true, content: json(ref("ResolveReportRequest")) },
          responses: {
            "200": { description: "Resolved", content: json(ref("AdminReportResponse")) },
            ...errorResponses(["400", "401", "403", "404"]),
          },
        },
      },
      "/admin/quality": {
        get: {
          tags: ["Admin"],
          summary: "Accuracy score",
          description:
            "Cards with a confirmed error (wrong fact, out of date, typo, broken link) in the last 30 days, per 1,000 live cards.",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("ContentQualityResponse")) },
            ...errorResponses(["401", "403"]),
          },
        },
      },
      "/admin/schedule": {
        get: {
          tags: ["Admin"],
          summary: "Schedule calendar",
          description:
            "Scheduled and published cards per day (Ghana time) from `from` (YYYY-MM-DD, default today) for `days` days (1 to 31, default 7). Flags days with no Daily Pulse and lists approved cards that still need a date.",
          security: [{ BearerAuth: [] }],
          parameters: ["from", "days"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("AdminScheduleResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
      "/admin/quiz-questions": {
        get: {
          tags: ["Admin"],
          summary: "Quiz bank",
          description: "Every quiz question with its card and first-try success rate.",
          security: [{ BearerAuth: [] }],
          parameters: ["q", "page"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: {
            "200": { description: "OK", content: json(ref("AdminQuizBankResponse")) },
            ...errorResponses(["400", "401", "403"]),
          },
        },
      },
    },
  };
}
