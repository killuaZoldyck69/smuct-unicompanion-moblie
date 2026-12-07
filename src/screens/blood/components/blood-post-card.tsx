import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image as ExpoImage } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useRouter } from "expo-router";
import { formatCardDateTime } from "@/utils/date-formatter";
import { isSafeBloodImageUrl } from "@/features/blood/blood-logic";
import type { BloodPostItem } from "@/features/blood/types";
import { BLOOD_THEME, fontFamily } from "../constants";
import { formatBloodGroupSymbol, getAuthorRoleAndDept } from "../utils";

interface BloodPostCardProps {
  item: BloodPostItem;
  isAdmin?: boolean;
  isAuthor?: boolean;
  onResolve?: (item: BloodPostItem) => void;
  onDelete?: (item: BloodPostItem) => void;
  onReport?: (item: BloodPostItem) => void;
}

const getAuthorInitials = (name?: string): string => {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const BloodPostCard = React.memo(function BloodPostCard({
  item,
  isAdmin = false,
  isAuthor = false,
  onResolve,
  onDelete,
  onReport,
}: BloodPostCardProps) {
  const router = useRouter();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const canManage = isAdmin || isAuthor;
  const bloodSymbol = formatBloodGroupSymbol(item.bloodGroup);
  const isUrgent = item.urgency === "High" && !item.isFulfilled;
  const isMedium = item.urgency === "Medium" && !item.isFulfilled;
  const isFulfilled = Boolean(item.isFulfilled);
  const isHidden = Boolean(item.isHiddenByModeration);
  const volunteerCount = item._count?.responses ?? item.responses?.length ?? 0;
  const bagsNeeded = item.bagsNeeded || 1;
  const authorSubtitle = getAuthorRoleAndDept(item.author);

  const cardAccessibilityLabel = `Blood request for ${bloodSymbol}, ${bagsNeeded} ${
    bagsNeeded === 1 ? "bag" : "bags"
  } needed, Patient: ${item.patientName}, ${
    item.patientCondition ? `Condition: ${item.patientCondition}, ` : ""
  }Location: ${item.location}. Tap to view details.`;

  const safeAvatarUrl =
    item.author?.image &&
    isSafeBloodImageUrl(item.author.image) &&
    failedImageUrl !== item.author.image
      ? item.author.image
      : null;

  const handleCardPress = () => {
    const targetUrl = isAdmin
      ? `/blood/${item.id}?from=admin`
      : `/blood/${item.id}`;
    router.push(targetUrl as never);
  };

  return (
    <View
      style={[
        styles.card,
        isUrgent && styles.cardUrgent,
        isFulfilled && styles.cardFulfilled,
      ]}
    >
      {/* Background Watermark Heart Outline */}
      <Feather
        name="heart"
        size={110}
        color={isFulfilled ? BLOOD_THEME.emerald : BLOOD_THEME.crimsonSolid}
        style={styles.watermarkHeart}
        pointerEvents="none"
      />

      {/* Top Accent Gradient Bar for Urgent Requests */}
      {isUrgent && (
        <View style={styles.urgentTopBar} pointerEvents="none">
          <Svg height="4" width="100%">
            <Defs>
              <LinearGradient
                id={`urgentTopGrad_${item.id}`}
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <Stop offset="0%" stopColor={BLOOD_THEME.crimsonSolid} />
                <Stop offset="40%" stopColor={BLOOD_THEME.crimsonHighlight} />
                <Stop offset="75%" stopColor={BLOOD_THEME.orangeSolid} />
                <Stop offset="100%" stopColor={BLOOD_THEME.amberSolid} />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="100%"
              height="4"
              fill={`url(#urgentTopGrad_${item.id})`}
            />
          </Svg>
        </View>
      )}

      {/* 1. TOP METADATA ROW */}
      <View style={styles.topRow}>
        <TouchableOpacity
          onPress={handleCardPress}
          activeOpacity={0.88}
          style={styles.topLeftGroup}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={cardAccessibilityLabel}
        >
          {isUrgent ? (
            <View style={styles.urgentBadge}>
              <View style={styles.urgentDot} />
              <Text style={styles.urgentBadgeText}>URGENT</Text>
            </View>
          ) : isMedium ? (
            <View style={styles.mediumBadge}>
              <Text style={styles.mediumBadgeText}>MEDIUM</Text>
            </View>
          ) : isFulfilled ? (
            <View style={styles.fulfilledBadge}>
              <Feather
                name="check"
                size={11}
                color={BLOOD_THEME.white}
                style={styles.badgeIcon}
              />
              <Text style={styles.fulfilledBadgeText}>FULFILLED</Text>
            </View>
          ) : null}

          <View
            style={[
              styles.bagsBadge,
              isFulfilled && styles.bagsBadgeFulfilled,
            ]}
          >
            <Text
              style={[
                styles.bagsBadgeText,
                isFulfilled && styles.bagsBadgeTextFulfilled,
              ]}
            >
              {bagsNeeded} {bagsNeeded === 1 ? "Bag Needed" : "Bags Needed"}
            </Text>
          </View>

          {isHidden ? (
            <View style={styles.hiddenModerationBadge}>
              <Text style={styles.hiddenModerationText}>
                Hidden by Moderation
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {!isAdmin && !isAuthor && !isHidden && onReport ? (
          <TouchableOpacity
            onPress={() => onReport(item)}
            style={styles.reportButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Report blood request for ${item.patientName}`}
          >
            <Feather
              name="flag"
              size={13}
              color={BLOOD_THEME.subtleText}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={handleCardPress}
        activeOpacity={0.88}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={cardAccessibilityLabel}
      >

        {/* 2. PATIENT & BLOOD GROUP SECTION */}
        <View style={styles.patientRow}>
          {/* Prominent Blood Group Squircle */}
          <View
            style={[
              styles.bloodSquircle,
              isFulfilled && styles.bloodSquircleFulfilled,
            ]}
          >
            <Feather name="droplet" size={15} color={BLOOD_THEME.white} />
            <Text style={styles.bloodSquircleText}>{bloodSymbol}</Text>
          </View>

          {/* Patient Name, Condition, & Location */}
          <View style={styles.patientDetailsCol}>
            <View style={styles.patientTitleRow}>
              <Text style={styles.patientName} numberOfLines={1}>
                {item.patientName}
              </Text>

              {item.patientCondition || isUrgent ? (
                <View
                  style={[
                    styles.conditionPill,
                    isFulfilled && styles.conditionPillFulfilled,
                  ]}
                >
                  <Text
                    style={[
                      styles.conditionPillText,
                      isFulfilled && styles.conditionPillTextFulfilled,
                    ]}
                    numberOfLines={1}
                  >
                    {item.patientCondition
                      ? isUrgent
                        ? `${item.patientCondition} • Critical`
                        : item.patientCondition
                      : "Critical Case"}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Hospital / Location */}
            <View style={styles.locationRow}>
              <Feather
                name="map-pin"
                size={13}
                color={
                  isFulfilled ? BLOOD_THEME.emerald : BLOOD_THEME.crimsonSolid
                }
                style={styles.locationIcon}
              />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.location}
              </Text>
            </View>
          </View>
        </View>

        {/* 3. SUBTLE DIVIDER */}
        <View
          style={[styles.divider, isFulfilled && styles.dividerFulfilled]}
        />

        {/* 4. REQUESTER & VOLUNTEER PARTICIPATION */}
        <View style={styles.requesterRow}>
          <View style={styles.authorSection}>
            {safeAvatarUrl ? (
              <ExpoImage
                source={{ uri: safeAvatarUrl }}
                style={styles.authorAvatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => setFailedImageUrl(safeAvatarUrl)}
                accessible={true}
                accessibilityLabel={`${item.author?.name || "Requester"}'s avatar`}
              />
            ) : (
              <View style={styles.authorAvatarFallback}>
                <Text style={styles.authorAvatarFallbackText}>
                  {getAuthorInitials(item.author?.name)}
                </Text>
              </View>
            )}

            <View style={styles.authorMeta}>
              <Text style={styles.authorNameText} numberOfLines={1}>
                {item.author?.name || "Campus Member"}
              </Text>
              {authorSubtitle ? (
                <Text style={styles.authorSubtitleText} numberOfLines={1}>
                  {authorSubtitle}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Volunteer Count Pill & Posted Time */}
          <View style={styles.volunteerCol}>
            <View
              style={[
                styles.volunteerPill,
                isFulfilled && styles.volunteerPillFulfilled,
              ]}
            >
              <Text
                style={[
                  styles.volunteerPillText,
                  isFulfilled && styles.volunteerPillTextFulfilled,
                ]}
              >
                {volunteerCount}{" "}
                {volunteerCount === 1 ? "Volunteer" : "Volunteers"}
              </Text>
            </View>
            {item.createdAt ? (
              <View style={styles.postedTimeRow}>
                <Feather
                  name="clock"
                  size={10}
                  color={BLOOD_THEME.mutedTime}
                  style={styles.clockIcon}
                />
                <Text style={styles.postedTimeText} numberOfLines={1}>
                  {formatCardDateTime(item.createdAt)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>

      {/* 5. ADMIN / AUTHOR ACTIONS BAR */}
      {canManage && (
        <View style={styles.adminActionBar}>
          {!isFulfilled && (!isHidden || isAdmin) && onResolve && (
            <TouchableOpacity
              style={styles.adminResolveBtn}
              onPress={() => onResolve(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Mark blood request as fulfilled"
            >
              <Feather
                name="check-circle"
                size={13}
                color={BLOOD_THEME.white}
                style={styles.actionIcon}
              />
              <Text style={styles.adminResolveBtnText}>Mark Fulfilled</Text>
            </TouchableOpacity>
          )}

          {onDelete && (
            <TouchableOpacity
              style={styles.adminDeleteBtn}
              onPress={() => onDelete(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Delete blood request"
            >
              <Feather
                name="trash-2"
                size={13}
                color={BLOOD_THEME.crimson}
                style={styles.actionIcon}
              />
              <Text style={styles.adminDeleteBtnText}>Delete</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: BLOOD_THEME.roseWarmSurface,
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: BLOOD_THEME.roseBorder,
    position: "relative",
    overflow: "hidden",
    shadowColor: BLOOD_THEME.crimsonSolid,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardUrgent: {
    borderWidth: 2,
    borderColor: BLOOD_THEME.roseStrongBorder,
    ...BLOOD_THEME.urgentShadow,
  },
  urgentTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    zIndex: 10,
  },
  cardFulfilled: {
    backgroundColor: BLOOD_THEME.emeraldSurface,
    borderColor: BLOOD_THEME.emeraldBorder,
  },
  watermarkHeart: {
    position: "absolute",
    right: -12,
    bottom: -15,
    opacity: 0.06,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  topLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    flex: 1,
    gap: 8,
  },
  reportButton: {
    width: 28,
    height: 28,
    borderRadius: BLOOD_THEME.pillRadius,
    backgroundColor: BLOOD_THEME.white,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
    alignItems: "center",
    justifyContent: "center",
  },
  urgentBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.crimsonHighlight,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 14,
  },
  urgentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: BLOOD_THEME.white,
    marginRight: 5,
  },
  urgentBadgeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BLOOD_THEME.white,
    letterSpacing: 0.5,
  },
  mediumBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.amberTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.amberBorder,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 14,
  },
  mediumBadgeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BLOOD_THEME.amberDarkText,
    letterSpacing: 0.5,
  },
  fulfilledBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.emerald,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 14,
  },
  badgeIcon: {
    marginRight: 3,
  },
  fulfilledBadgeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: BLOOD_THEME.white,
    letterSpacing: 0.5,
  },
  bagsBadge: {
    backgroundColor: BLOOD_THEME.roseSoftBorder,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  bagsBadgeFulfilled: {
    backgroundColor: BLOOD_THEME.emeraldSoft,
    borderColor: BLOOD_THEME.emeraldAlpha15,
  },
  bagsBadgeText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BLOOD_THEME.crimsonDarkText,
  },
  bagsBadgeTextFulfilled: {
    color: BLOOD_THEME.emerald,
  },
  hiddenModerationBadge: {
    backgroundColor: BLOOD_THEME.amberTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.amberBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  hiddenModerationText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: BLOOD_THEME.amberDarkText,
  },
  patientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 2,
  },
  bloodSquircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: BLOOD_THEME.crimsonSolid,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: BLOOD_THEME.crimsonSolid,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  bloodSquircleFulfilled: {
    backgroundColor: BLOOD_THEME.emerald,
    shadowColor: BLOOD_THEME.emerald,
  },
  bloodSquircleText: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: BLOOD_THEME.white,
    marginTop: 1,
    lineHeight: 18,
  },
  patientDetailsCol: {
    flex: 1,
    justifyContent: "center",
  },
  patientTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    marginBottom: 3,
  },
  patientName: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BLOOD_THEME.ink,
    letterSpacing: -0.3,
  },
  conditionPill: {
    backgroundColor: BLOOD_THEME.roseSoftSurface,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
  },
  conditionPillFulfilled: {
    backgroundColor: BLOOD_THEME.emeraldSoft,
  },
  conditionPillText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    color: BLOOD_THEME.crimson,
  },
  conditionPillTextFulfilled: {
    color: BLOOD_THEME.emerald,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  locationIcon: {
    marginRight: 4,
  },
  locationText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BLOOD_THEME.textSecondary,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: BLOOD_THEME.roseAlpha08,
    marginVertical: 12,
  },
  dividerFulfilled: {
    backgroundColor: BLOOD_THEME.emeraldAlpha15,
  },
  requesterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  authorSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flex: 1,
    marginRight: 8,
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BLOOD_THEME.ink,
  },
  authorAvatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BLOOD_THEME.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  authorAvatarFallbackText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: BLOOD_THEME.white,
  },
  authorMeta: {
    flex: 1,
    justifyContent: "center",
  },
  authorNameText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BLOOD_THEME.ink,
  },
  authorSubtitleText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
    marginTop: 1.5,
  },
  volunteerCol: {
    alignItems: "flex-end",
    gap: 3.5,
  },
  volunteerPill: {
    backgroundColor: BLOOD_THEME.white,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseBorder,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 14,
  },
  volunteerPillFulfilled: {
    borderColor: BLOOD_THEME.emeraldStrongBorder,
  },
  volunteerPillText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BLOOD_THEME.crimson,
  },
  volunteerPillTextFulfilled: {
    color: BLOOD_THEME.emerald,
  },
  postedTimeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  clockIcon: {
    marginRight: 3,
  },
  postedTimeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: BLOOD_THEME.mutedTime,
    letterSpacing: -0.1,
  },
  adminActionBar: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: BLOOD_THEME.roseAlpha08,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  adminResolveBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: BLOOD_THEME.emerald,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    ...BLOOD_THEME.shadow,
  },
  adminResolveBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  adminDeleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: BLOOD_THEME.roseBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  adminDeleteBtnText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.crimson,
  },
  actionIcon: {
    marginRight: 5,
  },
});
