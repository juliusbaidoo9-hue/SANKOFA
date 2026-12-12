import { describe, expect, it } from "vitest";
import { sankofaTheme as t } from "./tokens";
import { darkPalette, lightPalette, type Palette } from "./theme";

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe.each<[string, Palette]>([
  ["light", lightPalette],
  ["dark", darkPalette],
])("%s palette", (_name, c) => {
  it.each(["text", "textMuted", "accentText", "successText"] as const)(
    "%s meets 4.5:1 on bg and surface",
    (role) => {
      expect(contrast(c[role], c.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(c[role], c.surface)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("white and muted-on-navy text meet 4.5:1 on inverse blocks and chrome", () => {
    for (const bg of [c.inverse, c.chrome]) {
      expect(contrast(t.colors.white, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.colors.mutedOnNavy, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("border role", () => {
  it("is visible against bg in both palettes", () => {
    expect(contrast(lightPalette.border, lightPalette.bg)).toBeGreaterThan(1.3);
    expect(contrast(darkPalette.border, darkPalette.bg)).toBeGreaterThan(1.3);
  });
});
