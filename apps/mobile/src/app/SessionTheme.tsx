import React, { type ReactNode } from "react";
import { ThemeProvider } from "../theme/theme";
import { useSession } from "./session";

/**
 * Light by default (brand guide); dark once a signed-in learner turns on
 * Me > Settings > Dark mode. Switches live when the setting is saved.
 */
export function SessionTheme(props: { children: ReactNode }) {
  const { state } = useSession();
  const dark = state.status === "signedIn" && state.me.profile.settings.darkMode;
  return <ThemeProvider dark={dark}>{props.children}</ThemeProvider>;
}
