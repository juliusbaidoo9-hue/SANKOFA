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
import { useAppTheme } from "../../theme/ThemeContext";
import { sankofaTheme } from "../../theme/tokens";

export interface AuthUser {
  method: "phone" | "google" | "email";
  identifier: string;
}

type AuthStep = "main" | "otp" | "email" | "email-sent";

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
  const [email, setEmail] = useState("");

  const cleanPhone = phone.replace(/\s+/g, "");
  const canContinuePhone = cleanPhone.length >= 9;
  const canVerifyOtp = otp.trim().length >= 4;
  const canSendEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  function resetAndClose() {
    setStep("main");
    setOtp("");
    onClose();
  }

  function finishAuth(user: AuthUser) {
    setStep("main");
    setOtp("");
    onAuthenticated(user);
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

            {/* Top header row */}
            <View style={styles.headerRow}>
              {step !== "main" ? (
                <Pressable
                  accessibilityLabel="Back"
                  onPress={() => setStep(step === "email-sent" ? "email" : "main")}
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
                    : step === "email"
                      ? "Continue with Email"
                      : "Check your inbox"}
              </Text>

              <Pressable
                accessibilityLabel="Close"
                onPress={resetAndClose}
                style={styles.headerIconBtn}
              >
                <Ionicons name="close" size={22} color={palette.textMuted} />
              </Pressable>
            </View>

            {/* STEP 1: Main Bottom Sheet (Phone +233 | Google | Email) */}
            {step === "main" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Like, save, comment, and build your daily streak.
                </Text>

                {/* Phone number with +233 country code + divider */}
                <View
                  style={[
                    styles.phoneRow,
                    { backgroundColor: palette.surfaceAlt },
                  ]}
                >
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
                  disabled={!canContinuePhone}
                  onPress={() => setStep("otp")}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    !canContinuePhone && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>Continue</Text>
                </Pressable>

                <View style={styles.orRow}>
                  <View style={[styles.orLine, { backgroundColor: palette.border }]} />
                  <Text style={[styles.orText, { color: palette.textMuted }]}>or</Text>
                  <View style={[styles.orLine, { backgroundColor: palette.border }]} />
                </View>

                <Pressable
                  onPress={() =>
                    finishAuth({ method: "google", identifier: "ama.mensah@gmail.com" })
                  }
                  style={[styles.secondaryBtn, { backgroundColor: palette.surfaceAlt }]}
                >
                  <Ionicons name="logo-google" size={18} color={palette.textPrimary} />
                  <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                    Continue with Google
                  </Text>
                </Pressable>

                <Pressable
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

            {/* STEP 2: Phone OTP */}
            {step === "otp" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  We sent a 6-digit code to +233 {phone.trim()}.
                </Text>

                <TextInput
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="Enter 6-digit code (e.g. 123456)"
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
                  disabled={!canVerifyOtp}
                  onPress={() =>
                    finishAuth({ method: "phone", identifier: `+233${cleanPhone}` })
                  }
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    !canVerifyOtp && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    Verify &amp; Sign In
                  </Text>
                </Pressable>
              </View>
            )}

            {/* STEP 3: Email Magic Link Input */}
            {step === "email" && (
              <View style={styles.body}>
                <Text style={[styles.subtitle, { color: palette.textMuted }]}>
                  Enter your email and we&apos;ll send you a one-time sign-in link.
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

                <Pressable
                  disabled={!canSendEmail}
                  onPress={() => setStep("email-sent")}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: palette.ctaBg },
                    !canSendEmail && styles.disabledBtn,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    Send one-time link
                  </Text>
                </Pressable>
              </View>
            )}

            {/* STEP 4: Email Magic Link Sent */}
            {step === "email-sent" && (
              <View style={styles.body}>
                <View style={[styles.sentIconCircle, { backgroundColor: palette.mintBg }]}>
                  <Ionicons name="mail-open-outline" size={28} color={palette.mint} />
                </View>

                <Text style={[styles.subtitle, { color: palette.textMuted, textAlign: "center" }]}>
                  We sent a one-time sign-in link to{" "}
                  <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>
                    {email.trim()}
                  </Text>
                  . Tap the link in your email to log in.
                </Text>

                <Pressable
                  onPress={() => finishAuth({ method: "email", identifier: email.trim() })}
                  style={[styles.primaryBtn, { backgroundColor: palette.ctaBg }]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.ctaText }]}>
                    Simulate Opening Link (Demo)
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
  sentIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginVertical: 6,
  },
});
