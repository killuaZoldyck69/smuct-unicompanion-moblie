import React, { useMemo } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useMinuteClock } from "@/hooks/use-minute-clock";
import { formatAssessmentCountdown } from "@/features/hubs/hub-core-logic";
import { colors } from "@/theme/colors";
import { fontFamily, splitOrdinal } from "../constants";
import { resolveCourseTheme } from "../theme/course-theme-resolver";
import { CourseDecorativeBackdrop } from "./course-decorative-backdrop";
import { InstructorBlock } from "./instructor-block";
import { CourseStatusPill } from "./course-status-pill";

export interface CourseCardProps {
  item: any;
  index: number;
}

export const CourseCard = React.memo(function CourseCard({
  item,
  index,
}: CourseCardProps) {
  const router = useRouter();
  const now = useMinuteClock();
  const hub = useMemo(() => item?.hub || {}, [item]);

  // Resolve visual theme dynamically from course metadata
  const theme = useMemo(() => resolveCourseTheme(hub, index), [hub, index]);

  // 1. Teacher Information
  const teacherMember = hub.members?.find(
    (m: { role?: string }) => m.role === "TEACHER",
  );
  const teacherUser = teacherMember?.user || hub.teacher;
  const teacherName =
    teacherUser?.name ||
    (hub.members?.length ? hub.members[0]?.user?.name : "Faculty");
  const teacherImage = teacherUser?.image || null;

  // 2. Upcoming Course Work / Assessment with countdown
  const upcomingAssessment = useMemo(() => {
    const list = hub.assessments || hub.courseWorks || hub.assignments || [];
    if (!Array.isArray(list) || list.length === 0) return null;

    const nowMs = now.getTime();
    // Prioritize upcoming future deadlines
    const futureAssessments = list
      .filter((a: any) => a.deadline && new Date(a.deadline).getTime() > nowMs)
      .sort(
        (a: any, b: any) =>
          new Date(a.deadline).getTime() - new Date(b.deadline).getTime(),
      );

    if (futureAssessments.length > 0) {
      return futureAssessments[0];
    }

    // Fallback: items with valid deadlines sorted by recency
    const validAssessments = list
      .filter((a: any) => a.deadline)
      .sort(
        (a: any, b: any) =>
          new Date(b.deadline).getTime() - new Date(a.deadline).getTime(),
      );

    return validAssessments[0] || list[0] || null;
  }, [hub.assessments, hub.courseWorks, hub.assignments, now]);

  const timeLeft = useMemo(() => {
    if (!upcomingAssessment?.deadline) return "";
    return formatAssessmentCountdown(upcomingAssessment.deadline, now)?.label || "";
  }, [upcomingAssessment?.deadline, now]);

  const semesterVal = hub.semesterNumber || hub.semester;
  const semesterOrdinal = splitOrdinal(semesterVal);

  // Bento Pill Colors aligned with the theme
  const isBlueCard = theme.colorIndex === 1;
  const semesterBadgeBg = isBlueCard
    ? colors.semantic.emerald.soft
    : colors.semantic.sky.soft;
  const semesterBadgeColor = isBlueCard
    ? colors.semantic.emerald.accent
    : colors.semantic.sky.accent;

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: theme.bg,
          borderColor: theme.cardBorderColor,
        },
      ]}
      activeOpacity={0.88}
      onPress={() =>
        router.push({
          pathname: "/hub/[id]",
          params: { id: hub.id, colorIndex: String(theme.colorIndex) },
        })
      }
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`Open Course Hub: ${hub.courseName || "Course"}, Code: ${hub.courseCode || ""}, taught by ${teacherName}`}
    >
      {/* Procedural Visual Theme Decoration */}
      <CourseDecorativeBackdrop theme={theme} />

      {/* 1. LIVE BADGE (WHEN ACTIVE) */}
      {hub.isClassLive && (
        <View style={styles.liveRow}>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>
      )}

      {/* 2. COURSE TITLE WITH VIBRANT SQUIRCLE ICON */}
      <View style={styles.titleRow}>
        <View
          style={[
            styles.squircleIconBox,
            { backgroundColor: theme.squircleBg || theme.accent },
          ]}
        >
          {theme.iconFamily === "MaterialCommunityIcons" ? (
            <MaterialCommunityIcons
              name={theme.iconName as any}
              size={24}
              color="#ffffff"
            />
          ) : (
            <Feather
              name={theme.iconName as any}
              size={22}
              color="#ffffff"
            />
          )}
        </View>

        <Text style={styles.courseTitle} numberOfLines={2}>
          {hub.courseName || "Untitled Course"}
        </Text>
      </View>

      {/* 3. METADATA ROW: COLORFUL BENTO PILLS (CODE, SEMESTER, SECTION) */}
      <View style={styles.metaRow}>
        {hub.courseCode ? (
          <View style={[styles.metaBadge, styles.codeBadge]}>
            <Feather
              name="code"
              size={12}
              color={theme.accent}
            />
            <Text
              style={[
                styles.badgeText,
                { color: theme.accent },
              ]}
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
              >
                {semesterOrdinal.number}
              </Text>
              {semesterOrdinal.suffix ? (
                <Text
                  style={[
                    styles.semSuperscript,
                    { color: semesterBadgeColor },
                  ]}
                >
                  {semesterOrdinal.suffix}
                </Text>
              ) : null}
              <Text
                style={[
                  styles.badgeText,
                  { color: semesterBadgeColor },
                ]}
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
              { backgroundColor: "#f3e8ff" },
            ]}
          >
            <Feather name="users" size={12} color="#7c3aed" />
            <Text style={[styles.badgeText, { color: "#6b21a8" }]}>
              Sec {hub.section}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 4. INSTRUCTOR INFORMATION BLOCK */}
      <InstructorBlock name={teacherName} image={teacherImage} />

      {/* 5. COURSE STATUS / ASSESSMENT FOOTER */}
      <View style={styles.footerRow}>
        <CourseStatusPill
          upcomingAssessment={upcomingAssessment}
          timeLeft={timeLeft}
          theme={theme}
        />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    position: "relative",
    shadowColor: "#0f172a",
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
    backgroundColor: "#fee2e2",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ef4444",
  },
  liveText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: "#b91c1c",
    letterSpacing: 0.5,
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
    shadowColor: "#000",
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
    color: "#0f172a",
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
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.08)",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  badgeText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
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
  },

  // Footer Row
  footerRow: {
    marginTop: 2,
  },
});
