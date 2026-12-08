import { describe, expect, it } from "vitest";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import { assertAuthenticated, assertHasRole, assertSelfOrAdmin, type AuthActor } from "./rbac";

const learner: AuthActor = {
  userId: "user-1",
  firebaseUid: "fb-1",
  role: "LEARNER",
};

const admin: AuthActor = {
  userId: "user-2",
  firebaseUid: "fb-2",
  role: "ADMIN",
};

describe("RBAC authorization guards", () => {
  it("throws UnauthorizedError when actor is missing", () => {
    expect(() => assertAuthenticated(null)).toThrow(UnauthorizedError);
  });

  it("allows matching role and rejects non-matching role", () => {
    expect(assertHasRole(admin, ["EDITOR", "ADMIN"])).toEqual(admin);
    expect(() => assertHasRole(learner, ["EDITOR", "ADMIN"])).toThrow(ForbiddenError);
  });

  it("allows self or admin on user-owned resources", () => {
    expect(assertSelfOrAdmin(learner, "user-1")).toEqual(learner);
    expect(assertSelfOrAdmin(admin, "user-1")).toEqual(admin);
    expect(() => assertSelfOrAdmin(learner, "user-2")).toThrow(ForbiddenError);
  });
});
