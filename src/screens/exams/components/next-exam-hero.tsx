import React from "react";
import { View, Text, StyleSheet, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ExamItem, HeroTimingStatus, ExamCountdownInfo } from "../types";
import { ExamTheme, fontFamily } from "../theme";
import {
  HeroAcademicIllustration,
  AcademicEmptyIllustration,
} from "./academic-illustration";

interface NextExamHeroProps {
  nextExam: ExamItem | null;
  heroStatus: HeroTimingStatus;
  countdown: ExamCountdownInfo;
  theme: ExamTheme;
}

function resolveCountdownHeader(
  hasTime: boolean,
  countdown: ExamCountdownInfo,
): string {
  if (!hasTime) return countdown.sublabel;
  if (countdown.status === "inProgress") return "In progress";
  if (countdown.status === "startingSoon" && countdown.diffMinutes <= 0) {
    return "Starting now";
  }
  return "Starts in";
}

function CountdownUnits({
  countdown,
  isCompact,
  theme,
}: {
  countdown: ExamCountdownInfo;
  isCompact: boolean;
  theme: ExamTheme;
}) {
  const units = [
    ...(countdown.days > 0
      ? [{ label: "Days", value: String(countdown.days).padStart(2, "0") }]
      : []),
    { label: "Hours", value: String(countdown.hours).padStart(2, "0") },
    { label: "Minutes", value: String(countdown.minutes).padStart(2, "0") },
  ];

  return (
    <View
      style={[
        styles.countdownColumnsRow,
        isCompact && styles.countdownColumnsCompact,
      ]}
    >
      {units.map((unit, idx) => (
        <React.Fragment key={unit.label}>
          {idx > 0 ? (
            <View
              style={[
                styles.verticalDivider,
                { backgroundColor: theme.mintDivider },
              ]}
            />
          ) : null}
          <View style={styles.countdownCol}>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.countdownNumber, { color: theme.mintText }]}
            >
              {unit.value}
            </Text>
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.countdownUnit, { color: theme.textSecondary }]}
            >
              {unit.label}
            </Text>
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

export const NextExamHero = React.memo(function NextExamHero({
  nextExam,
  heroStatus,
  countdown,
  theme,
}: NextExamHeroProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  if (!nextExam) {
    return (
      <View
        accessible
        accessibilityLabel="All clear. You have no upcoming exams scheduled."
        style={[
          styles.heroCard,
          styles.allClearCard,
          {
            backgroundColor: theme.surface,
            borderColor: theme.cardBorder,
            borderRadius: theme.cardRadius,
            ...theme.heroShadow,
          },
        ]}
      >
        <AcademicEmptyIllustration theme={theme} />
        <Text
          style={[styles.allClearTitle, { color: theme.textPrimary }]}
          maxFontSizeMultiplier={1.3}
        >
          All Clear
        </Text>
        <Text
          style={[styles.allClearDesc, { color: theme.textSecondary }]}
          maxFontSizeMultiplier={1.3}
        >
          You have no upcoming exams scheduled. You&apos;re completely up to date!
        </Text>
      </View>
    );
  }

  const countdownHeader = resolveCountdownHeader(nextExam.hasTime, countdown);
  const statusBannerValue = !nextExam.hasTime
    ? countdown.formattedText
    : countdown.status === "inProgress"
      ? "Exam is active"
      : null;

  const talkBackCountdown = !nextExam.hasTime
    ? `${countdown.sublabel}, ${countdown.formattedText}`
    : countdown.status === "inProgress"
      ? "Exam is currently in progress"
      : `${countdownHeader} ${countdown.formattedText}`;

  const heroSummaryLabel = `${heroStatus}: ${nextExam.courseName}${
    nextExam.courseCode ? `, ${nextExam.courseCode}` : ""
  }. ${nextExam.formattedHeroDate} at ${nextExam.startTime}. ${nextExam.room}. ${talkBackCountdown}.`;

  const illustrationReserve = isCompact ? 86 : 110;

  return (
    <View
      accessible
      accessibilityLabel={heroSummaryLabel}
      style={[
        styles.heroCard,
        {
          backgroundColor: theme.surface,
          borderColor: theme.cardBorder,
          borderRadius: theme.cardRadius,
          ...theme.heroShadow,
        },
      ]}
    >
      <View
        style={[styles.leftAccentBar, { backgroundColor: theme.mintHero }]}
      />

      <HeroAcademicIllustration theme={theme} compact={isCompact} />

      <View style={styles.cardContent}>
        <View style={[styles.topRow, { paddingRight: illustrationReserve }]}>
          <View
            style={[styles.heroBadgePill, { backgroundColor: theme.mintBg }]}
          >
            <Feather
              name="calendar"
              size={12}
              color={theme.mintText}
              style={styles.iconGap}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[styles.heroBadgeText, { color: theme.mintText }]}
            >
              {heroStatus}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.courseTitle,
            { color: theme.textPrimary, paddingRight: illustrationReserve },
          ]}
          numberOfLines={2}
          ellipsizeMode="tail"
          maxFontSizeMultiplier={1.25}
        >
          {nextExam.courseName}
        </Text>

        {nextExam.courseCode ? (
          <View style={styles.codeRow}>
            <View
              style={[styles.codePill, { backgroundColor: theme.softBlueBg }]}
            >
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={[styles.codeText, { color: theme.softBlueText }]}
              >
                {nextExam.courseCode}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={[styles.metaRow, { paddingRight: illustrationReserve }]}>
          <Feather
            name="calendar"
            size={13}
            color={theme.textSecondary}
            style={styles.iconGap}
            importantForAccessibility="no"
          />
          <Text
            numberOfLines={2}
            maxFontSizeMultiplier={1.25}
            style={[styles.metaText, { color: theme.textSecondary }]}
          >
            {nextExam.formattedHeroDate} · {nextExam.startTime}
          </Text>
        </View>

        <View style={styles.roomRow}>
          <Feather
            name="map-pin"
            size={13}
            color={theme.textSecondary}
            style={styles.iconGap}
            importantForAccessibility="no"
          />
          <Text
            numberOfLines={2}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={1.25}
            style={[styles.metaText, { color: theme.textSecondary }]}
          >
            {nextExam.room}
          </Text>
        </View>

        <View
          style={[
            styles.countdownBar,
            isCompact && countdown.days > 0 && styles.countdownBarStacked,
            { backgroundColor: theme.mintHeroSurface },
          ]}
        >
          <View style={styles.startsInGroup}>
            <Feather
              name="clock"
              size={15}
              color={theme.mintText}
              style={styles.clockGap}
              importantForAccessibility="no"
            />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[styles.startsInText, { color: theme.mintText }]}
            >
              {countdownHeader}
            </Text>
          </View>

          {statusBannerValue ? (
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={[styles.inProgressLabel, { color: theme.mintText }]}
            >
              {statusBannerValue}
            </Text>
          ) : (
            <CountdownUnits
              countdown={countdown}
              isCompact={isCompact}
              theme={theme}
            />
          )}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  heroCard: {
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    marginBottom: 16,
  },
  leftAccentBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  cardContent: {
    paddingLeft: 18,
    paddingRight: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  iconGap: {
    marginRight: 6,
  },
  clockGap: {
    marginRight: 7,
  },
  heroBadgePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  heroBadgeText: {
    fontFamily,
    fontSize: 10.5,
    lineHeight: 14,
    fontWeight: "800",
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  courseTitle: {
    fontFamily,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
    lineHeight: 26,
    marginBottom: 6,
  },
  codeRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  codePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codeText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    letterSpacing: 0.2,
    includeFontPadding: false,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  metaText: {
    flex: 1,
    flexShrink: 1,
    fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  roomRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  countdownBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  countdownBarStacked: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: 8,
  },
  startsInGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  startsInText: {
    fontFamily,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "700",
    includeFontPadding: false,
  },
  inProgressLabel: {
    fontFamily,
    fontSize: 12.5,
    lineHeight: 16,
    fontWeight: "700",
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  countdownColumnsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    gap: 10,
  },
  countdownColumnsCompact: {
    gap: 8,
  },
  countdownCol: {
    alignItems: "center",
    minWidth: 36,
  },
  countdownNumber: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 22,
    letterSpacing: -0.3,
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  countdownUnit: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    marginTop: 1,
    includeFontPadding: false,
  },
  verticalDivider: {
    width: 1,
    height: 22,
  },
  allClearCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 26,
    paddingHorizontal: 24,
  },
  allClearTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
    textAlign: "center",
    marginBottom: 6,
  },
  allClearDesc: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 12,
  },
});
