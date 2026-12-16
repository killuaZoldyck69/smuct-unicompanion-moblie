import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Platform } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useMinuteClock } from "@/hooks/use-minute-clock";
import { formatAssessmentCountdown } from "@/features/hubs/hub-core-logic";
import type {
  CourseHubDetails,
  HubListAssessmentSummary,
  HubListMembership,
} from "@/features/hubs/types";
import type { AdminCourseHubItem } from "@/services/admin-course-hubs";
import { colors } from "@/theme/colors";
import { fontFamily, splitOrdinal } from "../constants";
import { resolveCourseTheme } from "../theme/course-theme-resolver";
import { CourseDecorativeBackdrop } from "./course-decorative-backdrop";
import { InstructorBlock } from "./instructor-block";
import { CourseStatusPill } from "./course-status-pill";

export interface CourseCardProps {
  item: HubListMembership | AdminCourseHubItem | { hub?: CourseHubDetails | null };
  index: number;
}

interface CourseCardHubMember {
  role?: string;
  user?: {
    id?: string;
    name?: string | null;
    image?: string | null;
  } | null;
}

interface CourseCardHubShape {
  id?: string;
  courseCode?: string | null;
  code?: string | null;
  courseName?: string | null;
  name?: string | null;
  title?: string | null;
  semester?: number | null;
  semesterNumber?: number | null;
  section?: string | null;
  colorIndex?: number | null;
  isClassLive?: boolean;
  teacher?: { name?: string | null; image?: string | null } | null;
  members?: CourseCardHubMember[];
  assessments?: HubListAssessmentSummary[];
  courseWorks?: HubListAssessmentSummary[];
  assignments?: HubListAssessmentSummary[];
}

export const CourseCard = React.memo(function CourseCard({
  item,
  index,
}: CourseCardProps) {
  const router = useRouter();
  const now = useMinuteClock();
  const hub: CourseCardHubShape = useMemo(() => {
    if ("hub" in item) {
      return item.hub ?? {};
    }
    return "id" in item ? item : {};
  }, [item]);

  const theme = useMemo(() => resolveCourseTheme(hub, index), [hub, index]);

  const teacherMember = hub.members?.find((m) => m.role === "TEACHER");
  const teacherUser = teacherMember?.user || hub.teacher;
  const teacherName =
    teacherUser?.name || hub.members?.[0]?.user?.name || "Faculty";
  const teacherImage = teacherUser?.image || null;

  const upcomingAssessment = useMemo(() => {
    const list: HubListAssessmentSummary[] =
      hub.assessments || hub.courseWorks || hub.assignments || [];
    if (!Array.isArray(list) || list.length === 0) return null;

    const nowMs = now.getTime();
    const parseDeadline = (val?: string | Date | null): number | null => {
      if (!val) return null;
      const ms = new Date(val).getTime();
      return Number.isFinite(ms) ? ms : null;
    };

    const futureAssessments = list
      .map((a) => ({ item: a, ms: parseDeadline(a.deadline) }))
      .filter((entry): entry is { item: HubListAssessmentSummary; ms: number } =>
        entry.ms !== null && entry.ms > nowMs,
      )
      .sort((a, b) => a.ms - b.ms);

    if (futureAssessments.length > 0) {
      return futureAssessments[0].item;
    }

    const validAssessments = list
      .map((a) => ({ item: a, ms: parseDeadline(a.deadline) }))
      .filter((entry): entry is { item: HubListAssessmentSummary; ms: number } =>
        entry.ms !== null,
      )
      .sort((a, b) => b.ms - a.ms);

    return validAssessments[0]?.item || list[0] || null;
  }, [hub.assessments, hub.courseWorks, hub.assignments, now]);

  const timeLeft = useMemo(() => {
    if (!upcomingAssessment?.deadline) return "";
    return formatAssessmentCountdown(upcomingAssessment.deadline, now)?.label || "";
  }, [upcomingAssessment?.deadline, now]);

  const semesterVal = hub.semesterNumber || hub.semester;
  const semesterOrdinal = splitOrdinal(semesterVal);

  // Bento Pill Colors aligned with the theme (WCAG 2.1 AA contrast >= 4.5:1)
  const isBlueCard = theme.colorIndex === 1;
  const semesterBadgeBg = isBlueCard
    ? colors.semantic.emerald.soft
    : colors.semantic.sky.soft;
  const semesterBadgeColor = isBlueCard
    ? colors.semantic.emerald.darkText
    : colors.semantic.sky.deep;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.bg,
          borderColor: theme.cardBorderColor,
        },
        pressed && Platform.OS === "ios" && { opacity: 0.92 },
      ]}
      android_ripple={{ color: colors.navyAlpha08, borderless: false }}
      onPress={() => {
        if (!hub.id) return;
        router.push({
          pathname: "/hub/[id]",
          params: { id: hub.id, colorIndex: String(theme.colorIndex) },
        });
      }}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Open Course Hub: ${hub.courseName || "Course"}, Code: ${hub.courseCode || ""}, taught by ${teacherName}`}
    >
      <CourseDecorativeBackdrop theme={theme} />

      {hub.isClassLive && (
        <View style={styles.liveRow}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>
      )}

      <View style={styles.titleRow}>
        <View
          style={[
            styles.squircleIconBox,
            { backgroundColor: theme.squircleBg || theme.accent },
          ]}
        >
          {theme.iconFamily === "MaterialCommunityIcons" ? (
            <MaterialCommunityIcons
              name={theme.iconName}
              size={24}
              color={colors.white}
            />
          ) : (
            <Feather
              name={theme.iconName}
              size={22}
              color={colors.white}
            />
          )}
        </View>

        <Text style={styles.courseTitle} numberOfLines={2}>
          {hub.courseName || "Untitled Course"}
        </Text>
      </View>

      <View style={styles.metaRow}>
        {hub.courseCode ? (
          <View style={[styles.metaBadge, styles.codeBadge]}>
            <Feather
              name="code"
              size={12}
              color={theme.codeBadgeText}
            />
            <Text
              style={[
                styles.badgeText,
                { color: theme.codeBadgeText },
              ]}
              maxFontSizeMultiplier={1.2}
            >
              {hub.courseCode}
            </Text>
          </View>
        ) : null}

        {semesterVal ? (
          <View
            style={[
              styles.metaBadge,
              { backgroundColor: semesterBadgeBg },
            ]}
          >
            <MaterialCommunityIcons
              name="school"
              size={13}
              color={semesterBadgeColor}
            />
            <View style={styles.semInlineWrapper}>
              <Text
                style={[
                  styles.badgeText,
                  { color: semesterBadgeColor },
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {semesterOrdinal.number}
              </Text>
              {semesterOrdinal.suffix ? (
                <Text
                  style={[
                    styles.semSuperscript,
                    { color: semesterBadgeColor },
                  ]}
                  maxFontSizeMultiplier={1.15}
                >
                  {semesterOrdinal.suffix}
                </Text>
              ) : null}
              <Text
                style={[
                  styles.badgeText,
                  { color: semesterBadgeColor },
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {" Sem"}
              </Text>
            </View>
          </View>
        ) : null}

        {hub.section ? (
          <View
            style={[
              styles.metaBadge,
              { backgroundColor: colors.semantic.violet.soft },
            ]}
          >
            <Feather
              name="users"
              size={12}
              color={colors.semantic.violet.accent}
            />
            <Text
              style={[
                styles.badgeText,
                { color: colors.semantic.violet.deepest },
              ]}
              maxFontSizeMultiplier={1.2}
            >
              Sec {hub.section}
            </Text>
          </View>
        ) : null}
      </View>

      <InstructorBlock name={teacherName} image={teacherImage} />

      <View style={styles.footerRow}>
        <CourseStatusPill
          upcomingAssessment={upcomingAssessment}
          timeLeft={timeLeft}
          theme={theme}
        />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    position: "relative",
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
    overflow: "hidden",
  },

  // Live Class Badge
  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.softBorder,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.semantic.red.solid,
  },
  liveText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.semantic.red.deep,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },

  // Course Title Row (Squircle + Title)
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  squircleIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  courseTitle: {
    flex: 1,
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: colors.navyInk,
    lineHeight: 25,
    letterSpacing: -0.3,
  },

  // Metadata Badges Row (Bento Pills)
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flexWrap: "wrap",
    marginBottom: 14,
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 5,
  },
  codeBadge: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    elevation: 1,
  },
  badgeText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    includeFontPadding: false,
  },
  semInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  semSuperscript: {
    fontFamily,
    fontSize: 8.5,
    fontWeight: "800",
    lineHeight: 11,
    marginTop: -2,
    marginLeft: 0.5,
    marginRight: 1,
    includeFontPadding: false,
  },

  // Footer Row
  footerRow: {
    marginTop: 2,
  },
});
