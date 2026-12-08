/**
 * Sankofa design tokens — Brand Guide v1.3 (December 2026).
 *
 * Colour balance: ~60% Navy, ~20% Paper Cream, ~10% Egg Coral, ~10% Growth Mint,
 * White for cards and clean surfaces. No gold, no other background colours.
 *
 * Accessibility (4.5:1 minimum, repo rule): Coral and Mint pass as text on Navy
 * (6.1:1 and 6.4:1) but not on Cream or White (about 2.4:1). On light surfaces we
 * use the darker text variants below; brand Coral/Mint stay for fills, icons and
 * text on Navy. Coral buttons carry Navy labels (6.1:1).
 */
export const SLOGAN_LINE_1 = "Learn it. Build it.";
export const SLOGAN_LINE_2 = "YOUR POCKET MBA";
/** One-line form for share text and screen readers. */
export const SLOGAN = "Learn it. Build it. Your pocket MBA.";

const brand = {
  navy: "#0B1F3A",
  coral: "#FF6F61",
  mint: "#3EB489",
  cream: "#F4F1EA",
  white: "#FFFFFF",
} as const;

export const sankofaTheme = {
  colors: {
    ...brand,
    /** Page background on light screens (Paper Cream). */
    offWhite: brand.cream,
    /** Body text on light surfaces: brand says Navy for text. */
    charcoal: brand.navy,
    /** Secondary text on cream (6.4:1) and white (7.2:1). */
    mutedText: "#4A5872",
    /** Secondary text on navy (9.1:1). */
    mutedOnNavy: "#B8C0D2",
    /** Hairlines, progress tracks and toggle tracks; never a background. */
    rule: "#DCD6C8",
    /** Coral for text on light surfaces (5.1:1 on cream). */
    coralText: "#B83A2E",
    /** Correct answers and success text on light surfaces (4.7:1 on cream). */
    successGreen: "#1F7A55",
    /** Wrong-answer fill with white text (5.7:1). */
    wrongFill: "#B83A2E",
    /** Second navy used only for the app-icon glow and raised navy surfaces. */
    navyRaised: "#16325C",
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
  /**
   * Font names, one per weight (Android ignores fontWeight with custom fonts).
   * Never set fontWeight next to these. Roboto is only Android's fallback.
   */
  fonts: {
    /** Only the word "Sankofa" and big brand moments. */
    logo: "ADLaMDisplay_400Regular",
    /** Headlines, 32–40. */
    headline: "Poppins_800ExtraBold",
    /** Titles, slogan and buttons, 22–26. */
    title: "Poppins_700Bold",
    /** Labels and tags, 13–16. */
    label: "Inter_500Medium",
    /** Body, 15–17. */
    body: "Inter_400Regular",
  },
  typography: {
    h1: 32,
    h2: 24,
    h3: 18,
    body: 16,
    caption: 13,
  },
} as const;
