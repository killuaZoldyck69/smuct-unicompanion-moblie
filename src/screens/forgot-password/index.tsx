import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import { AuthKeyboardScrollView } from "../../components/ui";
import {
  FORGOT_PASSWORD_COLORS,
  FORGOT_PASSWORD_STRINGS,
} from "./constants";
import { useForgotPasswordForm } from "./hooks/use-forgot-password-form";
import { ForgotPasswordBackgroundDecorations } from "./components/forgot-password-background-decorations";
import {
  ForgotPasswordHeroIllustration,
  ILLUSTRATION_HEIGHT,
} from "./components/forgot-password-hero-illustration";
import { ForgotPasswordCard } from "./components/forgot-password-card";

export function ForgotPassword() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    email,
    setEmail,
    isSubmitting,
    handleBack,
    handleRequestReset,
  } = useForgotPasswordForm();

  const linkHitSlop = { top: 12, bottom: 12, left: 12, right: 12 };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* 1. BACKGROUND DECORATIONS (Pastel wave corners & sprout motif) */}
      <ForgotPasswordBackgroundDecorations />

      {/* 2. TOP BACK BUTTON (Fixed with safe area padding) */}
      <Pressable
        onPress={handleBack}
        android_ripple={{ color: colors.navyAlpha08, borderless: true, radius: 24 }}
        style={({ pressed }) => [
          styles.backButton,
          {
            top: insets.top + (Platform.OS === "ios" ? 6 : 12),
          },
          pressed && Platform.OS !== "android" && styles.pressedOpacity,
        ]}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Feather
          name="arrow-left"
          size={24}
          color={FORGOT_PASSWORD_COLORS.titleText}
        />
      </Pressable>

      {/* 3. ADAPTIVE KEYBOARD-AWARE SCROLLABLE CONTENT */}
      <AuthKeyboardScrollView
        collapsibleHero={<ForgotPasswordHeroIllustration />}
        initialHeroHeight={ILLUSTRATION_HEIGHT}
        expandedTopPadding={insets.top + (Platform.OS === "ios" ? 14 : 20)}
        collapsedTopPadding={insets.top + 52}
        contentContainerStyle={styles.formScrollContent}
      >
        {/* Header Title & Subtitle */}
        <View style={styles.typographyContainer}>
          <Text style={styles.title} accessibilityRole="header">
            {FORGOT_PASSWORD_STRINGS.TITLE}
          </Text>
          <Text style={styles.subtitle}>
            {FORGOT_PASSWORD_STRINGS.SUBTITLE}
          </Text>
        </View>

        {/* Elevated Forgot Password Card */}
        <View style={styles.cardWrapper}>
          <ForgotPasswordCard
            email={email}
            setEmail={setEmail}
            isSubmitting={isSubmitting}
            onSubmit={handleRequestReset}
          />
        </View>

        {/* Remember Password / Sign In Link */}
        <View style={styles.signInRow}>
          <Text style={styles.footerText}>
            {FORGOT_PASSWORD_STRINGS.REMEMBER_PASSWORD}
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/(auth)/login")}
            hitSlop={linkHitSlop}
            style={styles.inlineLinkTouch}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign in to your account"
          >
            <Text style={styles.signInLink}>
              {FORGOT_PASSWORD_STRINGS.SIGN_IN}
            </Text>
          </TouchableOpacity>
        </View>
      </AuthKeyboardScrollView>
    </View>
  );
}

export default ForgotPassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FORGOT_PASSWORD_COLORS.background,
  },
  backButton: {
    position: "absolute",
    left: 14,
    zIndex: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  pressedOpacity: {
    opacity: 0.7,
  },
  formScrollContent: {
    paddingHorizontal: 22,
  },
  typographyContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: FORGOT_PASSWORD_COLORS.titleText,
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500",
    color: FORGOT_PASSWORD_COLORS.subtitleText,
    lineHeight: 22,
    textAlign: "center",
    paddingHorizontal: 12,
  },
  cardWrapper: {
    width: "100%",
    marginBottom: 18,
  },
  signInRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    paddingBottom: 8,
  },
  footerText: {
    fontSize: 14.5,
    fontWeight: "500",
    color: FORGOT_PASSWORD_COLORS.subtitleText,
  },
  inlineLinkTouch: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  signInLink: {
    fontSize: 14.5,
    fontWeight: "700",
    color: FORGOT_PASSWORD_COLORS.accentBlue,
  },
});
