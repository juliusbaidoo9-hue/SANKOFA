import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { loadJson, saveJson, STORAGE_KEYS } from "../services/storage/localStore";

export type ThemeMode = "light" | "dark";

export interface AppPalette {
  mode: ThemeMode;
  canvas: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  coral: string;
  coralText: string;
  mint: string;
  mintBg: string;
  danger: string;
  dangerBg: string;
  ctaBg: string;
  ctaText: string;
  chipBg: string;
  chipText: string;
}

const LIGHT_PALETTE: AppPalette = {
  mode: "light",
  canvas: "#F7F7F5",
  surface: "#FFFFFF",
  surfaceAlt: "#EFEFEA",
  border: "#E2E3E1",
  textPrimary: "#111827",
  textSecondary: "#374151",
  textMuted: "#6B7280",
  coral: "#FF6F61",
  coralText: "#C3473D",
  mint: "#1F7A5A",
  mintBg: "#E6F5EE",
  danger: "#C62828",
  dangerBg: "#FDECEC",
  ctaBg: "#14213D",
  ctaText: "#FFFFFF",
  chipBg: "#ECECE8",
  chipText: "#374151",
};

const DARK_PALETTE: AppPalette = {
  mode: "dark",
  canvas: "#090B10",
  surface: "#151821",
  surfaceAlt: "#1E2230",
  border: "#272C3B",
  textPrimary: "#FFFFFF",
  textSecondary: "#D4DAE6",
  textMuted: "#9BA3B5",
  coral: "#FF6F61",
  coralText: "#FF857A",
  mint: "#3EB489",
  mintBg: "#15332A",
  danger: "#EF5350",
  dangerBg: "rgba(239, 83, 80, 0.16)",
  ctaBg: "#FF6F61",
  ctaText: "#FFFFFF",
  chipBg: "#202534",
  chipText: "#D4DAE6",
};

interface ThemeContextValue {
  mode: ThemeMode;
  palette: AppPalette;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  palette: LIGHT_PALETTE,
  setMode: () => undefined,
  toggleMode: () => undefined,
});

export function ThemeProvider({
  initialMode = "light",
  children,
}: {
  initialMode?: ThemeMode;
  children: React.ReactNode;
}) {
  const [mode, setModeState] = useState<ThemeMode>(initialMode);

  useEffect(() => {
    let active = true;
    void loadJson<ThemeMode>(STORAGE_KEYS.themeMode).then((saved) => {
      if (active && (saved === "light" || saved === "dark")) {
        setModeState(saved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    void saveJson(STORAGE_KEYS.themeMode, next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      void saveJson(STORAGE_KEYS.themeMode, next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      palette: mode === "light" ? LIGHT_PALETTE : DARK_PALETTE,
      setMode,
      toggleMode,
    }),
    [mode, setMode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
