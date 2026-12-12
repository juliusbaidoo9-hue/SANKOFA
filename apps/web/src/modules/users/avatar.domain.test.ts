import { describe, expect, it } from "vitest";
import { avatarFolder, ownAvatarKey } from "./avatar.service";

const me = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const file = "33333333-3333-4333-8333-333333333333.webp";

describe("ownAvatarKey", () => {
  it("finds the key in Supabase and local URLs", () => {
    expect(
      ownAvatarKey(
        me,
        `https://x.supabase.co/storage/v1/object/public/media/avatars/${me}/${file}`,
      ),
    ).toBe(`${avatarFolder(me)}${file}`);
    expect(ownAvatarKey(me, `/api/v1/media/files/avatars/${me}/${file}`)).toBe(
      `avatars/${me}/${file}`,
    );
  });

  it("never returns another learner's photo or a foreign URL", () => {
    expect(ownAvatarKey(me, `https://x/avatars/${other}/${file}`)).toBeNull();
    expect(ownAvatarKey(me, "https://example.com/me.jpg")).toBeNull();
    expect(ownAvatarKey(me, `https://x/avatars/${me}/../cards/a.webp`)).toBeNull();
    expect(ownAvatarKey(me, null)).toBeNull();
  });
});
