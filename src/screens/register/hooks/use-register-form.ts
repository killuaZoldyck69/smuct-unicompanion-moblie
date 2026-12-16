import { useState, useRef, useEffect, useCallback } from "react";
import { TextInput, Keyboard } from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import Toast from "react-native-toast-message";

import { useNetworkStatus } from "@/hooks/use-network-status";
import { authClient } from "@/services/auth-client";
import { validatePassword } from "@/utils/password-validator";
import {
  EMAIL_REGEX,
  getErrorMessage,
  readRouteParam,
} from "@/features/auth/auth-helpers";
import { RegisterFormState } from "../types";

export function useRegisterForm(): RegisterFormState {
  const router = useRouter();
  const { isOnline } = useNetworkStatus();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = readRouteParam(params.email);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const emailInputRef = useRef<TextInput | null>(null);
  const passwordInputRef = useRef<TextInput | null>(null);
  const confirmPasswordInputRef = useRef<TextInput | null>(null);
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

  const handleRegister = useCallback(async () => {
    if (submittingRef.current) return;
    Keyboard.dismiss();

    if (!isOnline) {
      Toast.show({
        type: "error",
        text1: "No Internet Connection",
        text2: "Please connect to the internet before creating an account.",
      });
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      Toast.show({
        type: "error",
        text1: "Missing Fields",
        text2: "Please fill in all registration fields.",
      });
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      Toast.show({
        type: "error",
        text1: "Invalid Email",
        text2: "Please enter a valid university email address.",
      });
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      Toast.show({
        type: "error",
        text1: "Password Requirement",
        text2: passwordValidation.error,
        visibilityTime: 4000,
      });
      return;
    }

    if (password !== confirmPassword) {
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
      const { error } = await authClient.signUp.email({
        email: trimmedEmail,
        password,
        name: trimmedName,
      });

      if (error) {
        throw new Error(error.message || "Registration failed.");
      }

      Keyboard.dismiss();
      Toast.show({
        type: "success",
        text1: "Account Created!",
        text2: "We've sent a 6-digit verification code to your email.",
        visibilityTime: 4000,
      });

      router.replace({
        pathname: "/(auth)/verify-email",
        params: { email: trimmedEmail },
      });
    } catch (error: unknown) {
      const rawMessage = getErrorMessage(error, "An unexpected error occurred.");
      const lower = rawMessage.toLowerCase();

      const isDuplicate =
        lower.includes("already exists") ||
        lower.includes("user_already_exists") ||
        lower.includes("already registered");

      Toast.show({
        type: "error",
        text1: isDuplicate ? "Account Already Exists" : "Registration Failed",
        text2: isDuplicate
          ? "An account with this email address already exists. Please log in instead."
          : rawMessage,
        visibilityTime: 4000,
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [fullName, email, isOnline, password, confirmPassword, router]);

  return {
    fullName,
    setFullName,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    isSubmitting,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    emailInputRef,
    passwordInputRef,
    confirmPasswordInputRef,
    handleRegister,
  };
}
