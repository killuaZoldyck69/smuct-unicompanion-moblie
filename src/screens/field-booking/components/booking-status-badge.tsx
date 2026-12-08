import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { FIELD_THEME } from "../constants";

interface BookingStatusBadgeProps {
  status: string;
}

export const BookingStatusBadge = memo(function BookingStatusBadge({
  status,
}: BookingStatusBadgeProps) {
  const norm = (status || "").trim().toUpperCase();

  if (norm === "APPROVED") {
    return (
      <View style={[styles.badge, styles.approvedBadge]}>
        <Feather
          name="check-circle"
          size={11}
          color={FIELD_THEME.emerald}
          style={styles.icon}
        />
        <Text style={[styles.badgeText, styles.approvedText]}>APPROVED</Text>
      </View>
    );
  }

  if (norm === "REJECTED") {
    return (
      <View style={[styles.badge, styles.rejectedBadge]}>
        <Feather
          name="x-circle"
          size={11}
          color={FIELD_THEME.rose}
          style={styles.icon}
        />
        <Text style={[styles.badgeText, styles.rejectedText]}>REJECTED</Text>
      </View>
    );
  }

  return (
    <View style={[styles.badge, styles.pendingBadge]}>
      <Feather
        name="clock"
        size={11}
        color={FIELD_THEME.amber}
        style={styles.icon}
      />
      <Text style={[styles.badgeText, styles.pendingText]}>PENDING REVIEW</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 14,
    borderWidth: 1,
  },
  icon: {
    marginRight: 4,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  approvedBadge: {
    backgroundColor: FIELD_THEME.emeraldBg,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  approvedText: {
    color: FIELD_THEME.emerald,
  },
  rejectedBadge: {
    backgroundColor: FIELD_THEME.roseBg,
    borderColor: FIELD_THEME.roseBorder,
  },
  rejectedText: {
    color: FIELD_THEME.rose,
  },
  pendingBadge: {
    backgroundColor: FIELD_THEME.amberBg,
    borderColor: FIELD_THEME.amberBorder,
  },
  pendingText: {
    color: FIELD_THEME.amber,
  },
});
