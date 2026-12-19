import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  sendPhoneOtpEmulator,
  signInOrRegisterEmulator,
  verifyPhoneOtpEmulator,
  type LiveSessionUser,
} from "../../services/api/sankofaApi";
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

export interface AuthUser {
  method: "phone" | "google" | "email";
  identifier: string;
  idToken: string;
  profile: LiveSessionUser;
}

type AuthStep = "main" | "otp" | "email";

interface AuthSheetProps {
  visible: boolean;
  reason?: string;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export function AuthSheet({
  visible,
  reason = "Sign in to continue",
  onClose,
  onAuthenticated,
}: AuthSheetProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useAppTheme();

  const [step, setStep] = useState<AuthStep>("main");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [phoneSessionInfo, setPhoneSessionInfo] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanPhone = phone.replace(/\D+/g, "").replace(/^0/, "");
  const canContinuePhone = cleanPhone.length >= 9;
  const canVerifyOtp = otp.trim().length === 6 && Boolean(phoneSessionInfo);
  const canSubmitEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 6;

  function resetAndClose() {
    setStep("main");
    setOtp("");
    setPhoneSessionInfo(null);
    setDevOtpHint(null);
    setError(null);
    onClose();
  }

  async function handleSendPhoneOtp() {
    setError(null);
    setLoading(true);
    try {
      const e164 = `+233${cleanPhone}`;
      const { sessionInfo, devOtpCode } = await sendPhoneOtpEmulator(e164);
      setPhoneSessionInfo(sessionInfo);
      setDevOtpHint(devOtpCode ?? null);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyPhoneOtp() {
    if (!phoneSessionInfo) return;
    setError(null);
    setLoading(true);
    try {
      const e164 = `+233${cleanPhone}`;
      const { idToken, user } = await verifyPhoneOtpEmulator({
        sessionInfo: phoneSessionInfo,
        code: otp,
      });
      setStep("main");
      setOtp("");
      setPhoneSessionInfo(null);
      setDevOtpHint(null);
      onAuthenticated({ method: "phone", identifier: e164, idToken, profile: user });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP code.");
    } finally {
      setLoading(false);
    }
  }

  async function runLiveAuth(
    method: AuthUser["method"],
    identifier: string,
    emuEmail: string,
    emuPassword: string,
  ) {
    setError(null);
    setLoading(true);
    try {
      const { idToken, user } = await signInOrRegisterEmulator({
        email: emuEmail,
        password: emuPassword,
      });
      setStep("main");
      setOtp("");
      setPassword("");
      onAuthenticated({ method, identifier, idToken, profile: user });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Check server connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={resetAndClose} />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.sheetWrap}
        >
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: palette.surface,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: palette.border }]} />

            <View style={styles.headerRow}>
              {step !== "main" ? (
                <Pressable
                  accessibilityLabel="Back"
                  onPress={() => {
                    setError(null);
                    setStep("main");
                  }}
                  style={styles.headerIconBtn}
                >
                  <Ionicons name="chevron-back" size={22} color={palette.textPrimary} />
                </Pressable>
              ) : (
                <View style={styles.headerIconBtn} />
              )}

              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {step === "main"
                  ? reason
                  : step === "otp"
                    ? "Enter OTP code"
                    : "Continue with Email"}
              </Text>

              <Pressable
                accessibilityLabel="Close"
                onPress={resetAndClose}
                style={styles.headerIconBtn}
              >
                <Ionicons name="close" size={22} color={palette.textMuted} />
              </Pressable>
            </View>

            {error && (
              <Text style={[styles.errorText, { color: palette.danger, backgroundColor: palette.dangerBg }]}>
                {error}
              </Text>
            )}

            {/* STEP 1: Main Bottom Sheet (Phone +233 | Google | Email) */}
            {step === "main" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Creates your account automatically if you&apos;re new.
                </Text>

                <View style={[styles.phoneRow, { backgroundColor: palette.surfaceAlt }]}>
                  <View style={styles.countryCodeWrap}>
                    <Text style={[styles.countryCodeText, { color: palette.textPrimary }]}>
                      +233
                    </Text>
                  </View>
                  <View style={[styles.phoneDivider, { backgroundColor: palette.border }]} />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="24 123 4567"
                    placeholderTextColor={palette.textMuted}
                    keyboardType="phone-pad"
                    returnKeyType="done"
                    style={[styles.phoneInput, { color: palette.textPrimary }]}
                  />
                </View>

                <Pressable
                  disabled={!canContinuePhone || loading}
                  onPress={() => void handleSendPhoneOtp()}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    (!canContinuePhone || loading) && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    {loading ? "Sending OTP..." : "Continue"}
                  </Text>
                </Pressable>

                <View style={styles.orRow}>
                  <View style={[styles.orLine, { backgroundColor: palette.border }]} />
                  <Text style={[styles.orText, { color: palette.textMuted }]}>or</Text>
                  <View style={[styles.orLine, { backgroundColor: palette.border }]} />
                </View>

                <Pressable
                  disabled={loading}
                  onPress={() =>
                    void runLiveAuth(
                      "google",
                      "learner.google@sankofa.app",
                      "learner.google@sankofa.app",
                      "SankofaGoogle2026!",
                    )
                  }
                  style={[
                    styles.secondaryBtn,
                    { backgroundColor: palette.surfaceAlt },
                    loading && styles.disabledBtn,
                  ]}
                >
                  <Ionicons name="logo-google" size={18} color={palette.textPrimary} />
                  <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                    {loading ? "Connecting..." : "Continue with Google"}
                  </Text>
                </Pressable>

                <Pressable
                  disabled={loading}
                  onPress={() => setStep("email")}
                  style={[styles.secondaryBtn, { backgroundColor: palette.surfaceAlt }]}
                >
                  <Ionicons name="mail-outline" size={19} color={palette.textPrimary} />
                  <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                    Continue with Email
                  </Text>
                </Pressable>
              </View>
            )}

            {/* STEP 2: Real Firebase Phone OTP Verification */}
            {step === "otp" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Enter the 6-digit code sent to +233 {cleanPhone}.
                  {devOtpHint ? ` (Local dev code: ${devOtpHint})` : ""}
                </Text>

                <TextInput
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="Enter 6-digit OTP code"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  style={[
                    styles.singleInput,
                    { backgroundColor: palette.surfaceAlt, color: palette.textPrimary },
                  ]}
                />

                <Pressable
                  disabled={!canVerifyOtp || loading}
                  onPress={() => void handleVerifyPhoneOtp()}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    (!canVerifyOtp || loading) && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    {loading ? "Verifying..." : "Verify & Sign In"}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* STEP 3: Email + Password (Auto-creates account or signs in via Firebase Emulator) */}
            {step === "email" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Sign in or create a fresh Sankofa account with your email.
                </Text>

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor={palette.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  style={[
                    styles.singleInput,
                    { backgroundColor: palette.surfaceAlt, color: palette.textPrimary },
                  ]}
                />

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password (min 6 characters)"
                  placeholderTextColor={palette.textMuted}
                  secureTextEntry
                  style={[
                    styles.singleInput,
                    { backgroundColor: palette.surfaceAlt, color: palette.textPrimary },
                  ]}
                />

                <Pressable
                  disabled={!canSubmitEmail || loading}
                  onPress={() => void runLiveAuth("email", email.trim(), email.trim(), password)}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    (!canSubmitEmail || loading) && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    {loading ? "Signing in..." : "Continue"}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(8, 14, 26, 0.55)",
  },
  backdrop: {
    flex: 1,
  },
  sheetWrap: {
    width: "100%",
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    flex: 1,
  },
  errorText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 10,
  },
  body: {
    gap: 12,
    paddingBottom: 8,
  },
  subtitle: {
    fontFamily: sankofaTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  countryCodeWrap: {
    paddingRight: 12,
  },
  countryCodeText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  phoneDivider: {
    width: 1,
    height: 22,
    marginRight: 12,
  },
  phoneInput: {
    flex: 1,
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 16,
    paddingVertical: 10,
  },
  singleInput: {
    borderRadius: 12,
    minHeight: 50,
    paddingHorizontal: 14,
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 16,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  primaryBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "700",
  },
  disabledBtn: {
    opacity: 0.45,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 4,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  orText: {
    fontFamily: sankofaTheme.typography.fontFamily.medium,
    fontSize: 13,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 48,
    borderRadius: 12,
  },
  secondaryBtnText: {
    fontFamily: sankofaTheme.typography.fontFamily.bold,
    fontSize: 15,
    fontWeight: "600",
  },
});
