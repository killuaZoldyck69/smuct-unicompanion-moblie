import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { FontAwesome5, Feather, Ionicons } from "@expo/vector-icons";
import {
  getFullDepartmentDisplayName,
  parseOrdinalParts,
} from "@/utils/academic-formatters";
import { resolveDirectoryFacultyLabel } from "@/features/directory/directory-logic";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export interface TeacherAcademicProfile {
  teacherId?: string | null;
  designation?: string | null;
  administrativeRole?: string | null;
  department?: string | null;
  faculty?: string | null;
  advisoryBatch?: string | number | null;
}

export interface TeacherAcademicCardProps {
  profile?: TeacherAcademicProfile | null;
}

export const TeacherAcademicCard = React.memo(
  ({ profile }: TeacherAcademicCardProps) => {
    const advisoryParts = React.useMemo(() => {
      if (
        profile?.advisoryBatch === undefined ||
        profile?.advisoryBatch === null ||
        profile?.advisoryBatch === ""
      ) {
        return null;
      }
      const cleanVal = String(profile.advisoryBatch)
        .replace(/batch/i, "")
        .trim();
      if (!cleanVal) return null;
      return parseOrdinalParts(cleanVal);
    }, [profile?.advisoryBatch]);

    const facultyDisplay = React.useMemo(
      () => resolveDirectoryFacultyLabel(profile?.faculty, profile?.department),
      [profile?.faculty, profile?.department],
    );

    return (
      <View style={styles.cardContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconBox}>
              <FontAwesome5
                name="briefcase"
                size={13}
                color={colors.semantic.amber.accent}
              />
            </View>
            <Text style={styles.headerTitle}>ACADEMIC POSITION</Text>
          </View>
        </View>

        <View style={styles.dataRow}>
          <View style={styles.rowLeft}>
            <FontAwesome5
              name="id-badge"
              size={14}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Teacher ID</Text>
          </View>
          <Text style={styles.rowValueBold}>{profile?.teacherId || "N/A"}</Text>
        </View>

        <View style={styles.dataRow}>
          <View style={styles.rowLeft}>
            <FontAwesome5
              name="user-tie"
              size={13}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Designation</Text>
          </View>
          <Text style={styles.rowValue} numberOfLines={1}>
            {profile?.designation || "Faculty"}
          </Text>
        </View>

        <View style={styles.dataRow}>
          <View style={styles.rowLeft}>
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Leadership Role</Text>
          </View>
          {profile?.administrativeRole ? (
            <View style={styles.leadershipPill}>
              <Text style={styles.leadershipPillText}>
                {profile.administrativeRole}
              </Text>
            </View>
          ) : (
            <Text style={styles.rowValue}>None</Text>
          )}
        </View>

        <View style={styles.dataRow}>
          <View style={styles.rowLeft}>
            <FontAwesome5
              name="university"
              size={13}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Faculty</Text>
          </View>
          <Text style={styles.rowValueRight} numberOfLines={2}>
            {facultyDisplay}
          </Text>
        </View>

        <View style={styles.dataRow}>
          <View style={styles.rowLeft}>
            <Feather
              name="layers"
              size={14}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Department</Text>
          </View>
          <Text style={styles.rowValueRight} numberOfLines={2}>
            {getFullDepartmentDisplayName(profile?.department)}
          </Text>
        </View>

        <View style={[styles.dataRow, styles.lastDataRow]}>
          <View style={styles.rowLeft}>
            <Feather
              name="users"
              size={14}
              color={colors.semantic.amber.accent}
              style={styles.rowIcon}
            />
            <Text style={styles.rowLabel}>Advisory Batch</Text>
          </View>
          {advisoryParts ? (
            <View style={styles.ordinalContainer}>
              <Text style={styles.rowValueBold}>
                {advisoryParts.numberPart}
              </Text>
              {Boolean(advisoryParts.suffix) && (
                <Text style={styles.ordinalSuperscript}>
                  {advisoryParts.suffix}
                </Text>
              )}
            </View>
          ) : (
            <Text style={styles.rowValue}>None</Text>
          )}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.semantic.yellow.tint,
    borderWidth: 1.2,
    borderColor: colors.auth.cornerYellow,
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    shadowColor: colors.semantic.amber.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.semantic.amber.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.semantic.yellow.darkText,
    letterSpacing: 0.8,
  },
  ordinalContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  ordinalSuperscript: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.navyInk,
    lineHeight: 14,
  },
  dataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.semantic.yellow.alpha18,
  },
  lastDataRow: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  rowIcon: {
    width: 20,
    marginRight: 8,
  },
  rowLabel: {
    fontFamily,
    fontSize: 13,
    color: colors.semantic.amber.darkest,
    fontWeight: "500",
  },
  rowValue: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.navyInk,
    flexShrink: 1,
    marginLeft: 12,
    textAlign: "right",
  },
  rowValueBold: {
    fontFamily: titleFontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.navyInk,
    flexShrink: 1,
    marginLeft: 12,
    textAlign: "right",
  },
  rowValueRight: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.navyInk,
    textAlign: "right",
    flex: 1,
    marginLeft: 16,
  },
  leadershipPill: {
    backgroundColor: colors.semantic.amber.soft,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 8,
    flexShrink: 1,
    marginLeft: 12,
  },
  leadershipPillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.semantic.amber.darkText,
    letterSpacing: 0.3,
  },
});
