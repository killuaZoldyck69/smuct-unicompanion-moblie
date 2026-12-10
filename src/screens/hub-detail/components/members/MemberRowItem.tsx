import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { CourseHubMember } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily, getMemberSubtext } from "./constants";

interface MemberRowItemProps {
  member: CourseHubMember;
  onPress: (member: CourseHubMember) => void;
}

export const MemberRowItem = React.memo(function MemberRowItem({
  member,
  onPress,
}: MemberRowItemProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [member.user?.image]);

  const isTeacher = member.role === "TEACHER";
  const isCR = member.role === "CR";
  const subtext = getMemberSubtext(member);
  const isDriveConnected = Boolean(member.user?.googleDriveConnected);
  const driveEmail = member.user?.googleDriveEmail?.trim() || "";
  const driveLabel = isDriveConnected
    ? driveEmail || "Google Drive connected"
    : "Google Drive not linked";

  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={() => onPress(member)}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={`${member.user?.name || "Member"}, ${member.role}, ${driveLabel}`}
    >
      <View style={styles.avatarWrapper}>
        {member.user?.image && !imageError ? (
          <Image
            source={{ uri: member.user.image }}
            style={styles.avatarImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            onError={() => setImageError(true)}
          />
        ) : (
          <View
            style={[
              styles.avatarFallback,
              isTeacher && styles.avatarTeacher,
              isCR && styles.avatarLeadership,
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                isTeacher && styles.avatarTextTeacher,
                isCR && styles.avatarTextLeadership,
              ]}
            >
              {member.user?.name?.charAt(0)?.toUpperCase() || "U"}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.infoCol}>
        <Text style={styles.name} numberOfLines={1}>
          {member.user?.name}
        </Text>
        <Text style={styles.subtext} numberOfLines={1}>
          {subtext}
        </Text>
        <View style={styles.driveMetaRow}>
          <Feather
            name="hard-drive"
            size={11}
            color={
              isDriveConnected
                ? colors.semantic.emerald.accent
                : colors.slate400
            }
          />
          <Text
            style={[
              styles.driveMetaText,
              isDriveConnected
                ? styles.driveMetaTextConnected
                : styles.driveMetaTextDisconnected,
            ]}
            numberOfLines={1}
          >
            {driveLabel}
          </Text>
        </View>
      </View>

      <View style={styles.rightSection}>
        {isTeacher && (
          <View style={[styles.pill, styles.pillTeacher]}>
            <Text style={[styles.pillText, styles.pillTextTeacher]}>Teacher</Text>
          </View>
        )}
        {isCR && (
          <View style={[styles.pill, styles.pillCR]}>
            <Text style={[styles.pillText, styles.pillTextCR]}>CR</Text>
          </View>
        )}
        <Feather
          name="chevron-right"
          size={17}
          color={colors.slate300}
          style={styles.chevron}
        />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: BENTO.border,
  },
  avatarWrapper: {
    position: "relative",
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.semantic.sky.soft,
    padding: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 22,
    backgroundColor: colors.slate100,
  },
  driveMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 3,
  },
  driveMetaText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
  },
  driveMetaTextConnected: {
    color: colors.semantic.emerald.darker,
  },
  driveMetaTextDisconnected: {
    color: colors.slate400,
  },
  avatarFallback: {
    width: "100%",
    height: "100%",
    borderRadius: 22,
    backgroundColor: colors.semantic.sky.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarTeacher: {
    backgroundColor: BENTO.navy,
  },
  avatarLeadership: {
    backgroundColor: BENTO.blueSoft,
  },
  avatarText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "700",
    color: colors.semantic.sky.deep,
  },
  avatarTextTeacher: {
    color: colors.white,
  },
  avatarTextLeadership: {
    color: BENTO.blueText,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    marginLeft: 14,
    marginRight: 10,
    justifyContent: "center",
  },
  name: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "700",
    color: BENTO.navy,
    letterSpacing: -0.1,
    marginBottom: 3,
  },
  subtext: {
    fontFamily,
    fontSize: 12,
    color: BENTO.slate,
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: colors.slate100,
  },
  pillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate600,
  },
  pillTeacher: {
    backgroundColor: BENTO.blueSoft,
  },
  pillTextTeacher: {
    color: colors.semantic.blue.accent,
  },
  pillCR: {
    backgroundColor: BENTO.blueSoft,
  },
  pillTextCR: {
    color: colors.semantic.sky.accent,
    fontWeight: "700",
  },
  chevron: {
    marginLeft: 2,
  },
});
