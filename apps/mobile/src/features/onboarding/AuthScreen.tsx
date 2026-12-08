import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorText, Field, PrimaryButton } from "../../components/ui";
import { isFirebaseConfigured } from "../../config/env";
import {
  describeAuthError,
  resetPassword,
  signInWithEmail,
  signUpWithEmail,
} from "../../services/auth/firebase";
import { sankofaTheme as t } from "../../theme/tokens";
import { useThemedStyles, type Palette } from "../../theme/theme";

/**
 * Step 3: sign up / sign in with Firebase Auth (email for now).
 * Phone OTP (+233), Google and Apple need native modules and a development build;
 * they plug into services/auth/firebase.ts without changing this flow.
 * On success, SessionProvider picks up the Firebase user and calls POST /auth/session.
 */
export function AuthScreen(props: { onBack: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const [mode, setMode] = useState<"signUp" | "signIn">("signUp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const configured = isFirebaseConfigured();

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      if (mode === "signUp") await signUpWithEmail(email, password);
      else await signInWithEmail(email, password);
    } catch (e) {
      setError(describeAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    setError(null);
    try {
      await resetPassword(email);
      setNotice("Check your email for a reset link.");
    } catch (e) {
      setError(describeAuthError(e));
    }
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" onPress={props.onBack} style={styles.back}>
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <Text style={styles.title}>
            {mode === "signUp" ? "Create your account" : "Welcome back"}
          </Text>
          <Text style={styles.sub}>
            {mode === "signUp"
              ? "Free forever. Your progress and streak are saved to your account."
              : "Sign in to pick up your streak."}
          </Text>

          {!configured && (
            <Text style={styles.warn}>
              Sign-in isn't set up in this build yet. Add the Firebase EXPO_PUBLIC_* values to .env.
            </Text>
          )}

          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === "signUp" ? "new-password" : "current-password"}
            placeholder="At least 6 characters"
          />
          <ErrorText message={error} />
          {notice && <Text style={styles.notice}>{notice}</Text>}

          <PrimaryButton
            label={mode === "signUp" ? "Sign up" : "Sign in"}
            onPress={() => void submit()}
            loading={busy}
            disabled={!configured || !email || password.length < 6}
            style={styles.submit}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setMode(mode === "signUp" ? "signIn" : "signUp");
              setError(null);
            }}
            style={styles.link}
          >
            <Text style={styles.linkText}>
              {mode === "signUp"
                ? "Already have an account? Sign in"
                : "New here? Create an account"}
            </Text>
          </Pressable>
          {mode === "signIn" && (
            <Pressable accessibilityRole="button" onPress={() => void forgot()} style={styles.link}>
              <Text style={styles.linkText}>Forgot password?</Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.bg },
    content: { padding: t.spacing.lg },
    back: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
    backText: { fontFamily: t.fonts.label, color: c.text, fontSize: 16 },
    title: {
      fontFamily: t.fonts.headline,
      fontSize: t.typography.h1,
      color: c.text,
      marginTop: t.spacing.md,
    },
    sub: {
      fontFamily: t.fonts.body,
      fontSize: 16,
      color: c.textMuted,
      marginTop: t.spacing.xs,
      marginBottom: t.spacing.lg,
      lineHeight: 23,
    },
    warn: {
      fontFamily: t.fonts.body,
      backgroundColor: c.surface,
      color: c.text,
      padding: t.spacing.sm,
      borderRadius: t.radius.button,
      marginBottom: t.spacing.md,
      fontSize: 14,
    },
    notice: {
      fontFamily: t.fonts.body,
      color: c.successText,
      fontSize: 14,
      marginTop: t.spacing.xs,
    },
    submit: { marginTop: t.spacing.md },
    link: {
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      marginTop: t.spacing.xs,
    },
    linkText: { fontFamily: t.fonts.label, color: c.text, fontSize: 15 },
  });
