import { Platform } from "react-native";

/**
 * Sankofa Mobile Design System tokens translated directly from Stitch DESIGN.md.
 * Clean geometric sans-serif only (Inter / Roboto / System) — strictly no serif fonts.
 */
export const sankofaTheme = {
  colors: {
    // Primary dark & immersive surfaces
    darkCanvas: "#0B0F1A",
    darkSurface: "#141B2D",
    darkBorder: "#1E293B",
    deepNavy: "#14213D",
    navyBar: "#0D1629",
    navySlate: "#1D2C4D",
    navyBorder: "#2E3E61",
    mutedNavy: "#9EABCE",
    scrimDark: "#080E1A",

    // Light reading surfaces (Daily Pulse)
    warmOffWhite: "#F7F7F5",
    charcoal: "#2B2B2B",
    mutedCharcoal: "#5D5F5D",
    lightBorder: "#E2E3E1",

    // Brand accents
    coralAccent: "#FF6F61",
    coralText: "#C3473D", // 4.5:1+ contrast on warmOffWhite
    mintAccent: "#3EB489",
    mintTint: "#193A43",
    errorRed: "#D64545",

    // Neutrals & chips (flat, understated — no neon glows)
    pureWhite: "#FFFFFF",
    coolGrey: "#94A3B8",
    chipNeutral: "#1D2433",
    silverText: "#CBD5E1",
    chipAi: "#1C2436",
  },
  spacing: {
    xs: 4,
    sm: 8,
    s12: 12,
    md: 16,
    pageMargin: 20,
    lg: 24,
    xl: 32,
    navHeight: 64,
    tapMin: 44,
    optionMin: 52,
  },
  radius: {
    sm: 4,
    default: 8,
    md: 12,
    card: 14,
    lg: 16,
    full: 9999,
  },
  typography: {
    fontFamily: {
      regular: Platform.select({ android: "Roboto", ios: "System", default: "System" }),
      medium: Platform.select({ android: "Roboto", ios: "System", default: "System" }),
      bold: Platform.select({ android: "Roboto", ios: "System", default: "System" }),
    },
    headlineLg: { fontSize: 24, lineHeight: 30, fontWeight: "700" as const, letterSpacing: -0.4 },
    headlineMd: { fontSize: 20, lineHeight: 26, fontWeight: "700" as const, letterSpacing: -0.3 },
    titleLg: { fontSize: 18, lineHeight: 24, fontWeight: "700" as const, letterSpacing: -0.2 },
    bodyLg: { fontSize: 16, lineHeight: 24, fontWeight: "400" as const },
    bodyMd: { fontSize: 15, lineHeight: 22, fontWeight: "400" as const },
    bodySm: { fontSize: 13, lineHeight: 18, fontWeight: "400" as const },
    labelLg: { fontSize: 14, lineHeight: 20, fontWeight: "600" as const },
    labelMd: { fontSize: 12, lineHeight: 16, fontWeight: "600" as const, letterSpacing: 0.4 },
    labelSm: { fontSize: 11, lineHeight: 14, fontWeight: "600" as const, letterSpacing: 0.6 },
  },
} as const;
