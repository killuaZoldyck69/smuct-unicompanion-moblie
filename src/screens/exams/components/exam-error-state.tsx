import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { ExamTheme, fontFamily } from "../theme";

interface ErrorStateProps {
  onRetry: () => void;
  theme: ExamTheme;
}

export const ExamErrorState = React.memo(function ExamErrorState({
  onRetry,
  theme,
}: ErrorStateProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.cardBorder,
          borderRadius: theme.cardRadius,
          ...theme.shadow,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.dangerBg }]}>
        <Feather
          name="alert-circle"
          size={30}
          color={theme.dangerText}
          importantForAccessibility="no"
        />
      </View>
      <Text style={[styles.title, { color: theme.textPrimary }]}>
        Unable to load exam schedule
      </Text>
      <Text style={[styles.desc, { color: theme.textSecondary }]}>
        Please check your network connection and try again.
      </Text>
      <Pressable
        style={({ pressed }) => [
          styles.retryBtn,
          { backgroundColor: theme.deepNavy },
          pressed && { opacity: 0.85 },
        ]}
        android_ripple={{ color: colors.whiteAlpha18, borderless: false }}
        onPress={onRetry}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Retry loading exam routines"
      >
        <Feather
          name="refresh-cw"
          size={15}
          color={theme.white}
          style={styles.retryIcon}
          importantForAccessibility="no"
        />
        <Text
          maxFontSizeMultiplier={1.25}
          style={[styles.retryBtnText, { color: theme.white }]}
        >
          Retry
        </Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: "center",
    marginTop: 8,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    minWidth: 120,
    paddingHorizontal: 22,
    borderRadius: 9999,
    overflow: "hidden",
  },
  retryIcon: {
    marginRight: 8,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13.5,
    lineHeight: 17,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
