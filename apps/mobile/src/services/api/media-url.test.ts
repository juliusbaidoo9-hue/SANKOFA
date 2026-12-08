import { describe, expect, it } from "vitest";
import { resolveMediaUrl } from "./media-url";

const api = "https://api.sankofa.app/api/v1";

describe("resolveMediaUrl", () => {
  it("keeps absolute https URLs", () => {
    const u = "https://x.supabase.co/storage/v1/object/public/media/a.webp";
    expect(resolveMediaUrl(u, api)).toBe(u);
  });

  it("resolves local-dev paths against the API origin", () => {
    expect(resolveMediaUrl("/api/v1/media/files/cards/a.webp", "http://10.0.2.2:3000/api/v1")).toBe(
      "http://10.0.2.2:3000/api/v1/media/files/cards/a.webp",
    );
  });

  it("rejects other schemes", () => {
    expect(resolveMediaUrl("javascript:alert(1)", api)).toBeNull();
    expect(resolveMediaUrl("file:///etc/passwd", api)).toBeNull();
  });
});
