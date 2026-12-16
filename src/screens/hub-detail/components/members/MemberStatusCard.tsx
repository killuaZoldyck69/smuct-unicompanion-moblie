import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "./constants";

interface MemberStatusCardProps {
  total: number;
  teachers: number;
  students: number;
  driveConnectedCount?: number;
}

export const MemberStatusCard = React.memo(function MemberStatusCard({
  total,
  teachers,
  students,
  driveConnectedCount,
}: MemberStatusCardProps) {
  if (total === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.left}>
        <View style={styles.iconBox}>
          <Feather
            name="users"
            size={17}
            color={BENTO.blueText}
            importantForAccessibility="no"
          />
        </View>
        <View style={styles.leftTextCol}>
          <Text style={styles.label} maxFontSizeMultiplier={1.25}>
            COURSE MEMBERS
          </Text>
          <Text style={styles.countNumber} maxFontSizeMultiplier={1.25}>
            {total}{" "}
            <Text style={styles.countUnit}>
              {total === 1 ? "Member" : "Members"}
            </Text>
          </Text>
        </View>
      </View>

      <View style={styles.badgesCol}>
        <View style={styles.badgesRow}>
          <View style={styles.badgeTeacher}>
            <Text style={styles.badgeTextTeacher} maxFontSizeMultiplier={1.25}>
              {teachers} {teachers === 1 ? "Teacher" : "Teachers"}
            </Text>
          </View>
          <View style={styles.badgeStudent}>
            <Text style={styles.badgeTextStudent} maxFontSizeMultiplier={1.25}>
              {students} {students === 1 ? "Student" : "Students"}
            </Text>
          </View>
        </View>
        {driveConnectedCount !== undefined ? (
          <View style={styles.drivePill}>
            <Feather
              name="hard-drive"
              size={10}
              color={colors.semantic.emerald.darker}
              importantForAccessibility="no"
            />
            <Text style={styles.drivePillText} maxFontSizeMultiplier={1.25}>
              {driveConnectedCount}/{total} Drive linked
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
    marginTop: 4,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },
  leftTextCol: {
    minWidth: 0,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: BENTO.blueSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  label: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BENTO.slate,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  countNumber: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.2,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  countUnit: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BENTO.slate,
  },
  badgesCol: {
    alignItems: "flex-end",
    gap: 5,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  drivePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.semantic.emerald.softTint,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  drivePillText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  badgeTeacher: {
    backgroundColor: BENTO.blueSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BENTO.blueBorder,
  },
  badgeTextTeacher: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: BENTO.blueText,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  badgeStudent: {
    backgroundColor: BENTO.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BENTO.border,
  },
  badgeTextStudent: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
});
