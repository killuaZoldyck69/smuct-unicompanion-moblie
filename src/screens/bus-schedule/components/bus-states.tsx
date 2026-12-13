import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

export const BusSkeleton = React.memo(function BusSkeleton() {
  return (
    <View style={styles.stateContainer}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[styles.skeletonCard, index > 0 && styles.skeletonCardSpaced]}
        >
          <View style={styles.skeletonPillRow}>
            <View style={styles.skeletonPill} />
            <View style={styles.skeletonPillSmall} />
          </View>
          <View style={styles.skeletonTopRow}>
            <View style={styles.skeletonTextCol}>
              <View style={styles.skeletonTitleBar} />
              <View style={styles.skeletonSubBar} />
            </View>
            <View style={styles.skeletonTimeBadge} />
          </View>
        </View>
      ))}
    </View>
  );
});

interface BusErrorProps {
  isOffline?: boolean;
  message?: string;
  onRetry: () => void;
}

export const BusError = React.memo(function BusError({
  isOffline = false,
  message,
  onRetry,
}: BusErrorProps) {
  return (
    <View style={styles.card}>
      <View
        style={[
          styles.errorIconCircle,
          isOffline && styles.offlineIconCircle,
        ]}
      >
        <Feather
          name={isOffline ? "wifi-off" : "alert-circle"}
          size={30}
          color={
            isOffline ? colors.semantic.amber.accent : colors.semantic.red.accent
          }
        />
      </View>
      <Text style={styles.title}>
        {isOffline ? "You're Offline" : "Failed to Load Schedules"}
      </Text>
      <Text style={styles.desc}>
        {isOffline
          ? "Connect to the internet to load the latest university bus schedules."
          : message ||
            "Unable to load transport schedules. Please check your connection and try again."}
      </Text>
      <TouchableOpacity
        style={styles.retryBtn}
        onPress={onRetry}
        activeOpacity={0.8}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Retry loading bus schedules"
      >
        <Feather
          name="refresh-cw"
          size={14}
          color={colors.white}
          style={styles.btnIcon}
        />
        <Text style={styles.btnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
});

interface BusEmptyProps {
  hasFilters: boolean;
  searchQuery?: string;
  onReset: () => void;
}

export const BusEmpty = React.memo(function BusEmpty({
  hasFilters,
  searchQuery = "",
  onReset,
}: BusEmptyProps) {
  const trimmedSearch = searchQuery.trim();

  return (
    <View style={styles.card}>
      <View style={styles.emptyIconCircle}>
        <Feather name="truck" size={34} color={colors.slate500} />
      </View>
      <Text style={styles.title}>
        {trimmedSearch
          ? "No Matching Routes or Stops"
          : hasFilters
            ? "No Routes in This Direction"
            : "No Bus Schedules Available"}
      </Text>
      <Text style={styles.desc}>
        {trimmedSearch
          ? `No bus routes or stops matched "${trimmedSearch}". Try searching another stop name or route.`
          : hasFilters
            ? "Try switching to All Routes to inspect the full transport timetable."
            : "There are currently no active bus schedules published."}
      </Text>
      {hasFilters ? (
        <TouchableOpacity
          style={styles.resetBtn}
          onPress={onReset}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Reset filters"
        >
          <Text style={styles.btnText}>Reset Filters</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...BENTO_COLORS.shadow,
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  offlineIconCircle: {
    backgroundColor: colors.semantic.amber.tint,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.onSurface,
    marginBottom: 8,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.navyDeep,
    paddingVertical: 12,
    paddingHorizontal: 22,
    minHeight: 44,
    borderRadius: BENTO_COLORS.pillRadius,
  },
  resetBtn: {
    backgroundColor: colors.navyDeep,
    paddingVertical: 12,
    paddingHorizontal: 24,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: BENTO_COLORS.pillRadius,
  },
  btnIcon: {
    marginRight: 8,
  },
  btnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
  stateContainer: {
    paddingVertical: 4,
  },
  skeletonCard: {
    backgroundColor: colors.white,
    borderRadius: BENTO_COLORS.cardRadius,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  skeletonCardSpaced: {
    marginTop: 14,
  },
  skeletonPillRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  skeletonPill: {
    width: 88,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.slate100,
  },
  skeletonPillSmall: {
    width: 64,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.slate100,
  },
  skeletonTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skeletonTextCol: {
    flex: 1,
    marginRight: 16,
  },
  skeletonTitleBar: {
    width: "75%",
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.slate200,
    marginBottom: 8,
  },
  skeletonSubBar: {
    width: "48%",
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.slate100,
  },
  skeletonTimeBadge: {
    width: 78,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.slate100,
  },
});
