import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { isAssessmentCountdownDueSoon } from "@/features/hubs/hub-core-logic";
import { fontFamily } from "../constants";
import { CourseVisualTheme } from "../theme/course-theme-types";

const COURSEWORK_ICONS = {
  assignment: require("@/assets/icons/assignment.png"),
  quiz: require("@/assets/icons/quiz.png"),
  presentation: require("@/assets/icons/presentation.png"),
} as const;

interface CourseStatusPillProps {
  upcomingAssessment?: {
    id?: string;
    title: string;
    type?: string;
    deadline?: string | Date;
  } | null;
  timeLeft?: string;
  theme: CourseVisualTheme;
}

export const CourseStatusPill = React.memo(function CourseStatusPill({
  upcomingAssessment,
  timeLeft,
  theme,
}: CourseStatusPillProps) {
  if (upcomingAssessment) {
    const isDueSoon = isAssessmentCountdownDueSoon(timeLeft);

    const typeStr = (upcomingAssessment.type || "").toUpperCase();
    const isQuiz = typeStr.includes("QUIZ") || typeStr.includes("CT");
    const isPresentation = typeStr.includes("PRESENTATION");

    const courseworkAsset = isQuiz
      ? COURSEWORK_ICONS.quiz
      : isPresentation
        ? COURSEWORK_ICONS.presentation
        : COURSEWORK_ICONS.assignment;

    const squircleBg = isDueSoon
      ? colors.semantic.red.softBorder
      : isQuiz
        ? colors.semantic.blue.tint
        : isPresentation
          ? colors.semantic.emerald.tint
          : colors.semantic.sky.soft;

    return (
      <View
        style={[
          styles.taskContainer,
          isDueSoon ? styles.taskDueSoonBorder : styles.taskNormalBorder,
        ]}
        accessible={true}
        accessibilityRole="text"
        accessibilityLabel={`Upcoming task: ${upcomingAssessment.title}${timeLeft ? `, ${timeLeft}` : ""}`}
      >
        {/* Coursework Squircle Icon Box */}
        <View
          style={[
            styles.taskIconBox,
            { backgroundColor: squircleBg },
          ]}
        >
          <Image
            source={courseworkAsset}
            style={styles.courseworkIconImage}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        </View>

        {/* Task Title */}
        <Text style={styles.taskTitle} numberOfLines={1}>
          {upcomingAssessment.title}
        </Text>

        {/* Right Section: Countdown Pill */}
        {timeLeft ? (
          <View
            style={[
              styles.timeBadge,
              {
                backgroundColor: isDueSoon
                  ? colors.semantic.red.accent
                  : colors.semantic.blue.accent,
              },
            ]}
          >
            <Feather
              name="clock"
              size={12}
              color={colors.white}
              importantForAccessibility="no"
            />
            <Text maxFontSizeMultiplier={1.2} style={styles.timeBadgeText}>
              {timeLeft}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  // All caught up state matching the pill design
  return (
    <View
      style={[
        styles.caughtUpContainer,
        { backgroundColor: theme.caughtUpBg || colors.semantic.blue.soft },
      ]}
      accessible={true}
      accessibilityRole="text"
      accessibilityLabel="All caught up, no pending tasks"
    >
      <Feather
        name="check-circle"
        size={14}
        color={theme.caughtUpText || colors.semantic.sky.accent}
        importantForAccessibility="no"
      />
      <Text
        maxFontSizeMultiplier={1.2}
        style={[
          styles.caughtUpText,
          { color: theme.caughtUpText || colors.semantic.sky.accent },
        ]}
      >
        All caught up
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  // Active Assessment Status Card
  taskContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingVertical: 6.5,
    paddingHorizontal: 10,
    borderWidth: 1,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  taskNormalBorder: {
    borderColor: colors.navyAlpha05,
  },
  taskDueSoonBorder: {
    borderColor: colors.semantic.red.alpha25,
  },
  taskIconBox: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
  },
  courseworkIconImage: {
    width: 20,
    height: 20,
  },
  taskTitle: {
    flex: 1,
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.navyInk,
    marginRight: 8,
  },
  timeBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 16,
    gap: 4,
  },
  timeBadgeText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },

  // "All Caught Up" Pill
  caughtUpContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 6.5,
    paddingHorizontal: 11,
    gap: 6,
    alignSelf: "flex-start",
  },
  caughtUpText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
  },
});
