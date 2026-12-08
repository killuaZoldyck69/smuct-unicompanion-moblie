import React from "react";
import { StyleSheet, View } from "react-native";
import { FIELD_THEME } from "../constants";

export const BookingSkeletonCard = React.memo(function BookingSkeletonCard() {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.dateSkeleton} />
        <View style={styles.statusBadgeSkeleton} />
      </View>
      <View style={styles.titleSkeleton} />
      <View style={styles.timeRow}>
        <View style={styles.timePillSkeleton} />
        <View style={styles.durationPillSkeleton} />
      </View>
      <View style={styles.footerSkeleton} />
    </View>
  );
});

export const BookingSkeletonList = React.memo(function BookingSkeletonList() {
  return (
    <View
      style={styles.list}
      accessible={true}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading bookings"
    >
      <BookingSkeletonCard />
      <BookingSkeletonCard />
      <BookingSkeletonCard />
    </View>
  );
});

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  card: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    marginBottom: 12,
    borderLeftWidth: 3.5,
    borderLeftColor: FIELD_THEME.skeletonStrong,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dateSkeleton: {
    width: 120,
    height: 14,
    borderRadius: 6,
    backgroundColor: FIELD_THEME.skeletonBase,
  },
  statusBadgeSkeleton: {
    width: 80,
    height: 20,
    borderRadius: 10,
    backgroundColor: FIELD_THEME.skeletonBase,
  },
  titleSkeleton: {
    width: "70%",
    height: 18,
    borderRadius: 6,
    backgroundColor: FIELD_THEME.skeletonBase,
    marginBottom: 12,
  },
  timeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  timePillSkeleton: {
    width: 140,
    height: 26,
    borderRadius: 8,
    backgroundColor: FIELD_THEME.skeletonSubtle,
  },
  durationPillSkeleton: {
    width: 50,
    height: 26,
    borderRadius: 8,
    backgroundColor: FIELD_THEME.skeletonSubtle,
  },
  footerSkeleton: {
    width: 130,
    height: 12,
    borderRadius: 6,
    backgroundColor: FIELD_THEME.skeletonSubtle,
  },
});
