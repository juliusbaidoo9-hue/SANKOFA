import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { UnauthorizedError } from "@/shared/errors/app-error";

const authenticateRequest = vi.fn();
vi.mock("@/modules/authentication", () => ({
  authenticateRequest: (header: string | null) => authenticateRequest(header),
}));

const submitQuizAnswer = vi.fn();
vi.mock("@/modules/quizzes", () => ({
  submitQuizAnswer: (...a: unknown[]) => submitQuizAnswer(...a),
}));
const updateMyProfile = vi.fn();
vi.mock("@/modules/users", () => ({
  updateMyProfile: (...a: unknown[]) => updateMyProfile(...a),
  getMe: vi.fn(),
}));
const getFeedPage = vi.fn();
vi.mock("@/modules/feed", () => ({ getFeedPage: (...a: unknown[]) => getFeedPage(...a) }));

const { POST: answer } = await import("./quiz-questions/[questionId]/answers/route");
const { PATCH: patchProfile } = await import("./me/profile/route");
const { GET: feed } = await import("./feed/route");
const { POST: purge } = await import("./internal/purge-deleted-accounts/route");

const QID = "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a10";
const learner = { userId: "u1", firebaseUid: "f1", role: "LEARNER", isNewUser: false };

function req(url: string, init?: { method?: string; body?: string; auth?: boolean }) {
  return new NextRequest(`http://localhost${url}`, {
    method: init?.method ?? "GET",
    body: init?.body,
    headers: init?.auth === false ? {} : { authorization: "Bearer token" },
  });
}

const params = <T>(value: T) => ({ params: Promise.resolve(value) });

beforeEach(() => {
  vi.clearAllMocks();
  authenticateRequest.mockResolvedValue(learner);
});

describe("/api/v1 route adapters", () => {
  it("returns 401 with a safe envelope when the token is missing or invalid", async () => {
    authenticateRequest.mockRejectedValue(new UnauthorizedError("Missing Authorization header."));
    const res = await feed(req("/api/v1/feed", { auth: false }), undefined);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: "UNAUTHORIZED", message: "Missing Authorization header." },
    });
    expect(getFeedPage).not.toHaveBeenCalled();
  });

  it("returns 400 for bad path params, bad JSON and bad bodies without calling the service", async () => {
    const badId = await answer(
      req("/api/v1/quiz-questions/x/answers", { method: "POST", body: '{"selectedIndex":0}' }),
      params({ questionId: "not-a-uuid" }),
    );
    expect(badId.status).toBe(400);

    const badJson = await answer(
      req(`/api/v1/quiz-questions/${QID}/answers`, { method: "POST", body: "{" }),
      params({ questionId: QID }),
    );
    expect(badJson.status).toBe(400);

    const badBody = await patchProfile(
      req("/api/v1/me/profile", { method: "PATCH", body: '{"role":"ADMIN"}' }),
      undefined,
    );
    expect(badBody.status).toBe(400);
    expect(updateMyProfile).not.toHaveBeenCalled();
    expect(submitQuizAnswer).not.toHaveBeenCalled();
  });

  it("passes the verified actor (never a client id) to the service on success", async () => {
    submitQuizAnswer.mockResolvedValue({ questionId: QID, isCorrect: true });
    const res = await answer(
      req(`/api/v1/quiz-questions/${QID}/answers`, { method: "POST", body: '{"selectedIndex":2}' }),
      params({ questionId: QID }),
    );
    expect(res.status).toBe(200);
    expect(submitQuizAnswer).toHaveBeenCalledWith(learner, QID, { selectedIndex: 2 });
    expect(await res.json()).toEqual({ data: { questionId: QID, isCorrect: true } });
  });

  it("hides internal errors behind a generic 500", async () => {
    getFeedPage.mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.1:5432"));
    const res = await feed(req("/api/v1/feed"), undefined);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("ECONNREFUSED");
  });

  it("refuses the purge job without the right secret", async () => {
    process.env.CRON_SECRET = "s3cret-value";
    const none = await purge(
      req("/api/v1/internal/purge-deleted-accounts", { method: "POST", auth: false }),
      undefined,
    );
    expect(none.status).toBe(401);
    const wrong = await purge(
      req("/api/v1/internal/purge-deleted-accounts", { method: "POST" }),
      undefined,
    );
    expect(wrong.status).toBe(401);
    delete process.env.CRON_SECRET;
    const unset = await purge(
      req("/api/v1/internal/purge-deleted-accounts", { method: "POST" }),
      undefined,
    );
    expect(unset.status).toBe(500);
  });
});
