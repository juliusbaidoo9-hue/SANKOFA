import { Platform } from "react-native";

/**
 * Sankofa design tokens.
 * Typography uses clean, high-readability standard sans-serif fonts (Roboto on
 * Android, SF Pro / System on iOS) rather than serif display fonts.
 */
export const SLOGAN = "Learn it. Build it. Your pocket MBA.";

export const sankofaTheme = {
  colors: {
    navy: "#14213D",
    coral: "#FF6F61",
    mint: "#3EB489",
    offWhite: "#F7F7F5",
    lightGrey: "#E9E9E6",
    charcoal: "#2B2B2B",
    errorRed: "#D64545",
    white: "#FFFFFF",
    /** Secondary text on off-white; 6.9:1 contrast. */
    mutedText: "#5A5A5A",
    /** Secondary text on navy; 7.4:1 contrast. */
    mutedOnNavy: "#B8C0D2",
  },
  spacing: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    button: 12,
    card: 16,
  },
  typography: {
    fontFamily: {
      regular: Platform.select({
        android: "Roboto",
        ios: "System",
        default: "System",
      }),
      medium: Platform.select({
        android: "Roboto",
        ios: "System",
        default: "System",
      }),
      bold: Platform.select({
        android: "Roboto",
        ios: "System",
        default: "System",
      }),
    },
    h1: 28,
    h2: 22,
    h3: 18,
    body: 15,
    caption: 12,
  },
} as const;
