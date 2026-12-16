import { useState, useEffect, useCallback, useRef } from "react";
import { Keyboard } from "react-native";
import Toast from "react-native-toast-message";
import { getErrorMessage } from "../auth-helpers";

const DEFAULT_MAX_RESEND_ATTEMPTS = 3;

export interface UseOtpCodeFlowOptions {
  email: string;
  otpLength: number;
  cooldownSeconds: number;
  isOnline: boolean;
  maxResendAttempts?: number;
  sendOtp: (
    email: string,
  ) => Promise<{ error: { message?: string } | null }>;
  messages: {
    missingEmail: string;
    limitReached: string;
    resendSuccess: string;
    resendFailureFallback: string;
  };
}

export interface OtpCodeFlowState {
  otp: string[];
  setOtpDigit: (index: number, digit: string) => void;
  setFullOtp: (code: string) => void;
  clearOtp: () => void;
  countdown: number;
  canResend: boolean;
  isResending: boolean;
  resendAttempts: number;
  handleResend: () => Promise<void>;
}

export function useOtpCodeFlow({
  email,
  otpLength,
  cooldownSeconds,
  isOnline,
  maxResendAttempts = DEFAULT_MAX_RESEND_ATTEMPTS,
  sendOtp,
  messages,
}: UseOtpCodeFlowOptions): OtpCodeFlowState {
  const [otp, setOtp] = useState<string[]>(() => Array(otpLength).fill(""));
  const [countdown, setCountdown] = useState(cooldownSeconds);
  const [isResending, setIsResending] = useState(false);
  const [resendAttempts, setResendAttempts] = useState(0);
  const resendingRef = useRef(false);

  const isCountingDown = countdown > 0;
  useEffect(() => {
    if (!isCountingDown) return;

    const timerId = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => {
      clearInterval(timerId);
    };
  }, [isCountingDown]);

  const setOtpDigit = useCallback((index: number, digit: string) => {
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
  }, []);

  const setFullOtp = useCallback(
    (code: string) => {
      const chars = code.split("").slice(0, otpLength);
      while (chars.length < otpLength) chars.push("");
      setOtp(chars);
    },
    [otpLength],
  );

  const clearOtp = useCallback(() => {
    setOtp(Array(otpLength).fill(""));
  }, [otpLength]);

  const handleResend = useCallback(async () => {
    if (resendingRef.current) return;
    Keyboard.dismiss();

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before requesting a new code.",
      });
      return;
    }

    if (!email) {
      Toast.show({
        type: "error",
        text1: "Missing Email",
        text2: messages.missingEmail,
      });
      return;
    }

    if (resendAttempts >= maxResendAttempts) {
      Toast.show({
        type: "error",
        text1: "Limit Reached",
        text2: messages.limitReached,
        visibilityTime: 5000,
      });
      return;
    }

    resendingRef.current = true;
    setIsResending(true);
    try {
      const { error } = await sendOtp(email);
      if (error) {
        throw new Error(error.message || messages.resendFailureFallback);
      }

      setResendAttempts((prev) => prev + 1);
      setCountdown(cooldownSeconds);
      clearOtp();

      Toast.show({
        type: "success",
        text1: "Code Sent!",
        text2: messages.resendSuccess,
        visibilityTime: 4000,
      });
    } catch (err: unknown) {
      Toast.show({
        type: "error",
        text1: "Resend Failed",
        text2: getErrorMessage(err, messages.resendFailureFallback),
      });
    } finally {
      resendingRef.current = false;
      setIsResending(false);
    }
  }, [
    clearOtp,
    cooldownSeconds,
    email,
    isOnline,
    maxResendAttempts,
    messages.limitReached,
    messages.missingEmail,
    messages.resendFailureFallback,
    messages.resendSuccess,
    resendAttempts,
    sendOtp,
  ]);

  return {
    otp,
    setOtpDigit,
    setFullOtp,
    clearOtp,
    countdown,
    canResend: countdown <= 0,
    isResending,
    resendAttempts,
    handleResend,
  };
}
