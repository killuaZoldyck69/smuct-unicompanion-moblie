import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons, FontAwesome5, Feather } from "@expo/vector-icons";
import { formatBloodGroup } from "@/utils/academic-formatters";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export interface TeacherProfileHeroCardProps {
  name: string;
  email: string;
  image?: string | null;
  designation?: string | null;
  administrativeRole?: string | null;
  bloodGroup?: string | null;
  isRestricted?: boolean;
}

export const TeacherProfileHeroCard = React.memo(
  ({
    name,
    email,
    image,
    designation,
    administrativeRole,
    bloodGroup,
    isRestricted,
  }: TeacherProfileHeroCardProps) => {
    const [hasImageError, setHasImageError] = useState(false);

    useEffect(() => {
      setHasImageError(false);
    }, [image]);

    const displayDesignation = designation || "Faculty Member";
    const formattedBloodGroup = formatBloodGroup(bloodGroup);
    const showImage = Boolean(image) && !hasImageError;
    const imageUri = showImage ? image : null;

    return (
      <View style={styles.detailProfileHeroCard}>
        <View style={styles.detailAvatarWrapper}>
          <View style={styles.detailAvatarContainer}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.detailAvatarImg}
                contentFit="cover"
                cachePolicy="memory-disk"
                onError={() => setHasImageError(true)}
                accessible={true}
                accessibilityLabel={`${name}'s photo`}
              />
            ) : (
              <View style={styles.teacherAvatarFallback}>
                <FontAwesome5
                  name="graduation-cap"
                  size={32}
                  color={colors.semantic.amber.deep}
                />
              </View>
            )}
          </View>
        </View>

        <Text style={styles.detailUserName}>{name}</Text>
        <Text style={styles.detailUserEmail}>{email}</Text>

        <View style={styles.detailHeroBadgesRow}>
          {isRestricted && (
            <View style={styles.detailRestrictedPill}>
              <Text style={styles.detailRestrictedPillText}>RESTRICTED</Text>
            </View>
          )}

          <View style={styles.detailDesignationPill}>
            <FontAwesome5
              name="graduation-cap"
              size={11}
              color={colors.semantic.violet.accent}
              style={styles.badgeIcon}
            />
            <Text style={styles.detailDesignationPillText}>
              {displayDesignation}
            </Text>
          </View>

          {Boolean(administrativeRole) && (
            <View style={styles.detailAdminRolePill}>
              <Ionicons
                name="shield"
                size={12}
                color={colors.semantic.amber.deep}
                style={styles.badgeIconSm}
              />
              <Text style={styles.detailAdminRolePillText}>
                {administrativeRole}
              </Text>
            </View>
          )}

          {Boolean(formattedBloodGroup) && (
            <View
              style={styles.detailBloodGroupPill}
              accessible={true}
              accessibilityLabel={`Blood group ${formattedBloodGroup}`}
            >
              <Feather
                name="droplet"
                size={11}
                color={colors.semantic.rose.solid}
                style={styles.badgeIconSm}
              />
              <Text style={styles.detailBloodGroupPillText}>
                {formattedBloodGroup}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  detailProfileHeroCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 20,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.slate100,
    shadowColor: colors.slate500,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  detailAvatarWrapper: {
    position: "relative",
  },
  detailAvatarContainer: {
    width: 86,
    height: 86,
    borderRadius: 43,
    overflow: "hidden",
    backgroundColor: colors.slate100,
    borderWidth: 3,
    borderColor: colors.white,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  detailAvatarImg: {
    width: "100%",
    height: "100%",
  },
  teacherAvatarFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: colors.semantic.amber.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailUserName: {
    fontFamily: titleFontFamily,
    fontSize: 22,
    fontWeight: "800",
    color: colors.navyInk,
    marginTop: 12,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  detailUserEmail: {
    fontFamily,
    fontSize: 14,
    color: colors.slate500,
    marginTop: 4,
    textAlign: "center",
    fontWeight: "500",
  },
  detailHeroBadgesRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 14,
    flexWrap: "wrap",
  },
  badgeIcon: {
    marginRight: 6,
  },
  badgeIconSm: {
    marginRight: 5,
  },
  detailDesignationPill: {
    backgroundColor: colors.auth.cornerPurple,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  detailDesignationPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.violet.accent,
  },
  detailRestrictedPill: {
    backgroundColor: colors.semantic.red.softBorder,
    borderWidth: 1,
    borderColor: colors.semantic.rose.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  detailRestrictedPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.rose.solid,
    letterSpacing: 0.6,
  },
  detailAdminRolePill: {
    backgroundColor: colors.semantic.amber.soft,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  detailAdminRolePillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.amber.deep,
    letterSpacing: 0.4,
  },
  detailBloodGroupPill: {
    backgroundColor: colors.semantic.rose.tint,
    borderWidth: 1,
    borderColor: colors.semantic.rose.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
  },
  detailBloodGroupPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.semantic.rose.deep,
    letterSpacing: 0.3,
  },
});
