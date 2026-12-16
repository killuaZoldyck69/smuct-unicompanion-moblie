import React, { useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { OtpInputGroup } from "@/screens/verify-email/components/otp-input-group";
import { PasswordCriteriaChips } from "@/features/auth/components/password-criteria-chips";
import {
  RESET_PASSWORD_COLORS,
  RESET_PASSWORD_STRINGS,
  OTP_LENGTH,
} from "../constants";
import { getPasswordCriteria } from "@/utils/password-validator";

interface Props {
  otp: string[];
  setOtpDigit: (index: number, digit: string) => void;
  setFullOtp: (code: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  confirmPassword: string;
  setConfirmPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  showConfirmPassword: boolean;
  setShowConfirmPassword: React.Dispatch<React.SetStateAction<boolean>>;
  isSubmitting: boolean;
  isResending: boolean;
  countdown: number;
  canResend: boolean;
  onSubmit: () => Promise<void>;
  onResend: () => Promise<void>;
  onLogin: () => void;
}

export function ResetPasswordCard({
  otp,
  setOtpDigit,
  setFullOtp,
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  isSubmitting,
  isResending,
  countdown,
  canResend,
  onSubmit,
  onResend,
  onLogin,
}: Props) {
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [isConfirmPasswordFocused, setIsConfirmPasswordFocused] = useState(false);
  const newPasswordInputRef = useRef<TextInput | null>(null);
  const confirmPasswordInputRef = useRef<TextInput | null>(null);

  const criteria = useMemo(() => getPasswordCriteria(newPassword), [newPassword]);
  const showCriteria = newPassword.length > 0 || isPasswordFocused;

  const isOtpComplete = otp.filter(Boolean).length === OTP_LENGTH;
  const isFormComplete =
    isOtpComplete && criteria.allValid && confirmPassword.length >= 8;
  const isCtaDisabled = !isFormComplete || isSubmitting;
  const linkHitSlop = { top: 12, bottom: 12, left: 12, right: 12 };

  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;
  const formattedCountdown = `${minutes < 10 ? `0${minutes}` : minutes}:${seconds < 10 ? `0${seconds}` : seconds}`;

  return (
    <View style={styles.card}>
      {/* 1. 6-DIGIT VERIFICATION CODE */}
      <Text style={styles.fieldLabel}>
        {RESET_PASSWORD_STRINGS.codeLabel}
      </Text>
      <OtpInputGroup
        otp={otp}
        setOtpDigit={setOtpDigit}
        setFullOtp={setFullOtp}
        disabled={isSubmitting}
        onCompleteSubmit={() => newPasswordInputRef.current?.focus()}
      />

      {/* 2. RESEND COUNTDOWN (Right Aligned under inputs) */}
      <View style={styles.resendRow}>
        <Text style={styles.resendPrefix}>
          {RESET_PASSWORD_STRINGS.resendPrefix}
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
                color={RESET_PASSWORD_COLORS.brandBlue}
                style={styles.resendSpinner}
              />
            ) : (
              <Text style={styles.resendActionActive}>
                {RESET_PASSWORD_STRINGS.resendAction}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <Text style={styles.resendTimerText}>
            Resend in {formattedCountdown}
          </Text>
        )}
      </View>

      {/* 3. NEW PASSWORD FIELD */}
      <Text style={styles.fieldLabel}>
        {RESET_PASSWORD_STRINGS.newPasswordLabel}
      </Text>
      <View
        style={[
          styles.inputContainer,
          showCriteria && styles.inputContainerWithCriteria,
          isPasswordFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="shield"
          size={18}
          color={
            isPasswordFocused
              ? RESET_PASSWORD_COLORS.navyDark
              : colors.slate500
          }
          style={styles.inputLeftIcon}
        />
        <TextInput
          ref={newPasswordInputRef}
          style={styles.textInput}
          placeholder={RESET_PASSWORD_STRINGS.newPasswordPlaceholder}
          placeholderTextColor={colors.auth.inputPlaceholder}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry={!showPassword}
          onFocus={() => setIsPasswordFocused(true)}
          onBlur={() => setIsPasswordFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="New Password"
        />
        <TouchableOpacity
          onPress={() => setShowPassword((prev) => !prev)}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          style={styles.eyeToggle}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
        >
          <Feather
            name={showPassword ? "eye" : "eye-off"}
            size={19}
            color={colors.slate500}
          />
        </TouchableOpacity>
      </View>

      {/* LIVE PASSWORD REQUIREMENT CHIPS */}
      {showCriteria ? <PasswordCriteriaChips password={newPassword} /> : null}

      {/* 4. CONFIRM PASSWORD FIELD */}
      <Text style={styles.fieldLabel}>
        {RESET_PASSWORD_STRINGS.confirmPasswordLabel}
      </Text>
      <View
        style={[
          styles.inputContainer,
          isConfirmPasswordFocused && styles.inputContainerFocused,
        ]}
      >
        <Feather
          name="check-circle"
          size={18}
          color={
            isConfirmPasswordFocused
              ? RESET_PASSWORD_COLORS.navyDark
              : colors.slate500
          }
          style={styles.inputLeftIcon}
        />
        <TextInput
          ref={confirmPasswordInputRef}
          style={styles.textInput}
          placeholder={RESET_PASSWORD_STRINGS.confirmPasswordPlaceholder}
          placeholderTextColor={colors.auth.inputPlaceholder}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry={!showConfirmPassword}
          onFocus={() => setIsConfirmPasswordFocused(true)}
          onBlur={() => setIsConfirmPasswordFocused(false)}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          editable={!isSubmitting}
          accessible={true}
          accessibilityLabel="Confirm New Password"
        />
        <TouchableOpacity
          onPress={() => setShowConfirmPassword((prev) => !prev)}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          style={styles.eyeToggle}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={
            showConfirmPassword ? "Hide password" : "Show password"
          }
        >
          <Feather
            name={showConfirmPassword ? "eye" : "eye-off"}
            size={19}
            color={colors.slate500}
          />
        </TouchableOpacity>
      </View>

      {/* 5. SET NEW PASSWORD BUTTON */}
      <View style={styles.submitButtonClip}>
        <Pressable
          onPress={onSubmit}
          disabled={isCtaDisabled}
          android_ripple={{ color: colors.whiteAlpha20 }}
          style={({ pressed }) => [
            styles.submitButton,
            !isFormComplete && styles.submitButtonIncomplete,
            isSubmitting && styles.submitButtonIncomplete,
            pressed && Platform.OS !== "android" && styles.pressedOpacity,
          ]}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Set new password"
          accessibilityState={{ disabled: isCtaDisabled, busy: isSubmitting }}
        >
          {isSubmitting ? (
            <ActivityIndicator color={RESET_PASSWORD_COLORS.cardBg} size="small" />
          ) : (
            <Text style={styles.submitButtonText}>
              {RESET_PASSWORD_STRINGS.ctaButtonText}
            </Text>
          )}
        </Pressable>
      </View>

      {/* 6. FOOTER BACK TO SIGN IN */}
      <View style={styles.footerRow}>
        <TouchableOpacity
          onPress={onLogin}
          hitSlop={linkHitSlop}
          style={styles.inlineLinkTouch}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
        >
          <Text style={styles.backToSignInText}>
            {RESET_PASSWORD_STRINGS.backToSignIn}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: RESET_PASSWORD_COLORS.cardBg,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    width: "100%",
    shadowColor: RESET_PASSWORD_COLORS.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: RESET_PASSWORD_COLORS.borderLight,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: RESET_PASSWORD_COLORS.navyMedium,
    marginBottom: 6,
    marginTop: 4,
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: -4,
    marginBottom: 14,
  },
  resendPrefix: {
    fontSize: 12.5,
    color: RESET_PASSWORD_COLORS.textSecondary,
    fontWeight: "400",
  },
  resendActionActive: {
    fontSize: 12.5,
    color: RESET_PASSWORD_COLORS.brandBlue,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  resendTimerText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: RESET_PASSWORD_COLORS.textSecondary,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  inlineLinkTouch: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  resendSpinner: {
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: RESET_PASSWORD_COLORS.inputBg,
    borderWidth: 1.5,
    borderColor: RESET_PASSWORD_COLORS.borderLight,
    borderRadius: 16,
    height: 54,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  inputContainerFocused: {
    borderColor: RESET_PASSWORD_COLORS.navyDark,
    backgroundColor: RESET_PASSWORD_COLORS.cardBg,
    shadowColor: RESET_PASSWORD_COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  inputLeftIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: RESET_PASSWORD_COLORS.navyDark,
    fontWeight: "500",
    height: "100%",
  },
  eyeToggle: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -8,
  },
  inputContainerWithCriteria: {
    marginBottom: 8,
  },
  submitButtonClip: {
    borderRadius: 9999,
    overflow: "hidden",
    width: "100%",
    marginTop: 8,
    marginBottom: 16,
    shadowColor: RESET_PASSWORD_COLORS.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  submitButton: {
    backgroundColor: RESET_PASSWORD_COLORS.navyDark,
    borderRadius: 9999,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  submitButtonIncomplete: {
    backgroundColor: RESET_PASSWORD_COLORS.navyDark,
    opacity: 0.48,
  },
  pressedOpacity: {
    opacity: 0.88,
  },
  submitButtonText: {
    color: RESET_PASSWORD_COLORS.cardBg,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  footerRow: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 4,
  },
  backToSignInText: {
    fontSize: 14,
    color: RESET_PASSWORD_COLORS.brandBlue,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
