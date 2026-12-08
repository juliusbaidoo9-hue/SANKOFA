import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppRoot } from "./src/app/AppRoot";
import { SessionProvider } from "./src/app/session";

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SessionProvider>
        <AppRoot />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
