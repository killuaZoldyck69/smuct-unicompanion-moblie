import React, { memo, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { isSafeFieldImageUrl } from "@/features/field-booking/field-logic";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../constants";
import {
  formatPurposeWithEmoji,
  formatTime,
  getBookingDuration,
} from "../utils";

interface ScheduleTimelineCardProps {
  item: FieldBookingItem;
  isLast?: boolean;
  isFirst?: boolean;
  onPressReserver?: (item: FieldBookingItem) => void;
}

export const ScheduleTimelineCard = memo(function ScheduleTimelineCard({
  item,
  isLast,
  isFirst,
  onPressReserver,
}: ScheduleTimelineCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const duration = getBookingDuration(item);
  const userName = (item.user?.name || "University Member").trim() || "University Member";
  const userInitial = userName.charAt(0).toUpperCase();
  const titleDisplay = formatPurposeWithEmoji(item.purpose);
  const trimmedImage =
    typeof item.user?.image === "string" ? item.user.image.trim() : "";
  const safeImageUrl =
    isSafeFieldImageUrl(trimmedImage) && failedImageUrl !== trimmedImage
      ? trimmedImage
      : null;
  const timeRange = `${formatTime(item.startTime)} to ${formatTime(item.endTime)}`;
  const cardA11yLabel = `${titleDisplay}, Approved, ${timeRange}${duration ? `, ${duration}` : ""}, reserved for ${userName}${onPressReserver ? ". Tap to view reserver details." : ""}`;

  const cardInner = (
    <>
      <View style={styles.cardHeader}>
        <View style={styles.timeCluster}>
          <View style={styles.timePill}>
            <Feather
              name="clock"
              size={12}
              color={FIELD_THEME.indigo}
              style={styles.timeIcon}
            />
            <Text style={styles.timeText}>
              {formatTime(item.startTime)} – {formatTime(item.endTime)}
            </Text>
          </View>

          {duration ? (
            <View style={styles.durationPill}>
              <Text style={styles.durationText}>{duration}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.approvedBadge}>
          <Feather
            name="check-circle"
            size={11}
            color={FIELD_THEME.emerald}
            style={styles.badgeIcon}
          />
          <Text style={styles.approvedBadgeText}>APPROVED</Text>
        </View>
      </View>

      <View style={styles.titleRow}>
        <Text
          style={styles.purposeTitle}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {titleDisplay}
        </Text>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.avatarWrap}>
          {safeImageUrl ? (
            <Image
              source={{ uri: safeImageUrl }}
              style={styles.avatarImage}
              cachePolicy="memory-disk"
              contentFit="cover"
              transition={150}
              onError={() => setFailedImageUrl(safeImageUrl)}
            />
          ) : (
            <Text style={styles.avatarText}>{userInitial}</Text>
          )}
        </View>

        <View style={styles.reservedInfoCol}>
          <Text style={styles.reservedText} numberOfLines={1}>
            Reserved for{" "}
            <Text style={styles.userNameHighlight}>{userName}</Text>
          </Text>
        </View>

        {onPressReserver ? (
          <Feather
            name="chevron-right"
            size={16}
            color={FIELD_THEME.slate}
            style={styles.chevronIcon}
          />
        ) : null}
      </View>
    </>
  );

  return (
    <View style={styles.timelineRow}>
      <View style={styles.track}>
        <View style={[styles.upperLine, isFirst && styles.hiddenLine]} />
        <View style={styles.nodeHalo}>
          <View style={styles.nodeDot} />
        </View>
        <View style={[styles.lowerLine, isLast && styles.hiddenLine]} />
      </View>

      <View style={styles.contentWrap}>
        {onPressReserver ? (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.88}
            onPress={() => onPressReserver(item)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={cardA11yLabel}
          >
            {cardInner}
          </TouchableOpacity>
        ) : (
          <View style={styles.card} accessible={true} accessibilityLabel={cardA11yLabel}>
            {cardInner}
          </View>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  timelineRow: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 120,
  },
  track: {
    width: 32,
    alignItems: "center",
  },
  upperLine: {
    width: 2,
    flex: 1,
    backgroundColor: FIELD_THEME.timelineLine,
  },
  lowerLine: {
    width: 2,
    flex: 1,
    backgroundColor: FIELD_THEME.timelineLine,
  },
  hiddenLine: {
    backgroundColor: "transparent",
  },
  nodeHalo: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: FIELD_THEME.emeraldBg,
    borderWidth: 1.5,
    borderColor: FIELD_THEME.emeraldBorder,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 4,
  },
  nodeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: FIELD_THEME.emerald,
  },
  contentWrap: {
    flex: 1,
    paddingLeft: 8,
    paddingBottom: 14,
  },
  card: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 16,
    borderLeftWidth: 3.5,
    borderLeftColor: FIELD_THEME.emerald,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    paddingHorizontal: 15,
    paddingVertical: 13,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    flexWrap: "wrap",
    gap: 6,
  },
  timeCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.indigoBg,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FIELD_THEME.indigoBorder,
  },
  timeIcon: {
    marginRight: 5,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "700",
    color: FIELD_THEME.indigo,
  },
  durationPill: {
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 7,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 11,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  approvedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.emeraldBg,
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  badgeIcon: {
    marginRight: 3.5,
  },
  approvedBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: FIELD_THEME.emerald,
    letterSpacing: 0.3,
  },
  titleRow: {
    marginBottom: 10,
  },
  purposeTitle: {
    fontSize: 16.5,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.borderSubtle,
  },
  avatarWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontSize: 10,
    fontWeight: "800",
    color: FIELD_THEME.navy,
  },
  reservedInfoCol: {
    flex: 1,
    marginRight: 6,
  },
  reservedText: {
    fontSize: 12,
    color: FIELD_THEME.slate,
  },
  userNameHighlight: {
    fontWeight: "700",
    color: FIELD_THEME.navySecondary,
  },
  chevronIcon: {
    marginLeft: 4,
    opacity: 0.7,
  },
});
