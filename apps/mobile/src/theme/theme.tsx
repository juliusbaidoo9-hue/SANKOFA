import React, { createContext, useContext, useMemo, type ReactNode } from "react";
import { sankofaTheme as t } from "./tokens";

/**
 * Colours by role, so screens follow Me > Settings > Dark mode. Brand colours
 * that always sit on a fixed navy or coloured surface (white text on navy,
 * Coral/Mint accents, the navy label on a coral button) stay in `t.colors`.
 *
 * Every text/background pair below keeps 4.5:1 (see theme.test.ts).
 */
export type Palette = {
  scheme: "light" | "dark";
  /** Page background. */
  bg: string;
  /** Cards, sheets, inputs. */
  surface: string;
  /** Main text on bg and surface. */
  text: string;
  /** Secondary text on bg and surface. */
  textMuted: string;
  /** Hairlines, progress and toggle tracks. */
  rule: string;
  /** Input outlines, list dividers and off toggle tracks (stronger than rule). */
  border: string;
  /** Coral used as text or a small mark on bg/surface. */
  accentText: string;
  /** Correct/success text on bg/surface. */
  successText: string;
  /** Navy blocks (avatar, navy buttons, header bands) that carry white text. */
  inverse: string;
  /** Full-screen navy chrome (feed, tab bar) that carries white text. */
  chrome: string;
};

export const lightPalette: Palette = {
  scheme: "light",
  bg: t.colors.cream,
  surface: t.colors.white,
  text: t.colors.navy,
  textMuted: t.colors.mutedText,
  rule: t.colors.rule,
  border: "#C9C9C4",
  accentText: t.colors.coralText,
  successText: t.colors.successGreen,
  inverse: t.colors.navy,
  chrome: t.colors.navy,
};

export const darkPalette: Palette = {
  scheme: "dark",
  bg: "#071426",
  surface: "#12294A",
  text: t.colors.cream,
  textMuted: t.colors.mutedOnNavy,
  rule: "#2A4166",
  border: "#3A5480",
  accentText: t.colors.coral,
  successText: t.colors.mint,
  inverse: "#1D3D6B",
  chrome: "#071426",
};

const PaletteContext = createContext<Palette>(lightPalette);

export function ThemeProvider(props: { dark: boolean; children: ReactNode }) {
  return (
    <PaletteContext.Provider value={props.dark ? darkPalette : lightPalette}>
      {props.children}
    </PaletteContext.Provider>
  );
}

export function usePalette(): Palette {
  return useContext(PaletteContext);
}

/** Styles built from the current palette; `factory` must be defined at module level. */
export function useThemedStyles<T>(factory: (c: Palette) => T): T {
  const c = usePalette();
  return useMemo(() => factory(c), [factory, c]);
}
