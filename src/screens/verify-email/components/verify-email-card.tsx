import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { colors } from "@/theme/colors";
import { OtpInputGroup } from "./otp-input-group";
import {
  VERIFY_EMAIL_COLORS,
  VERIFY_EMAIL_STRINGS,
  OTP_LENGTH,
} from "../constants";

interface Props {
  otp: string[];
  setOtpDigit: (index: number, digit: string) => void;
  setFullOtp: (code: string) => void;
  isVerifying: boolean;
  isResending: boolean;
  countdown: number;
  canResend: boolean;
  onVerify: () => Promise<void>;
  onResend: () => Promise<void>;
  onChangeEmail: () => void;
  onLogin: () => void;
}

export function VerifyEmailCard({
  otp,
  setOtpDigit,
  setFullOtp,
  isVerifying,
  isResending,
  countdown,
  canResend,
  onVerify,
  onResend,
  onChangeEmail,
  onLogin,
}: Props) {
  const isComplete = otp.filter(Boolean).length === OTP_LENGTH;
  const isCtaDisabled = !isComplete || isVerifying;
  const linkHitSlop = { top: 12, bottom: 12, left: 12, right: 12 };
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const formattedCountdown = `(in ${minutes < 10 ? `0${minutes}` : minutes}:${seconds < 10 ? `0${seconds}` : seconds})`;

  return (
    <View style={styles.card}>
      {/* 1. 6-DIGIT OTP INPUTS */}
      <OtpInputGroup
        otp={otp}
        setOtpDigit={setOtpDigit}
        setFullOtp={setFullOtp}
        disabled={isVerifying}
        onCompleteSubmit={isComplete ? onVerify : undefined}
      />

      {/* 2. VERIFY & PROCEED BUTTON (Solid Navy matching reference mockup) */}
      <View style={styles.submitButtonClip}>
        <Pressable
          onPress={onVerify}
          disabled={isCtaDisabled}
          android_ripple={{ color: colors.whiteAlpha20 }}
          style={({ pressed }) => [
            styles.submitButton,
            !isComplete && styles.submitButtonIncomplete,
            isVerifying && styles.submitButtonIncomplete,
            pressed && Platform.OS !== "android" && styles.pressedOpacity,
          ]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Verify and proceed"
          accessibilityState={{ disabled: isCtaDisabled, busy: isVerifying }}
        >
          {isVerifying ? (
            <ActivityIndicator color={VERIFY_EMAIL_COLORS.cardBg} size="small" />
          ) : (
            <Text style={styles.submitButtonText}>
              {VERIFY_EMAIL_STRINGS.ctaButtonText}
            </Text>
          )}
        </Pressable>
      </View>

      {/* 3. RESEND COUNTDOWN ROW (Didn't receive the code? Resend (in 00:55)) */}
      <View style={styles.resendContainer}>
        <Text style={styles.resendText}>
          {VERIFY_EMAIL_STRINGS.resendPrefix}
        </Text>
        {canResend ? (
          <TouchableOpacity
            onPress={onResend}
            disabled={isResending}
            hitSlop={linkHitSlop}
            style={styles.inlineLinkTouch}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Resend verification code"
            accessibilityState={{ disabled: isResending, busy: isResending }}
          >
            {isResending ? (
              <ActivityIndicator
                size="small"
                color={VERIFY_EMAIL_COLORS.brandBlue}
                style={styles.resendSpinner}
              />
            ) : (
              <Text style={styles.resendActionActive}>
                {VERIFY_EMAIL_STRINGS.resendAction}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View style={styles.resendCountdownRow}>
            <Text style={styles.resendActionMuted}>
              {VERIFY_EMAIL_STRINGS.resendAction}
            </Text>
            <Text style={styles.resendTimerText}> {formattedCountdown}</Text>
          </View>
        )}
      </View>

      {/* 4. FOOTER SECONDARY LINKS */}
      <View style={styles.footerLinksRow}>
        <Text style={styles.footerText}>{VERIFY_EMAIL_STRINGS.orSeparator} </Text>
        <TouchableOpacity
          onPress={onChangeEmail}
          hitSlop={linkHitSlop}
          style={styles.inlineLinkTouch}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Change email address"
        >
          <Text style={styles.linkText}>{VERIFY_EMAIL_STRINGS.changeEmail}</Text>
        </TouchableOpacity>
        <Text style={styles.footerText}> {VERIFY_EMAIL_STRINGS.orSeparator} </Text>
        <TouchableOpacity
          onPress={onLogin}
          hitSlop={linkHitSlop}
          style={styles.inlineLinkTouch}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
        >
          <Text style={styles.linkText}>
            {VERIFY_EMAIL_STRINGS.backToLogin}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: VERIFY_EMAIL_COLORS.cardBg,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    width: "100%",
    shadowColor: VERIFY_EMAIL_COLORS.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: VERIFY_EMAIL_COLORS.borderLight,
  },
  submitButtonClip: {
    borderRadius: 9999,
    overflow: "hidden",
    width: "100%",
    marginTop: 6,
    marginBottom: 20,
    shadowColor: VERIFY_EMAIL_COLORS.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  submitButton: {
    backgroundColor: VERIFY_EMAIL_COLORS.navyDark,
    borderRadius: 9999,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  submitButtonIncomplete: {
    backgroundColor: VERIFY_EMAIL_COLORS.navyDark,
    opacity: 0.48,
  },
  pressedOpacity: {
    opacity: 0.88,
  },
  submitButtonText: {
    color: VERIFY_EMAIL_COLORS.cardBg,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  resendContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  resendText: {
    fontSize: 14,
    color: VERIFY_EMAIL_COLORS.navyLight,
    fontWeight: "400",
  },
  resendCountdownRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  resendActionActive: {
    fontSize: 14,
    color: VERIFY_EMAIL_COLORS.brandBlue,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  resendActionMuted: {
    fontSize: 14,
    color: VERIFY_EMAIL_COLORS.brandBlue,
    fontWeight: "600",
  },
  resendTimerText: {
    fontSize: 14,
    lineHeight: 20,
    color: VERIFY_EMAIL_COLORS.navyLight,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  inlineLinkTouch: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  resendSpinner: {
    marginLeft: 6,
  },
  footerLinksRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  footerText: {
    fontSize: 13,
    color: VERIFY_EMAIL_COLORS.textMuted,
    fontWeight: "400",
  },
  linkText: {
    fontSize: 13,
    color: VERIFY_EMAIL_COLORS.textMuted,
    fontWeight: "500",
    textDecorationLine: "underline",
  },
});
