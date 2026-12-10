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
          <Feather name="users" size={17} color={BENTO.blueText} />
        </View>
        <View>
          <Text style={styles.label}>COURSE MEMBERS</Text>
          <Text style={styles.countNumber}>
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
            <Text style={styles.badgeTextTeacher}>
              {teachers} {teachers === 1 ? "Teacher" : "Teachers"}
            </Text>
          </View>
          <View style={styles.badgeStudent}>
            <Text style={styles.badgeTextStudent}>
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
            />
            <Text style={styles.drivePillText}>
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
    alignItems: "center",
    justifyContent: "space-between",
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
  },
  countNumber: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.2,
    marginTop: 1,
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
  },
});
