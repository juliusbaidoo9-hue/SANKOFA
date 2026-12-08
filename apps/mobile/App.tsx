import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppRoot } from "./src/app/AppRoot";
import { SessionProvider } from "./src/app/session";
import { SessionTheme } from "./src/app/SessionTheme";
import { SplashScreen } from "./src/features/onboarding/SplashScreen";
import { useBrandFonts } from "./src/theme/fonts";

export default function App() {
  const fontsReady = useBrandFonts();
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fontsReady ? (
        <SessionProvider>
          <SessionTheme>
            <AppRoot />
          </SessionTheme>
        </SessionProvider>
      ) : (
        <SplashScreen />
      )}
    </SafeAreaProvider>
  );
}
