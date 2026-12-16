import { useState, useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";
import { useQueryClient } from "@tanstack/react-query";

import { useNetworkStatus } from "@/hooks/use-network-status";
import { authClient, type AuthSessionPayload } from "@/services/auth-client";
import { persistAuthSession } from "@/services/session-storage";
import {
  getErrorMessage,
  normalizeUserRole,
  readRouteParam,
} from "@/features/auth/auth-helpers";
import { useOtpCodeFlow } from "@/features/auth/hooks/use-otp-code-flow";
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from "../constants";
import { VerifyEmailState } from "../types";

export function useVerifyEmailForm(): VerifyEmailState {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = readRouteParam(params.email);

  const [isVerifying, setIsVerifying] = useState(false);
  const verifyingRef = useRef(false);

  const sendOtp = useCallback(
    (targetEmail: string) =>
      authClient.emailOtp.sendVerificationOtp({
        email: targetEmail,
        type: "email-verification",
      }),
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
    handleResend,
  } = useOtpCodeFlow({
    email,
    otpLength: OTP_LENGTH,
    cooldownSeconds: RESEND_COOLDOWN_SECONDS,
    isOnline,
    sendOtp,
    messages: {
      missingEmail: "No email provided to resend code.",
      limitReached:
        "You have reached the maximum of 3 code requests. Please wait 15 minutes before trying again.",
      resendSuccess: "A fresh 6-digit code has been delivered to your email.",
      resendFailureFallback: "Failed to resend verification code.",
    },
  });

  const handleVerify = useCallback(async () => {
    if (verifyingRef.current) return;
    Keyboard.dismiss();

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before verifying your code.",
      });
      return;
    }

    const code = otp.join("").trim();

    if (code.length < OTP_LENGTH) {
      Toast.show({
        type: "error",
        text1: "Incomplete Code",
        text2: `Please enter the complete ${OTP_LENGTH}-digit verification code.`,
      });
      return;
    }

    if (!email) {
      Toast.show({
        type: "error",
        text1: "Missing Email",
        text2:
          "Unable to find your email address. Please return to registration.",
      });
      return;
    }

    verifyingRef.current = true;
    setIsVerifying(true);
    try {
      const { data, error } = await authClient.emailOtp.verifyEmail({
        email,
        otp: code,
      });

      if (error) {
        throw new Error(
          error.message || "Invalid or expired verification code.",
        );
      }

      const payload = (data ?? null) as AuthSessionPayload | null;
      const sessionToken = payload?.token || payload?.session?.token;
      const verifiedUser = payload?.user ?? undefined;
      const verifiedRole = normalizeUserRole(verifiedUser?.role);
      const isStaff = verifiedRole === "TEACHER" || verifiedRole === "ADMIN";

      await persistAuthSession({
        token: sessionToken ? String(sessionToken) : undefined,
        user: verifiedUser,
        session: payload?.session ?? undefined,
        onboarded: isStaff,
      });

      await queryClient.invalidateQueries({ queryKey: ["currentUser"] });

      Toast.show({
        type: "success",
        text1: "Email Verified!",
        text2: isStaff
          ? "Your account is active. Welcome to SMUCT UniCompanion."
          : "Your account is active. Complete your profile to get started.",
        visibilityTime: 4000,
      });

      router.replace(isStaff ? "/(tabs)" : "/(auth)/onboard");
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Verification Failed",
        text2: getErrorMessage(
          err,
          "Incorrect or expired verification code. Please check and try again.",
        ),
      });
    } finally {
      verifyingRef.current = false;
      setIsVerifying(false);
    }
  }, [otp, email, isOnline, queryClient, router]);

  const handleChangeEmail = useCallback(() => {
    Keyboard.dismiss();
    router.replace({
      pathname: "/(auth)/register",
      params: email ? { email } : undefined,
    });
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
    isVerifying,
    isResending,
    countdown,
    canResend,
    handleVerify,
    handleResend,
    handleChangeEmail,
    handleLogin,
  };
}
