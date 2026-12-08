import {
  AccountDeletionResponseSchema,
  RequestAccountDeletionSchema,
  CardInteractionResponseSchema,
  CompleteCardRequestSchema,
  CompleteCardResponseSchema,
  FeedResponseSchema,
  CardResponseSchema,
  GamificationSummaryResponseSchema,
  BadgeListResponseSchema,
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
            "409": "Concurrent duplicate submission",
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
        BadgeListResponse: fromZod(BadgeListResponseSchema),
        FeedResponse: fromZod(FeedResponseSchema),
        CardResponse: fromZod(CardResponseSchema),
        SavedCardsResponse: fromZod(SavedCardsResponseSchema),
        CompleteCardRequest: fromZod(CompleteCardRequestSchema),
        CompleteCardResponse: fromZod(CompleteCardResponseSchema),
        UpdateCardInteractionRequest: fromZod(UpdateCardInteractionRequestSchema),
        CardInteractionResponse: fromZod(CardInteractionResponseSchema),
        SubmitQuizAnswerRequest: fromZod(SubmitQuizAnswerRequestSchema),
        QuizAnswerResponse: fromZod(QuizAnswerResponseSchema),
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
      "/me/badges": {
        get: {
          tags: ["Gamification"],
          summary: "List badges with the learner's progress",
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "OK", content: json(ref("BadgeListResponse")) },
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
    },
  };
}
