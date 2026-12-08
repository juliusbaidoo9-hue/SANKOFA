import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const authenticateRequest = vi.fn();
vi.mock("@/modules/authentication", () => ({
  authenticateRequest: (header: string | null) => authenticateRequest(header),
}));

const { GET: listCards, POST: createCard } = await import("./cards/route");
const { POST: transition } = await import("./cards/[cardId]/transitions/route");
const { GET: me } = await import("./me/route");
const { POST: aiDraft } = await import("../internal/ai-drafts/route");

const ID = "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a10";
const as = (role: string) => ({ userId: ID, firebaseUid: "f1", role, isNewUser: false });
const req = (url: string, init?: { method?: string; body?: string; auth?: string }) =>
  new NextRequest(`http://localhost${url}`, {
    method: init?.method ?? "GET",
    body: init?.body,
    headers: { authorization: init?.auth ?? "Bearer token" },
  });

beforeEach(() => vi.clearAllMocks());

describe("/api/v1/admin", () => {
  it("returns 403 to learners and experts on every CMS route", async () => {
    for (const role of ["LEARNER", "VERIFIED_EXPERT"]) {
      authenticateRequest.mockResolvedValue(as(role));
      expect((await me(req("/api/v1/admin/me"), undefined)).status).toBe(403);
      expect((await listCards(req("/api/v1/admin/cards"), undefined)).status).toBe(403);
    }
  });

  it("lets moderators read but not write", async () => {
    authenticateRequest.mockResolvedValue(as("MODERATOR"));
    const res = await createCard(
      req("/api/v1/admin/cards", {
        method: "POST",
        body: JSON.stringify({ type: "QUIZ", title: "x", body: {}, worlds: ["BUSINESS"] }),
      }),
      undefined,
    );
    expect(res.status).toBe(403);
    const moved = await transition(
      req(`/api/v1/admin/cards/${ID}/transitions`, {
        method: "POST",
        body: '{"action":"PUBLISH_NOW"}',
      }),
      { params: Promise.resolve({ cardId: ID }) },
    );
    expect(moved.status).toBe(403);
  });

  it("returns 400 for a body that does not match its card type", async () => {
    authenticateRequest.mockResolvedValue(as("EDITOR"));
    const res = await createCard(
      req("/api/v1/admin/cards", {
        method: "POST",
        body: JSON.stringify({
          type: "SKILL_BITE",
          title: "Pricing",
          body: { slides: [], tryThisToday: "x" },
          worlds: ["BUSINESS"],
        }),
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const bad = await transition(
      req(`/api/v1/admin/cards/${ID}/transitions`, {
        method: "POST",
        body: '{"action":"GO_LIVE"}',
      }),
      { params: Promise.resolve({ cardId: ID }) },
    );
    expect(bad.status).toBe(400);
  });

  it("returns 401 when signed out", async () => {
    const { UnauthorizedError } = await import("@/shared/errors/app-error");
    authenticateRequest.mockRejectedValue(new UnauthorizedError("Missing Authorization header."));
    expect((await listCards(req("/api/v1/admin/cards"), undefined)).status).toBe(401);
  });
});

describe("/api/v1/internal/ai-drafts", () => {
  it("refuses drafts without the pipeline secret", async () => {
    process.env.CONTENT_PIPELINE_SECRET = "pipeline-secret";
    const wrong = await aiDraft(
      req("/api/v1/internal/ai-drafts", { method: "POST", body: "{}", auth: "Bearer nope" }),
      undefined,
    );
    expect(wrong.status).toBe(401);
    const badBody = await aiDraft(
      req("/api/v1/internal/ai-drafts", {
        method: "POST",
        body: "{}",
        auth: "Bearer pipeline-secret",
      }),
      undefined,
    );
    expect(badBody.status).toBe(400);
    delete process.env.CONTENT_PIPELINE_SECRET;
  });
});
