import { describe, expect, it } from "vitest";
import {
  allowedActions,
  checkReadiness,
  independentSourceCount,
  isEditable,
  isLive,
  planTransition,
  type CardForCheck,
} from "./editorial.domain";

const NOW = new Date("2026-12-08T10:00:00.000Z");
const ready = { ready: true, problems: [] };
const notReady = { ready: false, problems: ["Add a title."] };

const pulse: CardForCheck = {
  type: "DAILY_PULSE",
  origin: "AI",
  title: "Cedi steadies",
  body: {
    headline: "Cedi steadies",
    text: "The cedi held its value.",
    whyItMatters: "Import costs.",
  },
  worlds: ["BUSINESS"],
  sourceName: "Bank of Ghana",
  sourceUrl: "https://www.bog.gov.gh/news",
  disclaimer: null,
  questionCount: 0,
  isFirstWin: false,
  claims: [
    {
      kind: "STATISTIC",
      status: "VERIFIED",
      sources: ["https://www.bog.gov.gh/a", "https://statsghana.gov.gh/b"],
    },
  ],
};

describe("editorial state machine", () => {
  it("offers only the moves allowed from each status", () => {
    expect(allowedActions("DRAFT")).toEqual(["SUBMIT_FOR_REVIEW", "REJECT"]);
    expect(allowedActions("IN_REVIEW")).toEqual(["REQUEST_CHANGES", "APPROVE", "REJECT"]);
    expect(allowedActions("APPROVED")).toEqual([
      "SCHEDULE",
      "PUBLISH_NOW",
      "BACK_TO_DRAFT",
      "ARCHIVE",
    ]);
    expect(allowedActions("PUBLISHED")).toEqual(["BACK_TO_DRAFT", "ARCHIVE"]);
    expect(allowedActions("ARCHIVED")).toEqual(["RESTORE"]);
  });

  it("never lets a draft skip review and go straight live", () => {
    expect(() =>
      planTransition({ status: "DRAFT", publishedAt: null }, "PUBLISH_NOW", {}, ready, NOW),
    ).toThrow("can't do that");
    expect(() =>
      planTransition({ status: "DRAFT", publishedAt: null }, "APPROVE", {}, ready, NOW),
    ).toThrow("can't do that");
  });

  it("blocks approval and publishing until the card is ready", () => {
    expect(() =>
      planTransition({ status: "IN_REVIEW", publishedAt: null }, "APPROVE", {}, notReady, NOW),
    ).toThrow("not ready");
    expect(
      planTransition({ status: "IN_REVIEW", publishedAt: null }, "APPROVE", {}, ready, NOW),
    ).toEqual({ to: "APPROVED", publishedAt: undefined, reviewNote: null });
  });

  it("needs a note to request changes or reject", () => {
    expect(() =>
      planTransition(
        { status: "IN_REVIEW", publishedAt: null },
        "REQUEST_CHANGES",
        { note: " " },
        ready,
        NOW,
      ),
    ).toThrow("Add a note");
    expect(
      planTransition(
        { status: "IN_REVIEW", publishedAt: null },
        "REJECT",
        { note: "Off-topic" },
        notReady,
        NOW,
      ),
    ).toMatchObject({ to: "ARCHIVED", reviewNote: "Off-topic" });
  });

  it("schedules only in the future and publishes now", () => {
    const approved = { status: "APPROVED" as const, publishedAt: null };
    expect(() =>
      planTransition(approved, "SCHEDULE", { publishAt: "2026-12-08T09:00:00.000Z" }, ready, NOW),
    ).toThrow("future");
    expect(() => planTransition(approved, "SCHEDULE", {}, ready, NOW)).toThrow("future");
    expect(
      planTransition(approved, "SCHEDULE", { publishAt: "2026-12-09T06:00:00.000Z" }, ready, NOW)
        .publishedAt,
    ).toEqual(new Date("2026-12-09T06:00:00.000Z"));
    expect(planTransition(approved, "PUBLISH_NOW", {}, ready, NOW).publishedAt).toEqual(NOW);
  });

  it("clears the go-live time when a card leaves the live path", () => {
    const live = { status: "PUBLISHED" as const, publishedAt: NOW };
    expect(planTransition(live, "BACK_TO_DRAFT", {}, notReady, NOW)).toMatchObject({
      to: "DRAFT",
      publishedAt: null,
    });
    expect(planTransition(live, "ARCHIVE", {}, notReady, NOW).publishedAt).toBeUndefined();
  });

  it("only allows edits before approval", () => {
    expect(isEditable("DRAFT")).toBe(true);
    expect(isEditable("IN_REVIEW")).toBe(true);
    expect(isEditable("APPROVED")).toBe(false);
    expect(isEditable("PUBLISHED")).toBe(false);
  });

  it("treats Scheduled cards as live once their time passes", () => {
    expect(isLive("SCHEDULED", new Date("2026-12-08T09:00:00Z"), NOW)).toBe(true);
    expect(isLive("SCHEDULED", new Date("2026-12-09T09:00:00Z"), NOW)).toBe(false);
    expect(isLive("APPROVED", new Date("2026-12-08T09:00:00Z"), NOW)).toBe(false);
  });
});

describe("publish gate", () => {
  it("passes a fully checked Daily Pulse", () => {
    expect(checkReadiness(pulse)).toEqual({ ready: true, problems: [] });
  });

  it("counts independent sources by website, not by link", () => {
    expect(
      independentSourceCount(["https://www.bog.gov.gh/a", "https://bog.gov.gh/b", "not a url"]),
    ).toBe(1);
  });

  it("needs 2 independent sources for numbers", () => {
    const r = checkReadiness({
      ...pulse,
      claims: [
        {
          kind: "STATISTIC",
          status: "VERIFIED",
          sources: ["https://bog.gov.gh/a", "https://www.bog.gov.gh/b"],
        },
      ],
    });
    expect(r.problems).toEqual(["Fact 1 (number) needs 2 independent sources."]);
  });

  it("blocks unchecked and disputed facts, including claims about living people", () => {
    const r = checkReadiness({
      ...pulse,
      claims: [
        { kind: "LIVING_PERSON", status: "UNCHECKED", sources: [] },
        { kind: "OTHER", status: "DISPUTED", sources: [] },
      ],
    });
    expect(r.problems).toEqual([
      "Fact 1 (claim about a living person) is not checked yet.",
      "Fact 2 (claim) is disputed. Fix or remove it.",
    ]);
  });

  it("makes AI Daily Pulse drafts list their facts", () => {
    expect(checkReadiness({ ...pulse, claims: [] }).problems).toContain(
      "List the facts in this AI draft so they can be checked.",
    );
    expect(checkReadiness({ ...pulse, origin: "HUMAN", claims: [] }).ready).toBe(true);
  });

  it("enforces sources, disclaimers, quiz questions and a valid body", () => {
    const r = checkReadiness({
      ...pulse,
      origin: "HUMAN",
      claims: [],
      type: "QUIZ",
      body: {},
      worlds: ["BUSINESS", "INVESTMENT_BANKING"],
      isFirstWin: true,
    });
    expect(r.problems).toEqual([
      "Add at least one quiz question.",
      "The first-win card needs exactly one quiz question.",
      'Investment & Banking cards need the disclaimer "Educational content, not financial advice."',
    ]);
    expect(
      checkReadiness({ ...pulse, origin: "HUMAN", claims: [], sourceUrl: null }).problems,
    ).toEqual(["Daily Pulse cards must credit and link their source."]);
    expect(checkReadiness({ ...pulse, body: { headline: "" } }).problems[0]).toMatch(
      /Finish the card content/,
    );
  });
});
