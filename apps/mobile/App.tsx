import React from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LaunchScreen } from "./src/features/launch/LaunchScreen";

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <LaunchScreen />
    </SafeAreaProvider>
  );
}
