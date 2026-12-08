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
const { GET: listUsers } = await import("./users/route");
const { PUT: changeRole } = await import("./users/[userId]/role/route");
const { POST: upload } = await import("./media/route");
const { GET: mediaFile } = await import("../media/files/[...key]/route");
const { GET: listReports } = await import("./reports/route");
const { PUT: resolveReport } = await import("./reports/[reportId]/route");
const { GET: quality } = await import("./quality/route");
const { GET: schedule } = await import("./schedule/route");
const { POST: runPipeline } = await import("../internal/pipeline/run/route");
const { POST: reportCard } = await import("../cards/[cardId]/reports/route");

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

describe("/api/v1/admin/users and /admin/media", () => {
  it("keeps the team screen to admins only", async () => {
    for (const role of ["EDITOR", "MODERATOR", "LEARNER"]) {
      authenticateRequest.mockResolvedValue(as(role));
      expect((await listUsers(req("/api/v1/admin/users"), undefined)).status).toBe(403);
      const res = await changeRole(
        req(`/api/v1/admin/users/${ID}/role`, { method: "PUT", body: '{"role":"ADMIN"}' }),
        { params: Promise.resolve({ userId: ID }) },
      );
      expect(res.status).toBe(403);
    }
  });

  it("only lets admins hand out Phase 1 roles", async () => {
    authenticateRequest.mockResolvedValue(as("ADMIN"));
    const res = await changeRole(
      req(`/api/v1/admin/users/${ID}/role`, { method: "PUT", body: '{"role":"SPONSOR"}' }),
      { params: Promise.resolve({ userId: ID }) },
    );
    expect(res.status).toBe(400);
  });

  it("rejects uploads that are not multipart, and moderators", async () => {
    authenticateRequest.mockResolvedValue(as("EDITOR"));
    const notForm = await upload(
      req("/api/v1/admin/media", { method: "POST", body: '{"file":"x"}' }),
      undefined,
    );
    expect(notForm.status).toBe(400);

    authenticateRequest.mockResolvedValue(as("MODERATOR"));
    const form = new FormData();
    form.set("file", new File([new Uint8Array([1, 2, 3])], "a.jpg", { type: "image/jpeg" }));
    form.set("credit", "Photo: test");
    form.set("alt", "A test photo");
    form.set("confirmLicensed", "true");
    const res = await upload(
      new NextRequest("http://localhost/api/v1/admin/media", {
        method: "POST",
        body: form,
        headers: { authorization: "Bearer token" },
      }),
      undefined,
    );
    expect(res.status).toBe(403);
  });

  it("never serves files outside the media folder", async () => {
    const res = await mediaFile(new Request("http://localhost/x"), {
      params: Promise.resolve({ key: ["..", "..", "package.json"] }),
    });
    expect(res.status).toBe(404);
  });
});

describe("mistake reports", () => {
  it("needs a signed-in learner and a known reason", async () => {
    const ctx = { params: Promise.resolve({ cardId: ID }) };
    const { UnauthorizedError } = await import("@/shared/errors/app-error");
    authenticateRequest.mockRejectedValue(new UnauthorizedError("Missing Authorization header."));
    const signedOut = await reportCard(
      req(`/api/v1/cards/${ID}/reports`, { method: "POST", body: '{"reason":"TYPO"}', auth: "" }),
      ctx,
    );
    expect(signedOut.status).toBe(401);
    authenticateRequest.mockResolvedValue(as("LEARNER"));
    const bad = await reportCard(
      req(`/api/v1/cards/${ID}/reports`, { method: "POST", body: '{"reason":"BAD"}' }),
      { params: Promise.resolve({ cardId: ID }) },
    );
    expect(bad.status).toBe(400);
  });

  it("keeps the queue and score to CMS staff, and resolving to editors", async () => {
    authenticateRequest.mockResolvedValue(as("LEARNER"));
    expect((await listReports(req("/api/v1/admin/reports"), undefined)).status).toBe(403);
    expect((await quality(req("/api/v1/admin/quality"), undefined)).status).toBe(403);

    authenticateRequest.mockResolvedValue(as("MODERATOR"));
    const res = await resolveReport(
      req(`/api/v1/admin/reports/${ID}`, { method: "PUT", body: '{"status":"CONFIRMED"}' }),
      { params: Promise.resolve({ reportId: ID }) },
    );
    expect(res.status).toBe(403);

    authenticateRequest.mockResolvedValue(as("EDITOR"));
    const reopen = await resolveReport(
      req(`/api/v1/admin/reports/${ID}`, { method: "PUT", body: '{"status":"OPEN"}' }),
      { params: Promise.resolve({ reportId: ID }) },
    );
    expect(reopen.status).toBe(400);
  });
});

describe("/api/v1/admin/schedule", () => {
  it("is for CMS staff and checks the date range", async () => {
    authenticateRequest.mockResolvedValue(as("LEARNER"));
    expect((await schedule(req("/api/v1/admin/schedule"), undefined)).status).toBe(403);
    authenticateRequest.mockResolvedValue(as("EDITOR"));
    expect((await schedule(req("/api/v1/admin/schedule?from=8-12-2026"), undefined)).status).toBe(
      400,
    );
    expect((await schedule(req("/api/v1/admin/schedule?days=90"), undefined)).status).toBe(400);
  });
});

describe("/api/v1/internal/pipeline/run", () => {
  it("needs the pipeline secret and a configured pipeline", async () => {
    process.env.CONTENT_PIPELINE_SECRET = "s3cret-for-tests";
    const noSecret = await runPipeline(
      req("/api/v1/internal/pipeline/run", { method: "POST", body: "{}", auth: "Bearer nope" }),
      undefined,
    );
    expect(noSecret.status).toBe(401);
    delete process.env.CONTENT_PIPELINE_SOURCES;
    const notSetUp = await runPipeline(
      req("/api/v1/internal/pipeline/run", {
        method: "POST",
        body: "{}",
        auth: "Bearer s3cret-for-tests",
      }),
      undefined,
    );
    expect(notSetUp.status).toBe(500);
    const bad = await runPipeline(
      req("/api/v1/internal/pipeline/run", {
        method: "POST",
        body: '{"maxDrafts":50}',
        auth: "Bearer s3cret-for-tests",
      }),
      undefined,
    );
    expect(bad.status).toBe(400);
    delete process.env.CONTENT_PIPELINE_SECRET;
  });
});
