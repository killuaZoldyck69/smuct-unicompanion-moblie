import { useState, useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import { authClient } from "@/services/auth-client";
import { validatePassword } from "@/utils/password-validator";
import {
  getErrorMessage,
  readRouteParam,
} from "@/features/auth/auth-helpers";
import { useOtpCodeFlow } from "@/features/auth/hooks/use-otp-code-flow";
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from "../constants";
import { ResetPasswordState } from "../types";

export function useResetPasswordForm(): ResetPasswordState {
  const router = useRouter();
  const { isOnline } = useNetworkStatus();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = readRouteParam(params.email);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const sendOtp = useCallback(
    (targetEmail: string) =>
      authClient.emailOtp.requestPasswordReset({ email: targetEmail }),
    [],
  );

  const {
    otp,
    setOtpDigit,
    setFullOtp,
    clearOtp,
    countdown,
    canResend,
    isResending,
    resendAttempts,
    handleResend,
  } = useOtpCodeFlow({
    email,
    otpLength: OTP_LENGTH,
    cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    isOnline,
    sendOtp,
    messages: {
      missingEmail: "No email found to resend code.",
      limitReached:
        "You have requested 3 codes. Please wait 15 minutes before trying again.",
      resendSuccess:
        "A fresh 6-digit password reset code has been sent to your email.",
      resendFailureFallback: "Failed to resend reset code.",
    },
  });

  const handleResetPassword = useCallback(async () => {
    if (submittingRef.current) return;
    Keyboard.dismiss();

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2:
          "Please connect to the internet before resetting your password.",
      });
      return;
    }

    const code = otp.join("").trim();

    if (!email) {
      Toast.show({
        type: "error",
        text1: "Missing Email",
        text2:
          "Unable to find your email. Please request a new password reset.",
      });
      return;
    }

    if (code.length < OTP_LENGTH) {
      Toast.show({
        type: "error",
        text1: "Incomplete Code",
        text2: `Please enter the complete ${OTP_LENGTH}-digit code sent to your email.`,
      });
      return;
    }

    if (!newPassword || !confirmPassword) {
      Toast.show({
        type: "error",
        text1: "Missing Fields",
        text2: "Please fill in all password fields.",
      });
      return;
    }

    const validation = validatePassword(newPassword);
    if (!validation.isValid) {
      Toast.show({
        type: "error",
        text1: "Password Requirement",
        text2:
          validation.error ||
          "Password must be at least 8 characters long with uppercase, lowercase, number, and special character.",
        visibilityTime: 4000,
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      Toast.show({
        type: "error",
        text1: "Passwords Do Not Match",
        text2: "Please ensure both password fields match exactly.",
      });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const { error } = await authClient.emailOtp.resetPassword({
        email,
        otp: code,
        password: newPassword,
      });

      if (error) {
        throw new Error(
          error.message || "Failed to reset password. Please check your code.",
        );
      }

      Toast.show({
        type: "success",
        text1: "Password Reset Successfully! 🚀",
        text2: "Your new password is set. Please sign in to continue.",
        visibilityTime: 4000,
      });

      router.replace({
        pathname: "/(auth)/login",
        params: { email },
      });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Reset Failed",
        text2: getErrorMessage(
          err,
          "Could not reset password. The code may be invalid or expired.",
        ),
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [email, isOnline, otp, newPassword, confirmPassword, router]);

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: "/(auth)/login",
        params: email ? { email } : undefined,
      });
    }
  }, [router, email]);

  const handleLogin = useCallback(() => {
    Keyboard.dismiss();
    router.replace({
      pathname: "/(auth)/login",
      params: email ? { email } : undefined,
    });
  }, [router, email]);

  return {
    email,
    otp,
    setOtpDigit,
    setFullOtp,
    clearOtp,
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
    resendAttempts,
    handleResetPassword,
    handleResend,
    handleBack,
    handleLogin,
  };
}
