import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  LayoutAnimation,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { AcademicCalendarItem } from "@/services/calendar-service";
import { universityPrograms, getProgramShortName } from "@/data/programs";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

interface CalendarHeroBentoGridProps {
  calendar: AcademicCalendarItem;
  onManageCohorts: () => void;
}

const COLLAPSED_LIMIT = 6;

function getFacultyPillTheme(facultyOrProgName?: string) {
  if (!facultyOrProgName) {
    return {
      color: colors.semantic.sky.deep,
      bg: colors.semantic.sky.tint,
      border: colors.semantic.sky.border,
    };
  }
  const upper = facultyOrProgName.toUpperCase();
  if (
    upper.includes("ENGINEERING") ||
    upper.includes("FET") ||
    upper.includes("CSE") ||
    upper.includes("CSIT") ||
    upper.includes("COMPUTER")
  ) {
    return {
      color: colors.semantic.sky.deep,
      bg: colors.semantic.sky.tint,
      border: colors.semantic.sky.border,
    };
  }
  if (
    upper.includes("DESIGN") ||
    upper.includes("FDT") ||
    upper.includes("ARCH") ||
    upper.includes("GDM") ||
    upper.includes("AMMT") ||
    upper.includes("IA") ||
    upper.includes("APPAREL") ||
    upper.includes("INTERIOR")
  ) {
    return {
      color: colors.semantic.violet.deep,
      bg: colors.semantic.violet.tint,
      border: colors.semantic.violet.border,
    };
  }
  if (
    upper.includes("BUSINESS") ||
    upper.includes("FOB") ||
    upper.includes("BBA") ||
    upper.includes("MBA")
  ) {
    return { color: "#0f766e", bg: "#f0fdfa", border: "#99f6e4" };
  }
  if (
    upper.includes("HUMANITIES") ||
    upper.includes("SOCIAL") ||
    upper.includes("FHS") ||
    upper.includes("LAW") ||
    upper.includes("LL.B") ||
    upper.includes("LLM") ||
    upper.includes("ENGLISH") ||
    upper.includes("BANGLA") ||
    upper.includes("GOVERNMENT") ||
    upper.includes("ISLAMIC") ||
    upper.includes("SOCIOLOGY")
  ) {
    return {
      color: colors.semantic.rose.deep,
      bg: colors.semantic.rose.tint,
      border: colors.semantic.rose.border,
    };
  }
  if (
    upper.includes("FINE") ||
    upper.includes("PERFORMING") ||
    upper.includes("FFA") ||
    upper.includes("FPA") ||
    upper.includes("BFA") ||
    upper.includes("MUSIC") ||
    upper.includes("DANCE")
  ) {
    return {
      color: colors.semantic.amber.deep,
      bg: colors.semantic.amber.tint,
      border: colors.semantic.amber.border,
    };
  }
  return {
    color: colors.slate600,
    bg: colors.adminBackground,
    border: colors.slate200,
  };
}

export const CalendarHeroBentoGrid: React.FC<CalendarHeroBentoGridProps> = ({
  calendar,
  onManageCohorts,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Check if calendar audience is universal/global
  const isGlobalAudience =
    calendar.isGlobal ??
    (!calendar.targetPrograms?.length && !calendar.targetFaculties?.length);

  // Map targeted programs to their official short names and faculty theme
  const targetedProgramsList = React.useMemo(() => {
    if (isGlobalAudience) return [];

    const rawPrograms = calendar.targetPrograms || [];
    return rawPrograms.map((progName) => {
      const found = universityPrograms.find(
        (p) => p.name.toLowerCase() === progName.trim().toLowerCase(),
      );
      const shortName = found?.shortName || getProgramShortName(progName);
      const theme = getFacultyPillTheme(found?.faculty || progName);
      return {
        fullName: progName,
        shortName,
        color: theme.color,
        bg: theme.bg,
        border: theme.border,
      };
    });
  }, [isGlobalAudience, calendar.targetPrograms]);

  // Fallback targeted faculty pills if only faculties were targeted
  const targetedFacultiesList = React.useMemo(() => {
    if (isGlobalAudience || targetedProgramsList.length > 0) return [];
    return (calendar.targetFaculties || []).map((fac) => {
      const theme = getFacultyPillTheme(fac);
      return {
        name: fac,
        color: theme.color,
        bg: theme.bg,
        border: theme.border,
      };
    });
  }, [isGlobalAudience, targetedProgramsList.length, calendar.targetFaculties]);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded((prev) => !prev);
  };

  const durationLabel = calendar.semesterDuration || "6-Month";
  const hasMoreThanLimit = targetedProgramsList.length > COLLAPSED_LIMIT;
  const displayedPrograms =
    hasMoreThanLimit && !isExpanded
      ? targetedProgramsList.slice(0, COLLAPSED_LIMIT)
      : targetedProgramsList;

  const isPub = calendar.status === "PUBLISHED";
  const isDraft = calendar.status === "DRAFT";

  return (
    <View style={styles.container}>
      {/* Full Width Academic Calendar Overview Bento Card */}
      <View style={styles.card}>
        {/* Top Chips Row */}
        <View style={styles.topChipsRow}>
          <View style={styles.ayChip}>
            <Feather name="calendar" size={11} color={colors.semantic.sky.deep} />
            <Text style={styles.ayChipText} maxFontSizeMultiplier={1.15}>
              {calendar.semester} {calendar.academicYear ? `• AY ${calendar.academicYear}` : ""}
            </Text>
          </View>

          <View style={styles.durationChip}>
            <Text style={styles.durationChipText} maxFontSizeMultiplier={1.15}>
              {durationLabel}
            </Text>
          </View>

          {/* Status Badge (Active / Draft / Archived) */}
          <View
            style={[
              styles.statusChip,
              isPub
                ? styles.statusChipLive
                : isDraft
                  ? styles.statusChipDraft
                  : styles.statusChipArchived,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isPub && { backgroundColor: colors.semantic.emerald.accent },
                isDraft && { backgroundColor: colors.semantic.amber.accent },
                !isPub && !isDraft && { backgroundColor: colors.slate500 },
              ]}
            />
            <Text
              style={[
                styles.statusChipText,
                isPub && { color: colors.semantic.emerald.darker },
                isDraft && { color: colors.semantic.amber.deep },
                !isPub && !isDraft && { color: colors.slate600 },
              ]}
              maxFontSizeMultiplier={1.15}
            >
              {isPub ? "Active" : isDraft ? "Draft" : "Archived"}
            </Text>
          </View>
        </View>

        {/* Title & Subtitle */}
        <Text style={styles.mainTitle}>
          {calendar.title || "Academic Calendar"}
        </Text>
        <Text style={styles.subtitle}>
          {calendar.semester} {calendar.academicYear || ""} term timeline, assessments, and key milestones.
        </Text>

        {/* Target Cohorts Section */}
        <View style={styles.cohortsSection}>
          <View style={styles.cohortsHeader}>
            <View style={styles.cohortsHeaderLeft}>
              <Text style={styles.cohortsLabel} maxFontSizeMultiplier={1.2}>
                TARGET COHORTS
              </Text>
              {!isGlobalAudience && targetedProgramsList.length > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText} maxFontSizeMultiplier={1.15}>
                    {targetedProgramsList.length} Selected
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              onPress={onManageCohorts}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              android_ripple={{ color: "rgba(79, 70, 229, 0.12)" }}
              style={({ pressed }) => [styles.manageLink, pressed && styles.linkPressed]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Manage target cohorts"
            >
              <Text style={styles.manageText} maxFontSizeMultiplier={1.2}>
                Manage ↗
              </Text>
            </Pressable>
          </View>

          {/* Cohorts Pills Flow */}
          <View style={styles.cohortPillsRow}>
            {isGlobalAudience ? (
              <View style={[styles.cohortPill, styles.globalPill]}>
                <Feather name="globe" size={12} color={colors.semantic.sky.deep} />
                <Text style={[styles.cohortText, { color: colors.semantic.sky.deep }]}>
                  All Faculties & Programs (Universal)
                </Text>
              </View>
            ) : targetedProgramsList.length > 0 ? (
              <>
                {displayedPrograms.map((prog, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.cohortPill,
                      {
                        backgroundColor: prog.bg,
                        borderColor: prog.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.cohortDot,
                        { backgroundColor: prog.color },
                      ]}
                    />
                    <Text
                      style={[styles.cohortText, { color: prog.color }]}
                      numberOfLines={1}
                    >
                      {prog.shortName}
                    </Text>
                  </View>
                ))}

                {/* Inline expand/collapse pill */}
                {hasMoreThanLimit && (
                  <Pressable
                    onPress={toggleExpand}
                    android_ripple={{ color: "rgba(79, 70, 229, 0.14)" }}
                    style={({ pressed }) => [styles.morePill, pressed && styles.linkPressed]}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isExpanded }}
                    accessibilityLabel={
                      isExpanded
                        ? "Collapse cohort list"
                        : `Show ${targetedProgramsList.length - COLLAPSED_LIMIT} more cohorts`
                    }
                  >
                    <Text style={styles.morePillText} maxFontSizeMultiplier={1.15}>
                      {isExpanded
                        ? "Collapse"
                        : `+${targetedProgramsList.length - COLLAPSED_LIMIT} more`}
                    </Text>
                    <Feather
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={11}
                      color={colors.semantic.indigo.solid}
                    />
                  </Pressable>
                )}
              </>
            ) : targetedFacultiesList.length > 0 ? (
              targetedFacultiesList.map((fac, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.cohortPill,
                    {
                      backgroundColor: fac.bg,
                      borderColor: fac.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.cohortDot,
                      { backgroundColor: fac.color },
                    ]}
                  />
                  <Text style={[styles.cohortText, { color: fac.color }]}>
                    {fac.name}
                  </Text>
                </View>
              ))
            ) : (
              <View style={[styles.cohortPill, styles.globalPill]}>
                <Feather name="globe" size={12} color={colors.semantic.sky.deep} />
                <Text style={[styles.cohortText, { color: colors.semantic.sky.deep }]}>
                  All Faculties & Programs
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    elevation: 1,
  },
  topChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 8,
  },
  ayChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.semantic.sky.soft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ayChipText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.sky.deep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  durationChip: {
    backgroundColor: colors.semantic.violet.tint,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  durationChipText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusChipLive: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  statusChipDraft: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  statusChipArchived: {
    backgroundColor: colors.slate100,
    borderColor: colors.slate200,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statusChipText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  mainTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 17,
    marginBottom: 14,
  },
  cohortsSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  cohortsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
    gap: 8,
  },
  cohortsHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
  },
  cohortsLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.slate600,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  countBadge: {
    backgroundColor: colors.semantic.blue.tint,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
  },
  countBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.blue.darker,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  manageLink: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 28,
    paddingHorizontal: 6,
    borderRadius: 6,
    overflow: "hidden",
  },
  linkPressed: {
    opacity: 0.78,
  },
  manageText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.indigo.solid,
    includeFontPadding: false,
  },
  cohortPillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  cohortPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  globalPill: {
    backgroundColor: colors.semantic.sky.soft,
    borderColor: colors.semantic.sky.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  morePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: colors.semantic.indigo.tint,
    borderWidth: 1,
    borderColor: colors.semantic.indigo.border,
    overflow: "hidden",
  },
  morePillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.indigo.solid,
    includeFontPadding: false,
  },
  cohortDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cohortText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
