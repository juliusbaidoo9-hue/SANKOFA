import { describe, expect, it } from "vitest";
import { buildOpenApiSpec } from "./spec";

describe("OpenAPI spec", () => {
  it("documents every learner and admin endpoint and resolves every schema ref", () => {
    const spec = buildOpenApiSpec();
    for (const path of [
      "/health",
      "/auth/session",
      "/me",
      "/me/profile",
      "/me/avatar",
      "/me/account-deletion",
      "/me/gamification",
      "/me/saved",
      "/feed",
      "/feed/preview",
      "/onboarding/first-win",
      "/cards/{cardId}/complete",
      "/cards/{cardId}/interaction",
      "/cards/{cardId}/reports",
      "/quiz-questions/{questionId}/answers",
      "/admin/me",
      "/admin/cards",
      "/admin/cards/{cardId}",
      "/admin/cards/{cardId}/transitions",
      "/admin/cards/{cardId}/claims/{claimId}/verdict",
      "/admin/cards/{cardId}/audit",
      "/admin/quiz-questions",
      "/admin/media",
      "/admin/media/{mediaId}",
      "/admin/users",
      "/admin/users/{userId}/role",
      "/admin/reports",
      "/admin/reports/{reportId}",
      "/admin/quality",
      "/admin/schedule",
      "/internal/ai-drafts",
      "/internal/pipeline/run",
    ]) {
      expect(spec.paths).toHaveProperty([path]);
    }
    const refs = JSON.stringify(spec).match(/#\/components\/schemas\/[A-Za-z]+/g) ?? [];
    for (const r of refs) {
      expect(spec.components.schemas).toHaveProperty([r.split("/").pop()!]);
    }
  });
});
