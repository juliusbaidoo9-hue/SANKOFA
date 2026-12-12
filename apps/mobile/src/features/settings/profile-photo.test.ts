import { describe, expect, it } from "vitest";
import { toAvatarUpload } from "./profile-photo";

describe("toAvatarUpload", () => {
  it("uses the picker's type and name when present", () => {
    expect(
      toAvatarUpload({ uri: "file:///a/b.jpg", mimeType: "image/jpeg", fileName: "b.jpg" }),
    ).toEqual({
      ok: true,
      upload: { uri: "file:///a/b.jpg", mimeType: "image/jpeg", name: "b.jpg" },
    });
  });

  it("works out the type from the file name when the picker gives none", () => {
    expect(toAvatarUpload({ uri: "file:///x/photo.PNG" })).toEqual({
      ok: true,
      upload: { uri: "file:///x/photo.PNG", mimeType: "image/png", name: "profile.png" },
    });
  });

  it("refuses photos over 5 MB and unsupported types before uploading", () => {
    expect(toAvatarUpload({ uri: "file:///a.jpg", fileSize: 6 * 1024 * 1024 })).toMatchObject({
      ok: false,
    });
    expect(toAvatarUpload({ uri: "file:///a.heic", mimeType: "image/heic" })).toEqual({
      ok: false,
      message: "Use a JPEG, PNG or WebP photo.",
    });
  });
});
