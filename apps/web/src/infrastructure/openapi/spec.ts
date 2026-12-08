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
    },
  };
}
