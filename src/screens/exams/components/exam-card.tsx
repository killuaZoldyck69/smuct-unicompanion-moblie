import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ExamItem, ExamTimingStatus } from "../types";
import { ExamTheme, fontFamily } from "../theme";
import { ExamStatusBadge } from "./exam-status-badge";

interface ExamCardProps {
  exam: ExamItem;
  status: ExamTimingStatus;
  theme: ExamTheme;
}

export const ExamCard = React.memo(function ExamCard({
  exam,
  status,
  theme,
}: ExamCardProps) {
  const isCompleted = status === "completed";
  const isFinal = exam.type.toLowerCase().includes("fin");

  let accentBarColor: string = isFinal ? theme.lavender : theme.softBlue;
  if (isCompleted) {
    accentBarColor = theme.completedText;
  }

  const cardLabel = `${exam.courseName}${
    exam.courseCode ? `, ${exam.courseCode}` : ""
  }, ${exam.formattedDateHeader}, ${
    exam.hasTime ? `${exam.startTime} to ${exam.endTime}` : "Time TBA"
  }, ${exam.room}, status ${status}`;

  return (
    <View
      accessible
      accessibilityLabel={cardLabel}
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.cardBorder,
          borderRadius: theme.cardRadius,
          opacity: isCompleted ? 0.72 : 1,
          ...theme.shadow,
        },
      ]}
    >
      <View
        style={[
          styles.leftAccentBar,
          { backgroundColor: accentBarColor },
        ]}
      />

      <View style={styles.cardContent}>
        <View style={styles.row1}>
          <View style={styles.dateGroup}>
            <Feather
              name="calendar"
              size={12}
              color={theme.textSecondary}
              style={styles.iconGap}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[styles.dateText, { color: theme.textSecondary }]}
            >
              {exam.formattedDateHeader}
            </Text>
          </View>
        </View>

        <View style={styles.row2}>
          <View style={styles.timeGroup}>
            <Feather
              name="clock"
              size={13}
              color={isCompleted ? theme.completedText : theme.textPrimary}
              style={styles.iconGap}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              maxFontSizeMultiplier={1.25}
              style={[
                styles.timeText,
                { color: isCompleted ? theme.textSecondary : theme.textPrimary },
              ]}
            >
              {exam.hasTime ? `${exam.startTime} – ${exam.endTime}` : "Time TBA"}
            </Text>
          </View>

          <ExamStatusBadge status={status} theme={theme} isFinal={isFinal} />
        </View>

        {exam.courseCode || exam.room ? (
          <View style={styles.tagsRow}>
            {exam.courseCode ? (
              <View
                style={[
                  styles.codePill,
                  {
                    backgroundColor: isCompleted
                      ? theme.completedBg
                      : theme.softBlueBg,
                    borderColor: isCompleted
                      ? "transparent"
                      : theme.softBlueBorder,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={[
                    styles.codeText,
                    {
                      color: isCompleted
                        ? theme.completedText
                        : theme.softBlueText,
                    },
                  ]}
                >
                  {exam.courseCode}
                </Text>
              </View>
            ) : null}

            {exam.room ? (
              <View
                style={[
                  styles.roomPill,
                  {
                    backgroundColor: isCompleted
                      ? theme.completedBg
                      : theme.surfaceMuted,
                    borderColor: isCompleted
                      ? "transparent"
                      : theme.cardBorder,
                  },
                ]}
              >
                <Feather
                  name="map-pin"
                  size={10.5}
                  color={isCompleted ? theme.completedText : theme.textSecondary}
                  style={styles.roomIconGap}
                  importantForAccessibility="no"
                />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  maxFontSizeMultiplier={1.2}
                  style={[
                    styles.roomText,
                    {
                      color: isCompleted
                        ? theme.completedText
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {exam.room}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <Text
          style={[
            styles.courseTitle,
            { color: isCompleted ? theme.textSecondary : theme.textPrimary },
          ]}
          numberOfLines={2}
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.25}
        >
          {exam.courseName}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    marginBottom: 12,
  },
  leftAccentBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3.5,
  },
  cardContent: {
    paddingLeft: 16,
    paddingRight: 14,
    paddingTop: 12,
    paddingBottom: 13,
  },
  row1: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  dateGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  iconGap: {
    marginRight: 6,
  },
  roomIconGap: {
    marginRight: 4,
  },
  dateText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    letterSpacing: 0.4,
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  row2: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  timeGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    minWidth: 0,
  },
  timeText: {
    flexShrink: 1,
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    letterSpacing: -0.2,
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  tagsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  codePill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    flexShrink: 0,
  },
  codeText: {
    fontFamily,
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: "800",
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  roomPill: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  roomText: {
    flexShrink: 1,
    fontFamily,
    fontSize: 10.5,
    lineHeight: 13,
    fontWeight: "700",
    letterSpacing: 0.1,
    includeFontPadding: false,
  },
  courseTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 21,
    letterSpacing: -0.3,
  },
});
