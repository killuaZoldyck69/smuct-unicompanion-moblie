import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { getDepartmentShortName } from "@/data/programs";
import type { CourseHubDetails } from "@/features/hubs/types";
import { splitOrdinal } from "@/screens/hubs/constants";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

export type HubConfirmAction = "archive" | "unarchive" | "delete" | "leave";

const ACTION_CONFIG = {
  archive: {
    icon: "archive" as const,
    iconColor: colors.semantic.amber.accent,
    haloBg: colors.semantic.amber.tint,
    haloBorder: colors.semantic.amber.border,
    innerBg: colors.semantic.amber.soft,
    badgeLabel: "READ-ONLY ARCHIVE",
    badgeBg: colors.semantic.amber.soft,
    badgeText: colors.semantic.amber.darkText,
    title: "Archive Course Hub?",
    message:
      "Archiving will lock new announcements, assignments, and coursework submissions. The hub will remain read-only for future reference. You can restore it anytime.",
    confirmLabel: "Archive Hub",
    confirmBg: colors.semantic.amber.darkText,
  },
  unarchive: {
    icon: "rotate-ccw" as const,
    iconColor: colors.semantic.emerald.accent,
    haloBg: colors.semantic.emerald.tint,
    haloBorder: colors.semantic.emerald.mintBorderStrong,
    innerBg: colors.semantic.emerald.border,
    badgeLabel: "RESTORE ACTIVE STATUS",
    badgeBg: colors.semantic.emerald.border,
    badgeText: colors.semantic.emerald.darkText,
    title: "Restore Course Hub?",
    message:
      "Restoring this course hub will re-enable active announcements, coursework submissions, and student discussions.",
    confirmLabel: "Restore Hub",
    confirmBg: colors.semantic.emerald.darker,
  },
  delete: {
    icon: "trash-2" as const,
    iconColor: colors.semantic.red.accent,
    haloBg: colors.semantic.red.tint,
    haloBorder: colors.semantic.red.border,
    innerBg: colors.semantic.red.softBorder,
    badgeLabel: "PERMANENT REMOVAL",
    badgeBg: colors.semantic.red.softBorder,
    badgeText: colors.semantic.red.darkText,
    title: "Delete Course Hub?",
    message:
      "This will permanently erase this course hub along with all members, announcements, classwork, and coursework submissions. This action cannot be undone.",
    confirmLabel: "Delete Permanently",
    confirmBg: colors.semantic.red.accent,
  },
  leave: {
    icon: "log-out" as const,
    iconColor: colors.semantic.orange.accent,
    haloBg: colors.semantic.orange.tint,
    haloBorder: colors.semantic.orange.soft,
    innerBg: colors.semantic.orange.soft,
    badgeLabel: "LEAVE MEMBERSHIP",
    badgeBg: colors.semantic.orange.soft,
    badgeText: colors.semantic.orange.darkText,
    title: "Leave Course Hub?",
    message:
      "Are you sure you want to leave this hub? You will lose access to course materials and will need the course invite code to rejoin later.",
    confirmLabel: "Leave Hub",
    confirmBg: colors.semantic.orange.deep,
  },
};

interface HubConfirmViewProps {
  action: HubConfirmAction;
  hubDetails?: CourseHubDetails | null;
  isPending?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export default function HubConfirmView({
  action,
  hubDetails,
  isPending = false,
  onCancel,
  onConfirm,
}: HubConfirmViewProps) {
  const config = ACTION_CONFIG[action] || ACTION_CONFIG.archive;

  const courseTitle =
    hubDetails?.courseName || hubDetails?.name || "Course Hub";

  const courseCode =
    hubDetails?.courseCode || hubDetails?.code || null;

  const hasNumericSemester =
    hubDetails?.semesterNumber != null || hubDetails?.semester != null;
  const semesterOrdinal = hasNumericSemester
    ? splitOrdinal(hubDetails?.semesterNumber ?? hubDetails?.semester)
    : null;
  const fallbackTermOffer = !hasNumericSemester
    ? hubDetails?.termOffer?.trim() || null
    : null;

  const sectionText = hubDetails?.section
    ? `Sec ${hubDetails.section}`
    : null;

  const deptText = hubDetails?.department
    ? getDepartmentShortName(hubDetails.department)
    : null;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.haloOuter,
          {
            backgroundColor: config.haloBg,
            borderColor: config.haloBorder,
          },
        ]}
      >
        <View style={[styles.haloInner, { backgroundColor: config.innerBg }]}>
          <Feather name={config.icon} size={24} color={config.iconColor} />
        </View>
      </View>

      <View style={[styles.pillBadge, { backgroundColor: config.badgeBg }]}>
        <Text style={[styles.pillBadgeText, { color: config.badgeText }]}>
          {config.badgeLabel}
        </Text>
      </View>

      <Text style={styles.titleText}>{config.title}</Text>

      <View style={styles.contextBox}>
        <Text style={styles.contextCourseTitle} numberOfLines={1}>
          {courseTitle}
        </Text>
        <View style={styles.chipsRow}>
          {courseCode && (
            <View style={styles.metaChip}>
              <Feather
                name="book"
                size={11}
                color={colors.semantic.blue.accent}
                style={styles.chipIcon}
              />
              <Text style={styles.metaChipText}>{courseCode}</Text>
            </View>
          )}

          {semesterOrdinal ? (
            <View style={styles.metaChip}>
              <Feather
                name="calendar"
                size={11}
                color={colors.semantic.sky.accent}
                style={styles.chipIcon}
              />
              <View style={styles.semInlineWrapper}>
                <Text style={styles.metaChipText}>{semesterOrdinal.number}</Text>
                {semesterOrdinal.suffix ? (
                  <Text style={styles.semSuperscript}>
                    {semesterOrdinal.suffix}
                  </Text>
                ) : null}
                <Text style={styles.metaChipText}> Sem</Text>
              </View>
            </View>
          ) : fallbackTermOffer ? (
            <View style={styles.metaChip}>
              <Feather
                name="calendar"
                size={11}
                color={colors.semantic.sky.accent}
                style={styles.chipIcon}
              />
              <Text style={styles.metaChipText}>{fallbackTermOffer}</Text>
            </View>
          ) : null}

          {sectionText && (
            <View style={styles.metaChip}>
              <Feather
                name="users"
                size={11}
                color={colors.semantic.violet.accent}
                style={styles.chipIcon}
              />
              <Text style={styles.metaChipText}>{sectionText}</Text>
            </View>
          )}

          {deptText && (
            <View style={styles.metaChip}>
              <Text style={styles.metaChipText}>{deptText}</Text>
            </View>
          )}
        </View>
      </View>

      <Text style={styles.messageText}>{config.message}</Text>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onCancel}
          disabled={isPending}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Cancel action"
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.confirmBtn,
            { backgroundColor: config.confirmBg },
            isPending && styles.confirmBtnDisabled,
          ]}
          onPress={onConfirm}
          disabled={isPending}
          activeOpacity={0.85}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={config.confirmLabel}
        >
          {isPending ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <View style={styles.btnContent}>
              <Feather
                name={config.icon}
                size={15}
                color={colors.white}
                style={styles.confirmBtnIcon}
              />
              <Text style={styles.confirmBtnText}>{config.confirmLabel}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
  },
  haloOuter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  haloInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  pillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 9999,
    marginBottom: 8,
  },
  pillBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  titleText: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: 12,
  },
  contextBox: {
    width: "100%",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
    alignItems: "center",
  },
  contextCourseTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.navyInk,
    letterSpacing: -0.1,
    marginBottom: 6,
    textAlign: "center",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  chipIcon: {
    marginRight: 4,
  },
  metaChipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate700,
  },
  semInlineWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  semSuperscript: {
    fontFamily,
    fontSize: 8,
    fontWeight: "700",
    color: colors.slate700,
    lineHeight: 10,
    marginTop: -2,
    marginLeft: 0.5,
    marginRight: 1,
  },
  messageText: {
    fontFamily,
    fontSize: 12.5,
    color: colors.slate500,
    lineHeight: 18.5,
    textAlign: "center",
    marginBottom: 20,
    paddingHorizontal: 6,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.slate600,
  },
  confirmBtn: {
    flex: 1.35,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnDisabled: {
    opacity: 0.65,
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnIcon: {
    marginRight: 6,
  },
  confirmBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.white,
  },
});
