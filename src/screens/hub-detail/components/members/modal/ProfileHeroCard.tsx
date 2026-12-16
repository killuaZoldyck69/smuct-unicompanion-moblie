import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { CourseHubMember } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily, ROLE_CONFIG } from "../constants";
import { joinMetaParts } from "./profile-modal-logic";

interface ProfileHeroCardProps {
  member: CourseHubMember;
  isSelf: boolean;
  driveConnectedOverride?: boolean;
}

const AVATAR_SIZE = 80;

export const ProfileHeroCard = React.memo(function ProfileHeroCard({
  member,
  isSelf,
  driveConnectedOverride,
}: ProfileHeroCardProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [member.user?.image]);

  const roleMeta = ROLE_CONFIG[member.role] || ROLE_CONFIG.STUDENT;
  const isTeacher = member.role === "TEACHER";
  const teacherProfile = member.user?.teacherProfile;

  const subtitle = isTeacher
    ? joinMetaParts([
        teacherProfile?.designation || "Faculty Member",
        teacherProfile?.department || teacherProfile?.faculty,
      ])
    : "";

  const name = member.user?.name?.trim() || "Unknown member";
  const initial = name.charAt(0).toUpperCase() || "U";
  const isDriveConnected =
    driveConnectedOverride ?? Boolean(member.user?.googleDriveConnected);

  return (
    <View style={styles.card}>
      <View
        style={[styles.banner, { backgroundColor: roleMeta.bg }]}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[styles.bannerOrb, styles.bannerOrbLarge]} />
        <View style={[styles.bannerOrb, styles.bannerOrbSmall]} />
      </View>

      <View style={styles.body}>
        <View style={styles.avatarRing}>
          {member.user?.image && !imageError ? (
            <Image
              source={{ uri: member.user.image }}
              style={styles.avatarImage}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
              onError={() => setImageError(true)}
              accessibilityLabel={`${name} profile photo`}
            />
          ) : (
            <View
              style={[styles.avatarFallback, { backgroundColor: roleMeta.bg }]}
            >
              <Text style={[styles.avatarText, { color: roleMeta.color }]}>
                {initial}
              </Text>
            </View>
          )}
        </View>

        <Text
          style={styles.name}
          numberOfLines={2}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.4}
        >
          {name}
        </Text>

        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}

        <View style={styles.chipRow}>
          <View style={[styles.chip, { backgroundColor: roleMeta.bg }]}>
            <Feather
              name={roleMeta.icon}
              size={11}
              color={roleMeta.color}
              importantForAccessibility="no"
            />
            <Text
              style={[styles.chipText, { color: roleMeta.color }]}
              maxFontSizeMultiplier={1.25}
            >
              {roleMeta.badgeLabel}
            </Text>
          </View>
          {isSelf ? (
            <View style={[styles.chip, styles.youChip]}>
              <Feather
                name="check-circle"
                size={11}
                color={BENTO.mintText}
                importantForAccessibility="no"
              />
              <Text
                style={[styles.chipText, { color: BENTO.mintText }]}
                maxFontSizeMultiplier={1.25}
              >
                You
              </Text>
            </View>
          ) : null}
          <View
            style={[
              styles.chip,
              isDriveConnected
                ? styles.driveLinkedChip
                : styles.driveUnlinkedChip,
            ]}
          >
            <Feather
              name="hard-drive"
              size={11}
              color={
                isDriveConnected
                  ? colors.semantic.emerald.darker
                  : BENTO.slate
              }
              importantForAccessibility="no"
            />
            <Text
              style={[
                styles.chipText,
                {
                  color: isDriveConnected
                    ? colors.semantic.emerald.darker
                    : BENTO.slate,
                },
              ]}
              maxFontSizeMultiplier={1.25}
            >
              {isDriveConnected ? "Drive Linked" : "No Drive"}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BENTO.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BENTO.border,
    overflow: "hidden",
  },
  banner: {
    height: 64,
    overflow: "hidden",
  },
  bannerOrb: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: colors.whiteAlpha20,
  },
  bannerOrbLarge: {
    width: 120,
    height: 120,
    top: -60,
    right: -24,
  },
  bannerOrbSmall: {
    width: 64,
    height: 64,
    bottom: -36,
    left: 18,
  },
  body: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
    marginTop: -(AVATAR_SIZE / 2),
  },
  avatarRing: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 3,
    borderColor: colors.white,
    backgroundColor: colors.white,
    overflow: "hidden",
    marginBottom: 10,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarFallback: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily,
    fontSize: 28,
    fontWeight: "800",
  },
  name: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.3,
    textAlign: "center",
  },
  subtitle: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "500",
    color: BENTO.slate,
    textAlign: "center",
    marginTop: 3,
    lineHeight: 17,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginTop: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  youChip: {
    backgroundColor: BENTO.mintSoft,
    borderWidth: 1,
    borderColor: BENTO.mintBorder,
  },
  driveLinkedChip: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  driveUnlinkedChip: {
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  chipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
