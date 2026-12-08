import { describe, expect, it } from "vitest";
import { assertRoleChangeAllowed } from "./role-admin.domain";

const base = { actorUserId: "a", targetUserId: "b", activeAdminCount: 2 } as const;

describe("role changes", () => {
  it("lets an admin promote and demote other people", () => {
    expect(() =>
      assertRoleChangeAllowed({ ...base, currentRole: "LEARNER", nextRole: "EDITOR" }),
    ).not.toThrow();
    expect(() =>
      assertRoleChangeAllowed({ ...base, currentRole: "ADMIN", nextRole: "EDITOR" }),
    ).not.toThrow();
  });

  it("refuses changing your own role", () => {
    expect(() =>
      assertRoleChangeAllowed({
        ...base,
        targetUserId: "a",
        currentRole: "ADMIN",
        nextRole: "LEARNER",
      }),
    ).toThrow("your own role");
  });

  it("never demotes the last admin", () => {
    expect(() =>
      assertRoleChangeAllowed({
        ...base,
        activeAdminCount: 1,
        currentRole: "ADMIN",
        nextRole: "EDITOR",
      }),
    ).toThrow("at least one admin");
  });

  it("rejects a change to the same role", () => {
    expect(() =>
      assertRoleChangeAllowed({ ...base, currentRole: "EDITOR", nextRole: "EDITOR" }),
    ).toThrow("already");
  });
});
