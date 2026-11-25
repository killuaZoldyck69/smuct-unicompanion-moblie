import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";
import { ExamTabType } from "../types";
import { ExamTheme, fontFamily } from "../theme";
import { AcademicEmptyIllustration } from "./academic-illustration";

interface EmptyStateProps {
  selectedTab: ExamTabType;
  hasAnyExams: boolean;
  otherTabLabel?: ExamTabType;
  otherTabCount?: number;
  onSwitchTab?: () => void;
  onRefresh?: () => void;
  theme: ExamTheme;
}

export const ExamEmptyState = React.memo(function ExamEmptyState({
  selectedTab,
  hasAnyExams,
  otherTabLabel,
  otherTabCount = 0,
  onSwitchTab,
  onRefresh,
  theme,
}: EmptyStateProps) {
  let title = "No midterms scheduled";
  let desc = "There are currently no midterm exams published for your enrolled courses.";

  if (!hasAnyExams) {
    title = "All clear";
    desc = "No upcoming exams are scheduled for your courses.";
  } else if (selectedTab === "Finals") {
    title = "No finals scheduled";
    desc = "There are currently no final exams published for your enrolled courses.";
  }

  const showSwitchTabCta = Boolean(otherTabCount > 0 && otherTabLabel && onSwitchTab);
  const showRefreshCta = Boolean(!hasAnyExams && onRefresh);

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
      <AcademicEmptyIllustration theme={theme} />
      <Text style={[styles.title, { color: theme.textPrimary }]}>{title}</Text>
      <Text style={[styles.desc, { color: theme.textSecondary }]}>{desc}</Text>

      {showSwitchTabCta ? (
        <Pressable
          onPress={onSwitchTab}
          style={({ pressed }) => [
            styles.ctaBtn,
            { backgroundColor: theme.deepNavy },
            pressed && { opacity: 0.85 },
          ]}
          android_ripple={{ color: colors.whiteAlpha18, borderless: false }}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`View ${otherTabLabel} tab`}
        >
          <Text
            maxFontSizeMultiplier={1.25}
            style={[styles.ctaText, { color: theme.white }]}
          >
            View {otherTabLabel} ({otherTabCount})
          </Text>
        </Pressable>
      ) : showRefreshCta ? (
        <Pressable
          onPress={onRefresh}
          style={({ pressed }) => [
            styles.ctaBtn,
            {
              backgroundColor: theme.surfaceHighlight,
              borderColor: theme.cardBorder,
              borderWidth: 1,
            },
            pressed && { opacity: 0.8 },
          ]}
          android_ripple={{ color: colors.navyAlpha08, borderless: false }}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Refresh exam schedule"
        >
          <Text
            maxFontSizeMultiplier={1.25}
            style={[styles.ctaText, { color: theme.textPrimary }]}
          >
            Refresh Schedule
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: "center",
    marginTop: 4,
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
    paddingHorizontal: 10,
  },
  ctaBtn: {
    marginTop: 16,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  ctaText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
