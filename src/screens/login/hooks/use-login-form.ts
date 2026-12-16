import { useState, useRef, useEffect, useCallback } from "react";
import { TextInput, Keyboard } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";
import { useQueryClient } from "@tanstack/react-query";

import { useNetworkStatus } from "@/hooks/use-network-status";
import { authClient, type AuthSessionPayload } from "@/services/auth-client";
import { getStudentProfile } from "@/services/student-service";
import {
  clearStoredAuthSession,
  persistAuthSession,
  setStoredOnboardingState,
} from "@/services/session-storage";
import { classifyLoginProfileCheckError } from "@/features/auth/auth-routing-logic";
import {
  getErrorMessage,
  normalizeUserRole,
  readRouteParam,
} from "@/features/auth/auth-helpers";
import { LoginFormState } from "../types";

export function useLoginForm(): LoginFormState {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isOnline } = useNetworkStatus();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = readRouteParam(params.email);

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordInputRef = useRef<TextInput | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail((prev) => prev || initialEmail);
    }
  }, [initialEmail]);

  useEffect(() => {
    return () => {
      Keyboard.dismiss();
    };
  }, []);

  const handleLogin = useCallback(async () => {
    if (submittingRef.current) return;
    Keyboard.dismiss();

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before signing in.",
      });
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Toast.show({
        type: "error",
        text1: "Missing fields",
        text2: "Please enter both your email and password.",
      });
      return;
    }

    submittingRef.current = true;
    try {
      setIsSubmitting(true);
      const { data, error } = await authClient.signIn.email({
        email: trimmedEmail,
        password,
      });

      if (error) {
        throw new Error(error.message || "Invalid credentials.");
      }

      const payload = (data ?? null) as AuthSessionPayload | null;
      const rawToken = payload?.token || payload?.session?.token;

      if (rawToken) {
        await persistAuthSession({ token: String(rawToken) });
      }

      const signInUser = payload?.user ?? null;
      const signInSession = payload?.session ?? null;
      // Avoid extra network round-trip when signIn already returned both user and session.
      const sessionRes =
        signInUser && signInSession ? null : await authClient.getSession();
      const sessionPayload = (sessionRes?.data ?? null) as
        | AuthSessionPayload
        | null;
      const rawUser = sessionPayload?.user ?? signInUser ?? undefined;
      const rawSession = sessionPayload?.session ?? signInSession ?? undefined;
      const sessionToken = rawSession?.token || rawToken;

      const userRole = normalizeUserRole(rawUser?.role);

      if (rawUser) {
        queryClient.setQueryData(["currentUser"], {
          user: rawUser,
          session: rawSession,
        });

        await persistAuthSession({
          token: sessionToken ? String(sessionToken) : undefined,
          user: rawUser,
          session: rawSession,
          ...(userRole === "TEACHER" || userRole === "ADMIN"
            ? { onboarded: true }
            : {}),
        });
      }

      if (userRole === "TEACHER" || userRole === "ADMIN") {
        Keyboard.dismiss();
        Toast.show({ type: "success", text1: "Welcome back!" });
        router.replace("/(tabs)");
        return;
      }

      try {
        const studentProfileRes = await getStudentProfile();
        const hasStudentProfile = Boolean(studentProfileRes);
        Keyboard.dismiss();

        if (hasStudentProfile) {
          await setStoredOnboardingState(true);
          Toast.show({ type: "success", text1: "Welcome back!" });
          router.replace("/(tabs)");
        } else {
          await setStoredOnboardingState(false);
          router.replace("/(auth)/onboard");
        }
      } catch (profileError: unknown) {
        const decision = classifyLoginProfileCheckError(profileError);
        if (decision.action === "route_to_onboard") {
          await setStoredOnboardingState(false);
          Keyboard.dismiss();
          router.replace("/(auth)/onboard");
          return;
        }

        if (decision.shouldClearSession) {
          await clearStoredAuthSession();
          queryClient.setQueryData(["currentUser"], null);
        }

        Toast.show({
          type: "error",
          text1: decision.title,
          text2: decision.message,
        });
      }
    } catch (error: unknown) {
      const rawMessage = getErrorMessage(error, "An unexpected error occurred.");
      const lower = rawMessage.toLowerCase();

      if (
        lower.includes("not verified") ||
        lower.includes("email_not_verified") ||
        lower.includes("verify your email")
      ) {
        // Dispatch a fresh OTP so unverified sign-ins don't land on a cooldown with an unknown code.
        const otpRes = await authClient.emailOtp
          .sendVerificationOtp({
            email: trimmedEmail,
            type: "email-verification",
          })
          .catch((err: unknown) => ({
            data: null,
            error: {
              message: getErrorMessage(err, ""),
            },
          }));

        Toast.show({
          type: "info",
          text1: "Email Not Verified",
          text2: otpRes?.error
            ? otpRes.error.message ||
              "Please enter your existing verification code or wait before requesting a new one."
            : "We sent a 6-digit verification code to your email. Please enter it to activate your account.",
          visibilityTime: 4000,
        });
        router.push({
          pathname: "/(auth)/verify-email",
          params: { email: trimmedEmail },
        });
        return;
      }

      Toast.show({
        type: "error",
        text1: "Login Failed",
        text2: rawMessage,
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [email, isOnline, password, queryClient, router]);

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    isSubmitting,
    passwordInputRef,
    handleLogin,
  };
}
