import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { processAvatar, processImage } from "./image-processor";

async function png(width: number, height: number) {
  return new Uint8Array(
    await sharp({ create: { width, height, channels: 3, background: "#0B1F3A" } })
      .png()
      .withMetadata({ exif: { IFD0: { Artist: "secret" } } })
      .toBuffer(),
  );
}

describe("processImage", () => {
  it("stores a WebP no wider than 1280px and drops metadata", async () => {
    const out = await processImage(await png(2400, 1200));
    expect(out).toMatchObject({ width: 1280, height: 640, mimeType: "image/webp" });
    const meta = await sharp(out.body).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });

  it("keeps small photos at their size", async () => {
    const out = await processImage(await png(600, 400));
    expect(out).toMatchObject({ width: 600, height: 400 });
  });

  it("rejects files that are not photos, whatever their name", async () => {
    await expect(processImage(new TextEncoder().encode("<svg onload=alert(1)>"))).rejects.toThrow(
      "isn't an image",
    );
    const gif = new Uint8Array(
      await sharp({ create: { width: 4, height: 4, channels: 3, background: "#fff" } })
        .gif()
        .toBuffer(),
    );
    await expect(processImage(gif)).rejects.toThrow("JPEG, PNG or WebP");
  });
});

describe("processAvatar", () => {
  it("crops to a 512px square WebP and drops metadata", async () => {
    const out = await processAvatar(await png(2000, 1200));
    expect(out).toMatchObject({ width: 512, height: 512, mimeType: "image/webp" });
    const meta = await sharp(out.body).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });

  it("rejects files that are not photos", async () => {
    await expect(processAvatar(new TextEncoder().encode("<svg/>"))).rejects.toThrow(
      "isn't an image",
    );
  });
});
