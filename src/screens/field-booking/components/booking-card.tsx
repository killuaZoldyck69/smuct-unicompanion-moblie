import React, { memo } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { canMemberDeleteBooking } from "@/features/field-booking/field-logic";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../constants";
import {
  formatDate,
  formatPurposeWithEmoji,
  formatRequestedDate,
  formatTime,
  getBookingDuration,
  isPastBooking,
} from "../utils";
import { BookingStatusBadge } from "./booking-status-badge";

interface BookingCardProps {
  item: FieldBookingItem;
  onPress?: () => void;
  onDelete?: (item: FieldBookingItem) => void;
  isDeleting?: boolean;
}

export const BookingCard = memo(function BookingCard({
  item,
  onPress,
  onDelete,
  isDeleting,
}: BookingCardProps) {
  const isPast = isPastBooking(item);
  const duration = getBookingDuration(item);
  const dateDisplay = formatDate(item.bookingDate || item.startTime);
  const requestedDate = formatRequestedDate(item.createdAt);

  const statusNorm = (item.status || "").trim().toUpperCase();
  const canDelete = Boolean(onDelete) && canMemberDeleteBooking(item, false);
  const timeRangeDisplay = `${formatTime(item.startTime)} – ${formatTime(item.endTime)}`;
  const leftAccentColor = isPast
    ? FIELD_THEME.slateLight
    : statusNorm === "APPROVED"
      ? FIELD_THEME.emerald
      : statusNorm === "REJECTED"
        ? FIELD_THEME.rose
        : FIELD_THEME.amber;

  const mainContent = (
    <>
      <View style={styles.cardHeader}>
        <View style={styles.dateRow}>
          <Feather
            name="calendar"
            size={13.5}
            color={isPast ? FIELD_THEME.slateLight : FIELD_THEME.navy}
            style={styles.calendarIcon}
          />
          <Text
            style={[styles.dateText, isPast && styles.dateTextPast]}
            numberOfLines={1}
          >
            {dateDisplay}
          </Text>
          {isPast && (
            <View style={styles.pastBadge}>
              <Text style={styles.pastBadgeText}>PAST</Text>
            </View>
          )}
        </View>
        <BookingStatusBadge status={item.status} />
      </View>

      <View style={styles.titleRow}>
        <Text
          style={[styles.purposeTitle, isPast && styles.purposeTitlePast]}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {formatPurposeWithEmoji(item.purpose)}
        </Text>
      </View>

      <View style={styles.timeRow}>
        <View style={[styles.timePill, isPast && styles.timePillPast]}>
          <Feather
            name="clock"
            size={12.5}
            color={isPast ? FIELD_THEME.slate : FIELD_THEME.indigo}
            style={styles.clockIcon}
          />
          <Text style={[styles.timeText, isPast && styles.timeTextPast]}>
            {timeRangeDisplay}
          </Text>
        </View>

        {duration ? (
          <View style={styles.durationPill}>
            <Text style={styles.durationText}>{duration}</Text>
          </View>
        ) : null}
      </View>
    </>
  );

  const summaryAccessibilityLabel = `Booking for ${item.purpose}, ${statusNorm}, on ${dateDisplay}, ${timeRangeDisplay}${duration ? `, ${duration}` : ""}${isPast ? ", past booking" : ""}`;

  const cardStyles = [
    styles.card,
    { borderLeftColor: leftAccentColor },
    isPast && styles.cardPast,
  ];

  return (
    <View style={cardStyles}>
      {onPress ? (
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.75}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={summaryAccessibilityLabel}
        >
          {mainContent}
        </TouchableOpacity>
      ) : (
        <View accessible={true} accessibilityLabel={summaryAccessibilityLabel}>
          {mainContent}
        </View>
      )}

      <View style={styles.cardFooterRow}>
        {requestedDate ? (
          <View style={styles.requestedRow}>
            <Feather
              name="user"
              size={12}
              color={FIELD_THEME.slateLight}
              style={styles.requestedIcon}
            />
            <Text style={styles.requestedText}>
              Requested {requestedDate}
            </Text>
          </View>
        ) : (
          <View />
        )}

        {canDelete && onDelete ? (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => onDelete(item)}
            activeOpacity={0.7}
            disabled={isDeleting}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityState={{
              disabled: Boolean(isDeleting),
              busy: Boolean(isDeleting),
            }}
            accessibilityLabel={`Delete booking for ${item.purpose}`}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={FIELD_THEME.rose} />
            ) : (
              <>
                <Feather
                  name="trash-2"
                  size={12.5}
                  color={FIELD_THEME.rose}
                  style={styles.deleteIcon}
                />
                <Text style={styles.deleteText}>Delete</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    marginBottom: 12,
    borderLeftWidth: 3.5,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
    position: "relative",
    overflow: "hidden",
  },
  cardPast: {
    opacity: 0.65,
    backgroundColor: FIELD_THEME.canvas,
    borderColor: FIELD_THEME.trackBg,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  calendarIcon: {
    marginRight: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: FIELD_THEME.navySecondary,
    flexShrink: 1,
  },
  dateTextPast: {
    color: FIELD_THEME.slate,
  },
  pastBadge: {
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  pastBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    letterSpacing: 0.3,
  },
  titleRow: {
    marginBottom: 10,
  },
  purposeTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
    lineHeight: 23,
  },
  purposeTitlePast: {
    color: FIELD_THEME.slate,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    flexWrap: "wrap",
    gap: 8,
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.indigoBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  timePillPast: {
    backgroundColor: FIELD_THEME.slateSubtle,
  },
  clockIcon: {
    marginRight: 5,
  },
  timeText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: FIELD_THEME.indigo,
  },
  timeTextPast: {
    color: FIELD_THEME.slate,
  },
  durationPill: {
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  durationText: {
    fontSize: 12,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
    minHeight: 28,
  },
  requestedRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  requestedIcon: {
    marginRight: 5,
  },
  requestedText: {
    fontSize: 11.5,
    fontWeight: "500",
    color: FIELD_THEME.slateLight,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.roseBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
  },
  deleteIcon: {
    marginRight: 4,
  },
  deleteText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.rose,
  },
});
