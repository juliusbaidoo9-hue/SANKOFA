import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FeedScreen } from "../features/feed/FeedScreen";
import { GuestPreviewScreen } from "../features/guest/GuestPreviewScreen";
import { MeScreen } from "../features/me/MeScreen";
import { AuthScreen } from "../features/onboarding/AuthScreen";
import { OnboardingFlow } from "../features/onboarding/OnboardingFlow";
import { SplashScreen } from "../features/onboarding/SplashScreen";
import { WelcomeCarousel } from "../features/onboarding/WelcomeCarousel";
import { PrimaryButton } from "../components/ui";
import { sankofaTheme as t } from "../theme/tokens";
import { usePalette, useThemedStyles, type Palette } from "../theme/theme";
import { useSession } from "./session";
import { TabBar, type Tab } from "./TabBar";

type SignedOutScreen = "welcome" | "guest" | "auth" | "signIn";

/**
 * Top-level flow without a navigation library (keeps the APK small):
 * Splash → Welcome → (Guest preview | Sign up) → Onboarding → Home / Me.
 */
export function AppRoot() {
  const styles = useThemedStyles(makeStyles);
  const { state, refresh, signOut } = useSession();
  const [splashDone, setSplashDone] = useState(false);
  const [signedOutScreen, setSignedOutScreen] = useState<SignedOutScreen>("welcome");
  const [tab, setTab] = useState<Tab>("home");

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  if (!splashDone || state.status === "loading") {
    return splashDone ? <Loading /> : <SplashScreen />;
  }

  if (state.status === "error") {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.errorTitle} accessibilityRole="header">
          We couldn't load your account
        </Text>
        <Text style={styles.errorBody}>{state.message}</Text>
        <PrimaryButton label="Try again" onPress={() => void refresh()} style={styles.gap} />
        <PrimaryButton
          label="Sign out"
          variant="ghost"
          onPress={() => void signOut()}
          style={styles.gap}
        />
      </SafeAreaView>
    );
  }

  if (state.status === "signedOut") {
    if (signedOutScreen === "guest") {
      return (
        <GuestPreviewScreen
          onSignUp={() => setSignedOutScreen("auth")}
          onBack={() => setSignedOutScreen("welcome")}
        />
      );
    }
    if (signedOutScreen === "auth" || signedOutScreen === "signIn") {
      return (
        <AuthScreen
          key={signedOutScreen}
          initialMode={signedOutScreen === "signIn" ? "signIn" : "signUp"}
          onBack={() => setSignedOutScreen("welcome")}
        />
      );
    }
    return (
      <WelcomeCarousel
        onSignUp={() => setSignedOutScreen("auth")}
        onSignIn={() => setSignedOutScreen("signIn")}
        onPreview={() => setSignedOutScreen("guest")}
      />
    );
  }

  if (!state.me.profile.onboardingCompleted) {
    return <OnboardingFlow />;
  }

  return (
    <View style={styles.main}>
      <View style={styles.main}>{tab === "home" ? <FeedScreen /> : <MeScreen />}</View>
      <TabBar active={tab} onChange={setTab} />
    </View>
  );
}

function Loading() {
  const styles = useThemedStyles(makeStyles);
  const c = usePalette();
  return (
    <View style={[styles.center, { backgroundColor: c.chrome }]}>
      <ActivityIndicator color={t.colors.offWhite} size="large" accessibilityLabel="Loading" />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    main: { flex: 1, backgroundColor: c.chrome },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: t.spacing.lg,
      backgroundColor: c.bg,
    },
    errorTitle: {
      fontFamily: t.fonts.title,
      fontSize: t.typography.h2,
      color: c.text,
      textAlign: "center",
    },
    errorBody: {
      fontFamily: t.fonts.body,
      fontSize: 16,
      color: c.text,
      textAlign: "center",
      marginTop: t.spacing.sm,
    },
    gap: { marginTop: t.spacing.md, alignSelf: "stretch" },
  });
